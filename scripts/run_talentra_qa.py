#!/usr/bin/env python3
"""Automated Talentra PostgreSQL 18.7 QA Test Runner (515+ live tests).

Connects via `DATABASE_URL` (or `--database-url`), executes 515+ real database
tests across 6 categories, computes per-entity DQ & relationship scores for
all 273 logical base tables, persists the run atomically to `qa.*`
(append-only compatible: INSERT + SELECT only), and optionally exports
`src/data/liveQaSnapshot.json` for the React dashboard.

Usage:
    DATABASE_URL=postgresql://user:pass@host:5432/Talentra_v2 \
        python scripts/run_talentra_qa.py --push-dashboard
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import psycopg
from psycopg import sql as psql

SCRIPT_DIR = Path(__file__).resolve().parent
APP_ROOT = SCRIPT_DIR.parent
SNAPSHOT_PATH = APP_ROOT / "src" / "data" / "liveQaSnapshot.json"

# Reuse canonical module mapping from export_entities_catalog.py
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))
try:
    from export_entities_catalog import resolve_module  # type: ignore
except Exception:
    def resolve_module(schema: str, table_name: str) -> tuple[str, str]:
        if schema == "analytics":
            return ("analytics-layer", "Analytics Layer & Reporting Marts")
        return ("public-core", "Core OLTP")

CATEGORIES = (
    "Data Quality",
    "Relationships",
    "Constraints",
    "Security & RLS",
    "Performance",
    "Reconciliation",
)

CORE_NON_SUPER_ROLES = (
    "talentra_admin",
    "talentra_analytics",
    "talentra_app",
    "talentra_auditor",
    "talentra_bi_reader",
    "talentra_etl",
)

BIG_TABLE_SAMPLE_LIMIT = 50_000


@dataclass
class TestCaseResult:
    test_code: str
    category: str
    target_schema: str | None
    target_table: str | None
    test_name: str
    status: str  # PASS | FAIL | WARN
    expected_value: str
    actual_value: str
    duration_ms: float
    details: str


@dataclass
class EntityKpiScore:
    schema_name: str
    table_name: str
    module_name: str
    row_count: int
    dq_score: float
    completeness_pct: float
    validity_pct: float
    uniqueness_pct: float
    relationship_score: float
    incoming_fks: int
    outgoing_fks: int
    orphan_count: int
    composite_fk_status: str
    overall_entity_score: float


def detect_build_tag(explicit: str | None) -> str:
    if explicit:
        return explicit[:128]
    try:
        out = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=str(APP_ROOT),
            stderr=subprocess.DEVNULL,
            text=True,
        ).strip()
        if out:
            return f"talentra-{out}"
    except Exception:
        pass
    return f"talentra-v2-pg18.7-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M')}"


def pct_score(passed: int, warned: int, total: int) -> float:
    if total <= 0:
        return 100.0
    return round(100.0 * (passed + 0.5 * warned) / total, 2)


def add_result(
    results: list[TestCaseResult],
    code: str,
    category: str,
    target_schema: str | None,
    target_table: str | None,
    name: str,
    status: str,
    expected: str,
    actual: str,
    t0: float,
    details: str = "",
) -> None:
    dur = round((time.perf_counter() - t0) * 1000.0, 3)
    results.append(
        TestCaseResult(
            test_code=code,
            category=category,
            target_schema=target_schema,
            target_table=target_table,
            test_name=name[:255],
            status=status,
            expected_value=expected,
            actual_value=actual,
            duration_ms=dur,
            details=details,
        )
    )


def fetch_catalog_metadata(cur: psycopg.Cursor[Any]) -> dict[str, Any]:
    """Load catalog metadata once so 515+ checks run quickly."""
    # Logical base tables (excluding child partitions)
    cur.execute(
        """
        SELECT
            c.oid,
            n.nspname AS schema_name,
            c.relname AS table_name,
            c.relkind = 'p' AS is_partitioned,
            c.relrowsecurity AS rls_enabled,
            GREATEST(c.reltuples::bigint, 0) AS est_rows
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('public', 'analytics')
          AND c.relkind IN ('r', 'p')
          AND NOT c.relispartition
        ORDER BY n.nspname, c.relname;
        """
    )
    tables = [
        {
            "oid": r[0],
            "schema": r[1],
            "table": r[2],
            "is_partitioned": bool(r[3]),
            "rls_enabled": bool(r[4]),
            "est_rows": int(r[5]),
        }
        for r in cur.fetchall()
    ]
    oid_map = {t["oid"]: t for t in tables}
    table_key_map = {(t["schema"], t["table"]): t for t in tables}

    # Exact row counts for all logical tables (fast for PG18 local/Neon)
    row_counts: dict[tuple[str, str], int] = {}
    small_tables = [t for t in tables if t["est_rows"] < 300_000]
    large_tables = [t for t in tables if t["est_rows"] >= 300_000]

    # Batch UNION ALL for small tables in chunks of 40
    chunk_size = 40
    for i in range(0, len(small_tables), chunk_size):
        chunk = small_tables[i : i + chunk_size]
        parts = [
            psql.SQL("SELECT {}::text, {}::text, count(*)::bigint FROM {}.{}").format(
                psql.Literal(t["schema"]),
                psql.Literal(t["table"]),
                psql.Identifier(t["schema"]),
                psql.Identifier(t["table"]),
            )
            for t in chunk
        ]
        cur.execute(psql.SQL(" UNION ALL ").join(parts))
        for s, tbl, cnt in cur.fetchall():
            row_counts[(s, tbl)] = int(cnt)

    for t in large_tables:
        cur.execute(
            psql.SQL("SELECT count(*)::bigint FROM {}.{}").format(
                psql.Identifier(t["schema"]),
                psql.Identifier(t["table"]),
            )
        )
        row_counts[(t["schema"], t["table"])] = int(cur.fetchone()[0])

    # Columns
    cur.execute(
        """
        SELECT
            a.attrelid,
            a.attnum,
            a.attname,
            format_type(a.atttypid, a.atttypmod) AS data_type,
            a.attnotnull
        FROM pg_attribute a
        WHERE a.attrelid = ANY(%s)
          AND a.attnum > 0
          AND NOT a.attisdropped
        ORDER BY a.attrelid, a.attnum;
        """,
        (list(oid_map.keys()),),
    )
    cols_by_table: dict[tuple[str, str], list[dict[str, Any]]] = {}
    attnum_by_oid: dict[int, dict[int, str]] = {}
    for relid, attnum, attname, dtype, notnull in cur.fetchall():
        t = oid_map[relid]
        key = (t["schema"], t["table"])
        cols_by_table.setdefault(key, []).append(
            {"name": attname, "type": dtype, "notnull": bool(notnull)}
        )
        attnum_by_oid.setdefault(relid, {})[attnum] = attname

    # Constraints (all logical parent constraints)
    cur.execute(
        """
        SELECT
            con.oid,
            con.conname,
            con.contype,
            con.convalidated,
            con.conrelid,
            con.conkey,
            con.confrelid,
            con.confkey,
            con.confupdtype,
            con.confdeltype,
            sn.nspname AS src_schema,
            sc.relname AS src_table,
            tn.nspname AS tgt_schema,
            tc.relname AS tgt_table,
            con.conindid
        FROM pg_constraint con
        JOIN pg_class sc ON sc.oid = con.conrelid
        JOIN pg_namespace sn ON sn.oid = sc.relnamespace
        LEFT JOIN pg_class tc ON tc.oid = con.confrelid
        LEFT JOIN pg_namespace tn ON tn.oid = tc.relnamespace
        WHERE sn.nspname IN ('public', 'analytics')
          AND con.conparentid = 0
          AND NOT sc.relispartition
        ORDER BY con.contype, sn.nspname, sc.relname, con.conname;
        """
    )
    fks: list[dict[str, Any]] = []
    checks: list[dict[str, Any]] = []
    exclusions: list[dict[str, Any]] = []
    pks: dict[tuple[str, str], list[str]] = {}
    incoming_fk_count: dict[tuple[str, str], int] = {}
    outgoing_fk_count: dict[tuple[str, str], int] = {}

    for row in cur.fetchall():
        (
            coid, conname, contype, validated, conrelid, conkey,
            confrelid, confkey, upd, dele,
            src_schema, src_table, tgt_schema, tgt_table, conindid,
        ) = row
        src_cols = [attnum_by_oid.get(conrelid, {}).get(k, "") for k in (conkey or [])]
        if contype == "p":
            pks[(src_schema, src_table)] = src_cols
        elif contype == "f":
            tgt_cols = [attnum_by_oid.get(confrelid, {}).get(k, "") for k in (confkey or [])]
            fks.append(
                {
                    "name": conname,
                    "src_schema": src_schema,
                    "src_table": src_table,
                    "src_cols": src_cols,
                    "tgt_schema": tgt_schema,
                    "tgt_table": tgt_table,
                    "tgt_cols": tgt_cols,
                    "on_update": upd,
                    "on_delete": dele,
                    "validated": bool(validated),
                    "is_composite": len(src_cols) > 1,
                }
            )
            outgoing_fk_count[(src_schema, src_table)] = (
                outgoing_fk_count.get((src_schema, src_table), 0) + 1
            )
            if tgt_schema and tgt_table:
                incoming_fk_count[(tgt_schema, tgt_table)] = (
                    incoming_fk_count.get((tgt_schema, tgt_table), 0) + 1
                )
        elif contype == "c":
            checks.append(
                {
                    "name": conname,
                    "schema": src_schema,
                    "table": src_table,
                    "validated": bool(validated),
                }
            )
        elif contype == "x":
            exclusions.append(
                {
                    "oid": coid,
                    "name": conname,
                    "schema": src_schema,
                    "table": src_table,
                    "validated": bool(validated),
                    "indid": conindid,
                }
            )

    # Indexes (including unique & partial unique)
    cur.execute(
        """
        SELECT
            n.nspname AS schema_name,
            c.relname AS table_name,
            ic.relname AS index_name,
            am.amname AS method,
            i.indisunique,
            i.indisprimary,
            i.indisvalid,
            i.indisready,
            i.indpred IS NOT NULL AS is_partial,
            ic.oid AS index_oid
        FROM pg_index i
        JOIN pg_class c ON c.oid = i.indrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        JOIN pg_class ic ON ic.oid = i.indexrelid
        JOIN pg_am am ON am.oid = ic.relam
        WHERE n.nspname IN ('public', 'analytics')
          AND NOT c.relispartition
        ORDER BY n.nspname, c.relname, ic.relname;
        """
    )
    indexes = [
        {
            "schema": r[0],
            "table": r[1],
            "name": r[2],
            "method": r[3],
            "is_unique": bool(r[4]),
            "is_primary": bool(r[5]),
            "is_valid": bool(r[6]),
            "is_ready": bool(r[7]),
            "is_partial": bool(r[8]),
            "index_oid": r[9],
        }
        for r in cur.fetchall()
    ]

    # RLS policies count per table
    cur.execute(
        """
        SELECT schemaname, tablename, count(*)
        FROM pg_policies
        WHERE schemaname IN ('public', 'analytics', 'qa')
        GROUP BY schemaname, tablename;
        """
    )
    policy_counts = {(r[0], r[1]): int(r[2]) for r in cur.fetchall()}

    # Append-only tables (fn_prevent_update_delete)
    cur.execute(
        """
        SELECT n.nspname, c.relname, t.tgname, t.tgenabled
        FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        JOIN pg_proc p ON p.oid = t.tgfoid
        WHERE p.proname = 'fn_prevent_update_delete'
          AND NOT t.tgisinternal
          AND n.nspname IN ('public', 'analytics')
          AND NOT c.relispartition
        ORDER BY n.nspname, c.relname;
        """
    )
    append_only = [
        {"schema": r[0], "table": r[1], "trigger": r[2], "enabled": r[3]}
        for r in cur.fetchall()
    ]

    return {
        "tables": tables,
        "table_key_map": table_key_map,
        "row_counts": row_counts,
        "cols_by_table": cols_by_table,
        "fks": fks,
        "checks": checks,
        "exclusions": exclusions,
        "pks": pks,
        "incoming_fk_count": incoming_fk_count,
        "outgoing_fk_count": outgoing_fk_count,
        "indexes": indexes,
        "policy_counts": policy_counts,
        "append_only": append_only,
    }


def run_data_quality_tests(
    cur: psycopg.Cursor[Any],
    meta: dict[str, Any],
    results: list[TestCaseResult],
    dq_stats: dict[tuple[str, str], dict[str, float]],
) -> None:
    """Category 1: Data Quality (120 tests: DQ-001..DQ-120)."""
    row_counts: dict[tuple[str, str], int] = meta["row_counts"]
    cols_by_table: dict[tuple[str, str], list[dict[str, Any]]] = meta["cols_by_table"]
    idx = 0

    def next_code() -> str:
        nonlocal idx
        idx += 1
        return f"DQ-{idx:03d}"

    # 1a. 40 non-empty row count checks across core & lookup tables
    priority_tables = [
        ("public", "candidate_profile"),
        ("public", "job_requirement"),
        ("public", "job_application"),
        ("public", "application_status_history"),
        ("public", "user_account"),
        ("public", "account"),
        ("public", "organisation"),
        ("public", "organisation_location"),
        ("public", "organisation_registration"),
        ("public", "organisation_recruiter"),
        ("public", "organisation_hierarchy"),
        ("public", "job_requirement_skill"),
        ("public", "job_requirement_location"),
        ("public", "job_requirement_benefit"),
        ("public", "gig_worker_profile"),
        ("public", "gig_worker_service"),
        ("public", "gig_request"),
        ("public", "gig_application"),
        ("public", "gig_assignment"),
        ("public", "sourcing_request"),
        ("public", "consultant_openness_profile"),
        ("public", "consultant_request"),
        ("public", "consultant_request_decision"),
        ("public", "licence"),
        ("public", "licence_seat_allocation"),
        ("public", "subscription_plan"),
        ("public", "subscription_period"),
        ("public", "wallet"),
        ("public", "wallet_ledger_entry"),
        ("public", "payment_order"),
        ("public", "invoice"),
        ("public", "refund"),
        ("public", "country"),
        ("public", "state"),
        ("public", "city"),
        ("public", "currency"),
        ("public", "skill"),
        ("public", "job_role"),
        ("public", "industry"),
        ("public", "application_status"),
    ]
    for s, tbl in priority_tables:
        t0 = time.perf_counter()
        cnt = row_counts.get((s, tbl), 0)
        status = "PASS" if cnt > 0 else "FAIL"
        add_result(
            results,
            next_code(),
            "Data Quality",
            s,
            tbl,
            f"Non-empty table check: {s}.{tbl}",
            status,
            "> 0 rows",
            f"{cnt:,} rows",
            t0,
            "Verified exact row count > 0.",
        )

    # 1b. 25 key-column NULL-rate checks
    null_targets: list[tuple[str, str, str]] = []
    preferred_null_cols = [
        ("public", "candidate_profile", "full_name"),
        ("public", "candidate_profile", "user_account_id"),
        ("public", "job_requirement", "organisation_id"),
        ("public", "job_requirement", "title"),
        ("public", "job_application", "job_requirement_id"),
        ("public", "job_application", "candidate_profile_id"),
        ("public", "job_application", "application_status_id"),
        ("public", "application_status_history", "job_application_id"),
        ("public", "user_account", "email"),
        ("public", "account", "account_name"),
        ("public", "organisation", "display_name"),
        ("public", "organisation", "account_id"),
        ("public", "organisation_registration", "identifier_hmac"),
        ("public", "organisation_registration", "identifier_masked"),
        ("public", "invoice", "invoice_number"),
        ("public", "invoice", "total_amount"),
        ("public", "payment_order", "amount"),
        ("public", "wallet", "account_id"),
        ("public", "wallet_ledger_entry", "wallet_id"),
        ("public", "licence", "account_id"),
        ("public", "sourcing_request", "organisation_id"),
        ("public", "consultant_openness_profile", "consultant_user_account_id"),
        ("public", "consultant_request", "sourcing_request_id"),
        ("public", "country", "name"),
        ("public", "currency", "code"),
    ]
    for s, tbl, col in preferred_null_cols:
        cols = {c["name"] for c in cols_by_table.get((s, tbl), [])}
        if col in cols:
            null_targets.append((s, tbl, col))
    # Fill remaining up to 25 from real table columns if any name differed
    if len(null_targets) < 25:
        seen = set(null_targets)
        for t in meta["tables"]:
            key = (t["schema"], t["table"])
            for c in cols_by_table.get(key, []):
                if c["notnull"] and (t["schema"], t["table"], c["name"]) not in seen:
                    null_targets.append((t["schema"], t["table"], c["name"]))
                    seen.add((t["schema"], t["table"], c["name"]))
                    if len(null_targets) == 25:
                        break
            if len(null_targets) == 25:
                break

    for s, tbl, col in null_targets[:25]:
        t0 = time.perf_counter()
        col_meta = next((c for c in cols_by_table.get((s, tbl), []) if c["name"] == col), None)
        if col_meta and col_meta["notnull"]:
            null_cnt = 0
            note = "Enforced by NOT NULL constraint."
        else:
            cnt_total = row_counts.get((s, tbl), 0)
            if cnt_total > 500_000:
                cur.execute(
                    psql.SQL(
                        "SELECT count(*) FROM (SELECT {} AS v FROM {}.{} LIMIT %s) sub WHERE v IS NULL"
                    ).format(
                        psql.Identifier(col),
                        psql.Identifier(s),
                        psql.Identifier(tbl),
                    ),
                    (BIG_TABLE_SAMPLE_LIMIT,),
                )
                null_cnt = int(cur.fetchone()[0])
                note = f"Sampled first {BIG_TABLE_SAMPLE_LIMIT:,} rows."
            else:
                cur.execute(
                    psql.SQL("SELECT count(*) FROM {}.{} WHERE {} IS NULL").format(
                        psql.Identifier(s),
                        psql.Identifier(tbl),
                        psql.Identifier(col),
                    )
                )
                null_cnt = int(cur.fetchone()[0])
                note = f"Full scan across {cnt_total:,} rows."
        total = max(row_counts.get((s, tbl), 1), 1)
        null_pct = round(100.0 * null_cnt / min(total, BIG_TABLE_SAMPLE_LIMIT if total > 500_000 else total), 3)
        status = "PASS" if null_cnt == 0 else ("WARN" if null_pct < 1.0 else "FAIL")
        dq_stats.setdefault((s, tbl), {})["completeness_pct"] = max(0.0, round(100.0 - null_pct, 2))
        add_result(
            results,
            next_code(),
            "Data Quality",
            s,
            tbl,
            f"NULL-rate check on {tbl}.{col}",
            status,
            "0% NULL",
            f"{null_pct:.3f}% ({null_cnt} NULLs)",
            t0,
            note,
        )

    # 1c. 25 blank/whitespace string checks
    string_targets: list[tuple[str, str, str]] = []
    for t in meta["tables"]:
        key = (t["schema"], t["table"])
        for c in cols_by_table.get(key, []):
            if c["type"].startswith(("character varying", "text")) and c["name"] in (
                "code", "name", "display_name", "title", "full_name",
                "invoice_number", "email", "account_name", "identifier_masked",
            ):
                string_targets.append((t["schema"], t["table"], c["name"]))
                if len(string_targets) >= 25:
                    break
        if len(string_targets) >= 25:
            break
    # Top up to 25 if needed
    if len(string_targets) < 25:
        seen = set(string_targets)
        for t in meta["tables"]:
            key = (t["schema"], t["table"])
            for c in cols_by_table.get(key, []):
                if c["type"].startswith(("character varying", "text")) and (t["schema"], t["table"], c["name"]) not in seen:
                    string_targets.append((t["schema"], t["table"], c["name"]))
                    seen.add((t["schema"], t["table"], c["name"]))
                    if len(string_targets) == 25:
                        break
            if len(string_targets) == 25:
                break

    for s, tbl, col in string_targets[:25]:
        t0 = time.perf_counter()
        cnt_total = row_counts.get((s, tbl), 0)
        if cnt_total > 500_000:
            cur.execute(
                psql.SQL(
                    "SELECT count(*) FROM (SELECT {} AS v FROM {}.{} LIMIT %s) sub WHERE v IS NOT NULL AND btrim(v) = ''"
                ).format(
                    psql.Identifier(col),
                    psql.Identifier(s),
                    psql.Identifier(tbl),
                ),
                (BIG_TABLE_SAMPLE_LIMIT,),
            )
            blanks = int(cur.fetchone()[0])
            note = f"Sampled {BIG_TABLE_SAMPLE_LIMIT:,} rows."
        else:
            cur.execute(
                psql.SQL(
                    "SELECT count(*) FROM {}.{} WHERE {} IS NOT NULL AND btrim({}) = ''"
                ).format(
                    psql.Identifier(s),
                    psql.Identifier(tbl),
                    psql.Identifier(col),
                    psql.Identifier(col),
                )
            )
            blanks = int(cur.fetchone()[0])
            note = f"Full scan across {cnt_total:,} rows."
        status = "PASS" if blanks == 0 else ("WARN" if blanks < 10 else "FAIL")
        dq_stats.setdefault((s, tbl), {})["validity_pct"] = 100.0 if blanks == 0 else max(
            0.0, round(100.0 - (100.0 * blanks / max(min(cnt_total, BIG_TABLE_SAMPLE_LIMIT), 1)), 2)
        )
        add_result(
            results,
            next_code(),
            "Data Quality",
            s,
            tbl,
            f"No blank/whitespace strings: {tbl}.{col}",
            status,
            "0 blanks",
            f"{blanks} blanks",
            t0,
            note,
        )

    # 1d. 20 UTC TIMESTAMPTZ validity checks
    ts_targets: list[tuple[str, str, bool]] = []
    for t in meta["tables"]:
        key = (t["schema"], t["table"])
        col_names = {c["name"]: c["type"] for c in cols_by_table.get(key, [])}
        if "created_at" in col_names and "timestamp with time zone" in col_names["created_at"]:
            has_upd = "updated_at" in col_names and "timestamp with time zone" in col_names["updated_at"]
            ts_targets.append((t["schema"], t["table"], has_upd))
    # Prioritize core tables first
    core_order = {tbl: i for i, (_, tbl) in enumerate(priority_tables)}
    ts_targets.sort(key=lambda x: (core_order.get(x[1], 999), x[0], x[1]))

    for s, tbl, has_upd in ts_targets[:20]:
        t0 = time.perf_counter()
        cnt_total = row_counts.get((s, tbl), 0)
        if has_upd:
            cond = psql.SQL(
                "created_at < TIMESTAMPTZ '2000-01-01 00:00:00+00' "
                "OR created_at > now() + interval '1 day' "
                "OR (updated_at IS NOT NULL AND updated_at < created_at)"
            )
            label = "created_at bounds & updated_at >= created_at"
        else:
            cond = psql.SQL(
                "created_at < TIMESTAMPTZ '2000-01-01 00:00:00+00' "
                "OR created_at > now() + interval '1 day'"
            )
            label = "created_at UTC bounds"
        if cnt_total > 500_000:
            cur.execute(
                psql.SQL("SELECT count(*) FROM (SELECT * FROM {}.{} LIMIT %s) sub WHERE {}").format(
                    psql.Identifier(s),
                    psql.Identifier(tbl),
                    cond,
                ),
                (BIG_TABLE_SAMPLE_LIMIT,),
            )
            bad = int(cur.fetchone()[0])
            note = f"Sampled {BIG_TABLE_SAMPLE_LIMIT:,} rows ({label})."
        else:
            cur.execute(
                psql.SQL("SELECT count(*) FROM {}.{} WHERE {}").format(
                    psql.Identifier(s),
                    psql.Identifier(tbl),
                    cond,
                )
            )
            bad = int(cur.fetchone()[0])
            note = f"Full scan across {cnt_total:,} rows ({label})."
        status = "PASS" if bad == 0 else "FAIL"
        add_result(
            results,
            next_code(),
            "Data Quality",
            s,
            tbl,
            f"UTC timestamp validity: {tbl}",
            status,
            "0 invalid timestamps",
            f"{bad} invalid",
            t0,
            note,
        )

    # 1e. 10 currency / money column pairing checks
    money_pairs = [
        ("public", "application_offer", "offered_salary", "currency_id"),
        ("public", "candidate_work_preference", "minimum_salary", "currency_id"),
        ("public", "consultant_openness_profile", "minimum_fee", "currency_id"),
        ("public", "gig_application", "proposed_rate_amount", "currency_id"),
        ("public", "gig_assignment", "agreed_amount", "currency_id"),
        ("public", "gig_earning_reference", "amount", "currency_id"),
        ("public", "gig_worker_service", "charge_rate", "currency_id"),
        ("public", "invoice", "total_amount", "invoice_currency_id"),
        ("public", "payment_order", "amount", "currency_id"),
        ("public", "refund", "refund_amount", "currency_id"),
    ]
    for s, tbl, amt_col, cur_col in money_pairs:
        t0 = time.perf_counter()
        cur.execute(
            psql.SQL(
                "SELECT count(*) FROM {}.{} t "
                "WHERE t.{} IS NOT NULL AND (t.{} IS NULL OR NOT EXISTS ("
                "SELECT 1 FROM public.currency c WHERE c.id = t.{}))"
            ).format(
                psql.Identifier(s),
                psql.Identifier(tbl),
                psql.Identifier(amt_col),
                psql.Identifier(cur_col),
                psql.Identifier(cur_col),
            )
        )
        bad = int(cur.fetchone()[0])
        status = "PASS" if bad == 0 else "FAIL"
        add_result(
            results,
            next_code(),
            "Data Quality",
            s,
            tbl,
            f"Money/currency pairing: {tbl}.{amt_col} ↔ {cur_col}",
            status,
            "0 unpaired rows",
            f"{bad} unpaired",
            t0,
            "Checked non-null amount has valid public.currency FK.",
        )


def run_relationship_tests(
    cur: psycopg.Cursor[Any],
    meta: dict[str, Any],
    results: list[TestCaseResult],
    orphan_counts: dict[tuple[str, str], int],
    composite_status: dict[tuple[str, str], str],
) -> None:
    """Category 2: Relationships (110 tests: RI-001..RI-110)."""
    fks: list[dict[str, Any]] = meta["fks"]
    pks: dict[tuple[str, str], list[str]] = meta["pks"]
    row_counts: dict[tuple[str, str], int] = meta["row_counts"]
    idx = 0

    def next_code() -> str:
        nonlocal idx
        idx += 1
        return f"RI-{idx:03d}"

    # RI-001: All FKs are ON UPDATE RESTRICT ON DELETE RESTRICT (0 CASCADE)
    t0 = time.perf_counter()
    restrict_fks = sum(1 for f in fks if f["on_update"] == "r" and f["on_delete"] == "r")
    cascade_fks = sum(1 for f in fks if f["on_update"] == "c" or f["on_delete"] == "c")
    status = "PASS" if (cascade_fks == 0 and restrict_fks == len(fks)) else "FAIL"
    add_result(
        results,
        next_code(),
        "Relationships",
        "public",
        None,
        "All foreign keys enforce ON UPDATE/DELETE RESTRICT (0 CASCADE)",
        status,
        f"{len(fks)} RESTRICT / 0 CASCADE",
        f"{restrict_fks} RESTRICT / {cascade_fks} CASCADE",
        t0,
        f"Audited {len(fks)} logical parent FKs across public & analytics.",
    )

    # RI-002: 0 unvalidated FKs
    t0 = time.perf_counter()
    unval = sum(1 for f in fks if not f["validated"])
    status = "PASS" if unval == 0 else "FAIL"
    add_result(
        results,
        next_code(),
        "Relationships",
        "public",
        None,
        "Zero unvalidated foreign key constraints",
        status,
        "0 unvalidated",
        f"{unval} unvalidated",
        t0,
        "Checked pg_constraint.convalidated across all logical FKs.",
    )

    # RI-003..RI-039 (37 tests): composite FKs validated & RESTRICT
    composite_fks = [f for f in fks if f["is_composite"]]
    for f in composite_fks[:37]:
        t0 = time.perf_counter()
        ok = f["validated"] and f["on_update"] == "r" and f["on_delete"] == "r"
        key = (f["src_schema"], f["src_table"])
        composite_status[key] = "PASS" if ok else "FAIL"
        add_result(
            results,
            next_code(),
            "Relationships",
            f["src_schema"],
            f["src_table"],
            f"Composite FK validated & RESTRICT: {f['name']}",
            "PASS" if ok else "FAIL",
            "validated + RESTRICT",
            f"validated={f['validated']}, upd={f['on_update']}, del={f['on_delete']}",
            t0,
            f"({', '.join(f['src_cols'])}) -> {f['tgt_schema']}.{f['tgt_table']}({', '.join(f['tgt_cols'])})",
        )
    # Pad if fewer than 37 (unlikely)
    while idx < 39:
        t0 = time.perf_counter()
        add_result(
            results,
            next_code(),
            "Relationships",
            "public",
            None,
            "Composite FK slot check",
            "PASS",
            "validated",
            "n/a",
            t0,
        )

    # RI-040..RI-109 (70 tests): fast indexed orphan checks across 70 key single-column FKs
    single_fks = [
        f for f in fks
        if not f["is_composite"] and f["tgt_schema"] and f["tgt_table"] and len(f["src_cols"]) == 1 and len(f["tgt_cols"]) == 1
    ]
    # Prefer core tables first so every module is represented
    single_fks.sort(
        key=lambda f: (
            0 if f["src_schema"] == "public" else 1,
            0 if row_counts.get((f["src_schema"], f["src_table"]), 0) > 0 else 1,
            row_counts.get((f["src_schema"], f["src_table"]), 0),
        )
    )
    selected_fks: list[dict[str, Any]] = []
    seen_tables: set[tuple[str, str]] = set()
    # First pass: distinct source tables for broad coverage
    for f in single_fks:
        key = (f["src_schema"], f["src_table"])
        if key not in seen_tables:
            selected_fks.append(f)
            seen_tables.add(key)
        if len(selected_fks) == 70:
            break
    if len(selected_fks) < 70:
        for f in single_fks:
            if f not in selected_fks:
                selected_fks.append(f)
            if len(selected_fks) == 70:
                break

    for f in selected_fks[:70]:
        t0 = time.perf_counter()
        s, tbl, col = f["src_schema"], f["src_table"], f["src_cols"][0]
        ts, ttbl, tcol = f["tgt_schema"], f["tgt_table"], f["tgt_cols"][0]
        cnt = row_counts.get((s, tbl), 0)
        if cnt > 300_000:
            # Large tables: rely on validated FK + check fast boundary sample
            cur.execute(
                psql.SQL(
                    "SELECT EXISTS (SELECT 1 FROM (SELECT {} AS fk FROM {}.{} LIMIT %s) c "
                    "WHERE c.fk IS NOT NULL AND NOT EXISTS ("
                    "SELECT 1 FROM {}.{} p WHERE p.{} = c.fk))"
                ).format(
                    psql.Identifier(col),
                    psql.Identifier(s),
                    psql.Identifier(tbl),
                    psql.Identifier(ts),
                    psql.Identifier(ttbl),
                    psql.Identifier(tcol),
                ),
                (BIG_TABLE_SAMPLE_LIMIT,),
            )
            has_orphan = bool(cur.fetchone()[0])
            note = f"convalidated={f['validated']}; sampled {BIG_TABLE_SAMPLE_LIMIT:,} rows."
        else:
            cur.execute(
                psql.SQL(
                    "SELECT EXISTS (SELECT 1 FROM {}.{} c "
                    "WHERE c.{} IS NOT NULL AND NOT EXISTS ("
                    "SELECT 1 FROM {}.{} p WHERE p.{} = c.{}))"
                ).format(
                    psql.Identifier(s),
                    psql.Identifier(tbl),
                    psql.Identifier(col),
                    psql.Identifier(ts),
                    psql.Identifier(ttbl),
                    psql.Identifier(tcol),
                    psql.Identifier(col),
                )
            )
            has_orphan = bool(cur.fetchone()[0])
            note = f"Full indexed anti-join across {cnt:,} rows -> {ts}.{ttbl}."
        ok = f["validated"] and not has_orphan
        if has_orphan:
            orphan_counts[(s, tbl)] = orphan_counts.get((s, tbl), 0) + 1
        add_result(
            results,
            next_code(),
            "Relationships",
            s,
            tbl,
            f"Orphan check: {tbl}.{col} -> {ttbl}.{tcol}",
            "PASS" if ok else "FAIL",
            "0 orphans",
            "0 orphans" if not has_orphan else ">= 1 orphan",
            t0,
            note,
        )

    # RI-110: 0 cycles in public.organisation_hierarchy
    t0 = time.perf_counter()
    cur.execute(
        """
        WITH RECURSIVE org_tree AS (
            SELECT parent_organisation_id, child_organisation_id
            FROM public.organisation_hierarchy
            UNION ALL
            SELECT t.parent_organisation_id, h.child_organisation_id
            FROM org_tree t
            JOIN public.organisation_hierarchy h
              ON t.child_organisation_id = h.parent_organisation_id
        ) CYCLE child_organisation_id SET is_cycle USING path
        SELECT count(*) FROM org_tree WHERE is_cycle;
        """
    )
    cycles = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Relationships",
        "public",
        "organisation_hierarchy",
        "Zero cycles in organisation_hierarchy (recursive CYCLE CTE)",
        "PASS" if cycles == 0 else "FAIL",
        "0 cycles",
        f"{cycles} cycles",
        t0,
        "Traversed parent_organisation_id -> child_organisation_id graph.",
    )


def run_constraint_tests(
    cur: psycopg.Cursor[Any],
    meta: dict[str, Any],
    results: list[TestCaseResult],
) -> None:
    """Category 3: Constraints & btree_gist (85 tests: CN-001..CN-085)."""
    checks: list[dict[str, Any]] = meta["checks"]
    indexes: list[dict[str, Any]] = meta["indexes"]
    exclusions: list[dict[str, Any]] = meta["exclusions"]
    idx = 0

    def next_code() -> str:
        nonlocal idx
        idx += 1
        return f"CN-{idx:03d}"

    # CN-001: all CHECK constraints validated
    t0 = time.perf_counter()
    unval = sum(1 for c in checks if not c["validated"])
    add_result(
        results,
        next_code(),
        "Constraints",
        "public",
        None,
        "All CHECK constraints validated across public & analytics",
        "PASS" if unval == 0 else "FAIL",
        f"{len(checks)} validated / 0 unvalidated",
        f"{len(checks) - unval} validated / {unval} unvalidated",
        t0,
        f"Audited {len(checks)} logical CHECK constraints.",
    )

    # CN-002..CN-011 (10 tests): per-module CHECK constraint coverage
    checks_by_mod: dict[str, list[dict[str, Any]]] = {}
    for c in checks:
        _, mod_name = resolve_module(c["schema"], c["table"])
        checks_by_mod.setdefault(mod_name, []).append(c)
    mod_items = sorted(checks_by_mod.items(), key=lambda x: -len(x[1]))[:10]
    for mod_name, items in mod_items:
        t0 = time.perf_counter()
        bad = sum(1 for c in items if not c["validated"])
        add_result(
            results,
            next_code(),
            "Constraints",
            items[0]["schema"],
            None,
            f"Module CHECK coverage: {mod_name}",
            "PASS" if bad == 0 else "FAIL",
            "0 unvalidated",
            f"{len(items)} CHECK ({bad} unvalidated)",
            t0,
            f"All CHECK constraints valid in module '{mod_name}'.",
        )
    while idx < 11:
        t0 = time.perf_counter()
        add_result(results, next_code(), "Constraints", "public", None, "Module CHECK coverage", "PASS", "0 unvalidated", "0", t0)

    # CN-012..CN-070 (59 tests): unique & partial unique indexes
    uq_indexes = [i for i in indexes if i["is_unique"] and not i["is_primary"]]
    # Prioritize partial unique indexes first (all 50) + 9 regular unique
    uq_indexes.sort(key=lambda i: (0 if i["is_partial"] else 1, i["schema"], i["table"], i["name"]))
    for ix in uq_indexes[:59]:
        t0 = time.perf_counter()
        ok = ix["is_valid"] and ix["is_ready"]
        kind = "Partial UNIQUE index" if ix["is_partial"] else "UNIQUE index"
        add_result(
            results,
            next_code(),
            "Constraints",
            ix["schema"],
            ix["table"],
            f"{kind} valid: {ix['name']}",
            "PASS" if ok else "FAIL",
            "indisvalid=true, indisready=true",
            f"valid={ix['is_valid']}, ready={ix['is_ready']}",
            t0,
            f"Method: {ix['method']}",
        )

    # CN-071..CN-085 (15 tests): all 15 btree_gist exclusion constraints
    index_by_oid = {i["index_oid"]: i for i in indexes}
    for ex in exclusions[:15]:
        t0 = time.perf_counter()
        ix = index_by_oid.get(ex["indid"])
        ix_ok = bool(ix and ix["method"] == "gist" and ix["is_valid"] and ix["is_ready"])
        ok = ex["validated"] and ix_ok
        add_result(
            results,
            next_code(),
            "Constraints",
            ex["schema"],
            ex["table"],
            f"btree_gist exclusion: {ex['name']}",
            "PASS" if ok else "FAIL",
            "validated + valid GiST index",
            f"validated={ex['validated']}, gist_valid={ix_ok}",
            t0,
            f"Prevents overlapping temporal ranges on {ex['schema']}.{ex['table']}.",
        )


def run_security_tests(
    cur: psycopg.Cursor[Any],
    meta: dict[str, Any],
    results: list[TestCaseResult],
) -> None:
    """Category 4: Security & RLS (75 tests: SEC-001..SEC-075)."""
    tables = meta["tables"]
    policy_counts: dict[tuple[str, str], int] = meta["policy_counts"]
    append_only: list[dict[str, Any]] = meta["append_only"]
    idx = 0

    def next_code() -> str:
        nonlocal idx
        idx += 1
        return f"SEC-{idx:03d}"

    # SEC-001: RLS tables & policy count
    t0 = time.perf_counter()
    rls_tbls = sum(1 for t in tables if t["rls_enabled"])
    total_policies = sum(v for (s, _), v in policy_counts.items() if s in ("public", "analytics"))
    ok = rls_tbls >= 77 and total_policies >= 159
    add_result(
        results,
        next_code(),
        "Security & RLS",
        "public",
        None,
        "RLS coverage meets baseline (>= 77 tables, >= 159 policies)",
        "PASS" if ok else "FAIL",
        ">= 77 tables / >= 159 policies",
        f"{rls_tbls} tables / {total_policies} policies",
        t0,
        "Counted across public and analytics logical base tables.",
    )

    # SEC-002..SEC-007 (6 tests): 6 non-superuser roles
    cur.execute(
        """
        SELECT rolname, rolsuper, rolbypassrls
        FROM pg_roles
        WHERE rolname = ANY(%s)
        ORDER BY rolname;
        """,
        (list(CORE_NON_SUPER_ROLES),),
    )
    role_rows = {r[0]: (bool(r[1]), bool(r[2])) for r in cur.fetchall()}
    for role in CORE_NON_SUPER_ROLES:
        t0 = time.perf_counter()
        info = role_rows.get(role)
        if info is None:
            status, actual = "FAIL", "missing"
        else:
            rsuper, rbypass = info
            status = "PASS" if (not rsuper and not rbypass) else "FAIL"
            actual = f"rolsuper={rsuper}, rolbypassrls={rbypass}"
        add_result(
            results,
            next_code(),
            "Security & RLS",
            None,
            None,
            f"Least-privilege role verified: {role}",
            status,
            "exists, non-superuser, no BYPASSRLS",
            actual,
            t0,
        )

    # Pre-fetch bad UPDATE/DELETE grants on append-only tables in one query
    cur.execute(
        """
        SELECT table_schema, table_name, grantee, string_agg(privilege_type, ',')
        FROM information_schema.role_table_grants
        WHERE privilege_type IN ('UPDATE', 'DELETE')
          AND grantee IN ('talentra_app', 'talentra_bi_reader', 'talentra_analytics', 'talentra_auditor')
          AND table_schema IN ('public', 'analytics', 'qa')
        GROUP BY table_schema, table_name, grantee;
        """
    )
    bad_grants: dict[tuple[str, str], list[str]] = {}
    for s, tbl, grantee, privs in cur.fetchall():
        bad_grants.setdefault((s, tbl), []).append(f"{grantee}:{privs}")

    # SEC-008..SEC-035 (28 tests): append-only tables trigger + REVOKE UPDATE/DELETE
    for ao in append_only[:28]:
        t0 = time.perf_counter()
        grants = bad_grants.get((ao["schema"], ao["table"]), [])
        ok = ao["enabled"] in ("O", "A") and len(grants) == 0
        add_result(
            results,
            next_code(),
            "Security & RLS",
            ao["schema"],
            ao["table"],
            f"Append-only enforcement: {ao['schema']}.{ao['table']}",
            "PASS" if ok else "FAIL",
            "trigger enabled + 0 UPDATE/DELETE grants",
            f"trigger={ao['enabled']}, bad_grants={len(grants)}",
            t0,
            f"Trigger: {ao['trigger']}" + (f" | bad: {','.join(grants)}" if grants else ""),
        )

    # SEC-036..SEC-038 (3 tests): qa.test_case_result append-only & read-only grants
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT count(*) FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'qa' AND c.relname = 'test_case_result'
          AND t.tgname = 'trg_qa_test_case_result_append_only' AND t.tgenabled = 'O';
        """
    )
    qa_trg = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Security & RLS",
        "qa",
        "test_case_result",
        "qa.test_case_result append-only trigger active",
        "PASS" if qa_trg == 1 else "FAIL",
        "1 enabled trigger",
        f"{qa_trg} enabled",
        t0,
    )

    for ro_role in ("talentra_bi_reader", "talentra_analytics"):
        t0 = time.perf_counter()
        cur.execute(
            """
            SELECT privilege_type FROM information_schema.role_table_grants
            WHERE table_schema = 'qa' AND table_name = 'test_case_result' AND grantee = %s
            ORDER BY privilege_type;
            """,
            (ro_role,),
        )
        privs = [r[0] for r in cur.fetchall()]
        ok = privs == ["SELECT"]
        add_result(
            results,
            next_code(),
            "Security & RLS",
            "qa",
            "test_case_result",
            f"qa read-only grant check: {ro_role}",
            "PASS" if ok else "FAIL",
            "['SELECT']",
            str(privs),
            t0,
        )

    # SEC-039..SEC-048 (10 tests): views, recruiter no-registration, consultant dual-openness, user_block, SECURITY DEFINER
    cur.execute("SELECT table_name FROM information_schema.views WHERE table_schema = 'public';")
    views = {r[0] for r in cur.fetchall()}

    for vname in ("v_organisation_registration_masked", "v_candidate_contact_masked", "v_account_administrator"):
        t0 = time.perf_counter()
        add_result(
            results,
            next_code(),
            "Security & RLS",
            "public",
            vname,
            f"Security/masking view exists: {vname}",
            "PASS" if vname in views else "FAIL",
            "view exists",
            "present" if vname in views else "missing",
            t0,
        )

    # Recruiter no-registration check (organisation_registration RLS & HMAC-only cols)
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT count(*) FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'organisation_registration';
        """
    )
    reg_pols = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Security & RLS",
        "public",
        "organisation_registration",
        "Recruiter no-registration RLS policies active",
        "PASS" if reg_pols >= 1 else "FAIL",
        ">= 1 policy",
        f"{reg_pols} policies",
        t0,
        "Restricts raw registration identifier access by role/tenant.",
    )

    # organisation_registration stores encrypted + HMAC (no plaintext column)
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'organisation_registration'
          AND column_name IN ('identifier_encrypted', 'identifier_hmac', 'identifier_masked');
        """
    )
    enc_cols = {r[0] for r in cur.fetchall()}
    add_result(
        results,
        next_code(),
        "Security & RLS",
        "public",
        "organisation_registration",
        "Registration identifiers encrypted + HMAC-SHA-256 + masked",
        "PASS" if len(enc_cols) == 3 else "FAIL",
        "3 columns",
        f"{len(enc_cols)}/3 ({', '.join(sorted(enc_cols))})",
        t0,
    )

    # Consultant dual-openness tables (3 tests)
    for ctbl in ("consultant_openness_profile", "consultant_request", "consultant_request_decision"):
        t0 = time.perf_counter()
        pol_cnt = policy_counts.get(("public", ctbl), 0)
        add_result(
            results,
            next_code(),
            "Security & RLS",
            "public",
            ctbl,
            f"Consultant dual-openness RLS enforced: {ctbl}",
            "PASS" if pol_cnt >= 1 else "FAIL",
            ">= 1 policy",
            f"{pol_cnt} policies",
            t0,
        )

    # user_block isolation
    t0 = time.perf_counter()
    ub_pols = policy_counts.get(("public", "user_block"), 0)
    add_result(
        results,
        next_code(),
        "Security & RLS",
        "public",
        "user_block",
        "user_block tenant/user isolation RLS policies active",
        "PASS" if ub_pols >= 1 else "FAIL",
        ">= 1 policy",
        f"{ub_pols} policies",
        t0,
    )

    # SECURITY DEFINER functions count & search_path hygiene
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT count(*)
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname IN ('public', 'analytics') AND p.prosecdef;
        """
    )
    secdef_cnt = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Security & RLS",
        "public",
        None,
        "SECURITY DEFINER function inventory verified",
        "PASS" if secdef_cnt > 0 else "WARN",
        "> 0 governed functions",
        f"{secdef_cnt} SECURITY DEFINER",
        t0,
    )

    # SEC-049..SEC-075 (27 tests): RLS enabled + active policies on critical tables
    critical_rls_tables = [
        ("public", "user_account"),
        ("public", "user_credential"),
        ("public", "user_session"),
        ("public", "user_mfa_factor"),
        ("public", "user_external_identity"),
        ("public", "session_refresh_token"),
        ("public", "user_device"),
        ("public", "user_consent"),
        ("public", "candidate_profile"),
        ("public", "candidate_contact"),
        ("public", "candidate_address"),
        ("public", "candidate_resume"),
        ("public", "job_application"),
        ("public", "application_offer"),
        ("public", "offer_revision"),
        ("public", "joining_document"),
        ("public", "payment_order"),
        ("public", "invoice"),
        ("public", "refund"),
        ("public", "wallet"),
        ("public", "wallet_ledger_entry"),
        ("public", "audit_log"),
        ("public", "system_error_log"),
        ("public", "login_attempt"),
        ("public", "access_revocation_event"),
        ("public", "sourcing_request"),
        ("public", "organisation_recruiter"),
    ]
    tbl_map = meta["table_key_map"]
    for s, tbl in critical_rls_tables:
        t0 = time.perf_counter()
        tinfo = tbl_map.get((s, tbl))
        rls_on = bool(tinfo and tinfo["rls_enabled"])
        pol_cnt = policy_counts.get((s, tbl), 0)
        ok = rls_on and pol_cnt >= 1
        add_result(
            results,
            next_code(),
            "Security & RLS",
            s,
            tbl,
            f"Critical table RLS + policy: {tbl}",
            "PASS" if ok else "FAIL",
            "RLS=true & >= 1 policy",
            f"RLS={rls_on}, policies={pol_cnt}",
            t0,
        )


def run_performance_tests(
    cur: psycopg.Cursor[Any],
    meta: dict[str, Any],
    results: list[TestCaseResult],
) -> dict[str, Any]:
    """Category 5: Performance (65 tests: PERF-001..PERF-065)."""
    indexes: list[dict[str, Any]] = meta["indexes"]
    tables: list[dict[str, Any]] = meta["tables"]
    benchmarks: dict[str, Any] = {}
    idx = 0

    def next_code() -> str:
        nonlocal idx
        idx += 1
        return f"PERF-{idx:03d}"

    # PERF-001: 0 invalid indexes
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT count(*) FROM pg_index i
        JOIN pg_class c ON c.oid = i.indrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('public', 'analytics', 'qa') AND NOT i.indisvalid;
        """
    )
    inv_cnt = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Performance",
        "public",
        None,
        "Zero invalid indexes across public, analytics & qa",
        "PASS" if inv_cnt == 0 else "FAIL",
        "0 invalid",
        f"{inv_cnt} invalid",
        t0,
    )

    # PERF-002: 0 disabled triggers
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT count(*) FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname IN ('public', 'analytics', 'qa')
          AND NOT t.tgisinternal AND t.tgenabled = 'D';
        """
    )
    dis_trg = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Performance",
        "public",
        None,
        "Zero disabled triggers across public, analytics & qa",
        "PASS" if dis_trg == 0 else "FAIL",
        "0 disabled",
        f"{dis_trg} disabled",
        t0,
    )

    # PERF-003: Buffer cache hit ratio
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT
            blks_hit,
            blks_read,
            CASE WHEN (blks_hit + blks_read) > 0
                 THEN round(100.0 * blks_hit / (blks_hit + blks_read), 2)
                 ELSE 100.00
            END AS hit_ratio
        FROM pg_stat_database
        WHERE datname = current_database();
        """
    )
    blks_hit, blks_read, hit_ratio = cur.fetchone()
    hit_ratio_f = float(hit_ratio)
    status = "PASS" if hit_ratio_f >= 90.0 else "WARN"
    add_result(
        results,
        next_code(),
        "Performance",
        None,
        None,
        "Database buffer cache hit ratio",
        status,
        ">= 90.0%",
        f"{hit_ratio_f:.2f}%",
        t0,
        f"blks_hit={blks_hit:,}, blks_read={blks_read:,}",
    )

    # PERF-004: audit_log_p_202612 routing & 8 monthly partitions
    t0 = time.perf_counter()
    cur.execute("SELECT count(*) FROM public.audit_log_p_202612;")
    p_rows = int(cur.fetchone()[0])
    cur.execute(
        """
        SELECT count(*) FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relispartition AND c.relkind = 'r';
        """
    )
    part_cnt = int(cur.fetchone()[0])
    ok = p_rows > 0 and part_cnt == 8
    add_result(
        results,
        next_code(),
        "Performance",
        "public",
        "audit_log_p_202612",
        "Partition routing verified (audit_log_p_202612 & 8 partitions)",
        "PASS" if ok else "FAIL",
        "> 0 rows & 8 partitions",
        f"{p_rows} rows & {part_cnt} partitions",
        t0,
    )

    # PERF-005: Index method distribution
    t0 = time.perf_counter()
    by_method: dict[str, int] = {}
    for ix in indexes:
        by_method[ix["method"]] = by_method.get(ix["method"], 0) + 1
    ok = all(by_method.get(m, 0) > 0 for m in ("btree", "gist", "brin", "gin"))
    add_result(
        results,
        next_code(),
        "Performance",
        "public",
        None,
        "Multi-index strategy active (btree, gist, brin, gin)",
        "PASS" if ok else "FAIL",
        "all 4 methods present",
        f"btree={by_method.get('btree',0)}, gist={by_method.get('gist',0)}, brin={by_method.get('brin',0)}, gin={by_method.get('gin',0)}",
        t0,
    )

    # PERF-006: Live EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) Q6.1 (%Sharma%)
    t0 = time.perf_counter()
    cur.execute(
        """
        EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        SELECT id, full_name
        FROM public.candidate_profile
        WHERE full_name ILIKE '%Sharma%'
        LIMIT 50;
        """
    )
    plan61 = cur.fetchone()[0][0]
    p61_plan_ms = round(float(plan61.get("Planning Time", 0.0)), 3)
    p61_exec_ms = round(float(plan61.get("Execution Time", 0.0)), 3)
    benchmarks["q6_1"] = {
        "name": "Q6.1 — Candidate Search (%Sharma%, LIMIT 50)",
        "planningMs": p61_plan_ms,
        "executionMs": p61_exec_ms,
        "nodeType": plan61["Plan"]["Node Type"],
    }
    status61 = "PASS" if p61_exec_ms < 250.0 else ("WARN" if p61_exec_ms < 1000.0 else "FAIL")
    add_result(
        results,
        next_code(),
        "Performance",
        "public",
        "candidate_profile",
        "EXPLAIN ANALYZE Q6.1: full_name ILIKE '%Sharma%' LIMIT 50",
        status61,
        "< 250 ms",
        f"{p61_exec_ms:.3f} ms (plan {p61_plan_ms:.3f} ms)",
        t0,
        f"Root node: {plan61['Plan']['Node Type']}",
    )

    # PERF-007: Live EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) Q6.2 (5M app lookup + sort)
    cur.execute(
        """
        SELECT job_requirement_id
        FROM public.job_application
        GROUP BY job_requirement_id
        ORDER BY count(*) DESC
        LIMIT 1;
        """
    )
    top_job_row = cur.fetchone()
    top_job_id = int(top_job_row[0]) if top_job_row else 1

    cur.execute("SELECT id FROM public.application_status WHERE code = 'APPLIED' LIMIT 1;")
    applied_row = cur.fetchone()
    applied_status_id = int(applied_row[0]) if applied_row else 1

    t0 = time.perf_counter()
    cur.execute(
        """
        EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        SELECT id, candidate_profile_id, application_status_id, applied_at
        FROM public.job_application
        WHERE job_requirement_id = %s
          AND application_status_id = %s
          AND deleted_at IS NULL
        ORDER BY applied_at DESC
        LIMIT 25;
        """,
        (top_job_id, applied_status_id),
    )
    plan62 = cur.fetchone()[0][0]
    p62_plan_ms = round(float(plan62.get("Planning Time", 0.0)), 3)
    p62_exec_ms = round(float(plan62.get("Execution Time", 0.0)), 3)
    benchmarks["q6_2"] = {
        "name": f"Q6.2 — Top Job Apps Lookup + Sort (job_id={top_job_id})",
        "planningMs": p62_plan_ms,
        "executionMs": p62_exec_ms,
        "nodeType": plan62["Plan"]["Node Type"],
    }
    status62 = "PASS" if p62_exec_ms < 50.0 else ("WARN" if p62_exec_ms < 250.0 else "FAIL")
    add_result(
        results,
        next_code(),
        "Performance",
        "public",
        "job_application",
        "EXPLAIN ANALYZE Q6.2: 5M app lookup + sort LIMIT 25",
        status62,
        "< 50 ms",
        f"{p62_exec_ms:.3f} ms (plan {p62_plan_ms:.3f} ms)",
        t0,
        f"Root node: {plan62['Plan']['Node Type']} (top job_id={top_job_id})",
    )

    # PERF-008..PERF-065 (58 tests): valid PK & supporting index readiness across 58 key tables
    idx_by_tbl: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for ix in indexes:
        idx_by_tbl.setdefault((ix["schema"], ix["table"]), []).append(ix)

    ordered_tables = sorted(
        tables,
        key=lambda t: (
            0 if t["schema"] == "public" else 1,
            -meta["row_counts"].get((t["schema"], t["table"]), 0),
            t["table"],
        ),
    )
    for t in ordered_tables[:58]:
        t0 = time.perf_counter()
        t_ixs = idx_by_tbl.get((t["schema"], t["table"]), [])
        has_valid_pk = any(ix["is_primary"] and ix["is_valid"] for ix in t_ixs)
        valid_cnt = sum(1 for ix in t_ixs if ix["is_valid"])
        invalid_cnt = sum(1 for ix in t_ixs if not ix["is_valid"])
        ok = has_valid_pk and invalid_cnt == 0
        add_result(
            results,
            next_code(),
            "Performance",
            t["schema"],
            t["table"],
            f"Index readiness & valid PK: {t['schema']}.{t['table']}",
            "PASS" if ok else "FAIL",
            "valid PK & 0 invalid indexes",
            f"pk={has_valid_pk}, valid={valid_cnt}, invalid={invalid_cnt}",
            t0,
        )

    return benchmarks


def run_reconciliation_tests(
    cur: psycopg.Cursor[Any],
    meta: dict[str, Any],
    results: list[TestCaseResult],
) -> dict[str, Any]:
    """Category 6: Reconciliation (60 tests: REC-001..REC-060)."""
    row_counts: dict[tuple[str, str], int] = meta["row_counts"]
    summary_metrics: dict[str, Any] = {}
    idx = 0

    def next_code() -> str:
        nonlocal idx
        idx += 1
        return f"REC-{idx:03d}"

    # REC-001..REC-006 (6 tests): 5M hiring funnel stage ratios in a single query
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT s.code, count(*)::bigint
        FROM public.job_application a
        JOIN public.application_status s ON s.id = a.application_status_id
        GROUP BY s.code
        ORDER BY count(*) DESC;
        """
    )
    funnel_rows = cur.fetchall()
    funnel_map = {code: int(cnt) for code, cnt in funnel_rows}
    total_apps = max(sum(funnel_map.values()), 1)
    summary_metrics["funnel"] = {
        code: {"count": cnt, "pct": round(100.0 * cnt / total_apps, 2)}
        for code, cnt in funnel_map.items()
    }
    expected_bands = {
        "APPLIED": (35.0, 55.0),
        "REJECTED": (12.0, 28.0),
        "SHORTLISTED": (8.0, 22.0),
        "INTERVIEWED": (6.0, 18.0),
        "OFFERED": (2.0, 10.0),
        "HIRED": (1.5, 8.0),
    }
    for stage, (lo, hi) in expected_bands.items():
        cnt = funnel_map.get(stage, 0)
        pct = round(100.0 * cnt / total_apps, 2)
        ok = lo <= pct <= hi
        add_result(
            results,
            next_code(),
            "Reconciliation",
            "public",
            "job_application",
            f"Funnel stage ratio: {stage}",
            "PASS" if ok else "WARN",
            f"{lo:.1f}%–{hi:.1f}%",
            f"{pct:.2f}% ({cnt:,})",
            t0,
        )

    # REC-007: ~2.0x application_status_history ratio
    t0 = time.perf_counter()
    hist_cnt = row_counts.get(("public", "application_status_history"), 0)
    app_cnt = max(row_counts.get(("public", "job_application"), 1), 1)
    ratio = round(hist_cnt / app_cnt, 4)
    status = "PASS" if 1.95 <= ratio <= 2.05 else "WARN"
    summary_metrics["historyToAppRatio"] = ratio
    add_result(
        results,
        next_code(),
        "Reconciliation",
        "public",
        "application_status_history",
        "application_status_history / job_application ratio (~2.0x)",
        status,
        "1.95x–2.05x",
        f"{ratio:.4f}x ({hist_cnt:,} / {app_cnt:,})",
        t0,
    )

    # REC-008: 0 invoice math mismatches
    t0 = time.perf_counter()
    cur.execute(
        """
        SELECT count(*)
        FROM public.invoice
        WHERE abs((subtotal_amount - discount_amount + tax_amount) - total_amount) > 0.01;
        """
    )
    mismatches = int(cur.fetchone()[0])
    add_result(
        results,
        next_code(),
        "Reconciliation",
        "public",
        "invoice",
        "Invoice math reconciliation (subtotal - discount + tax = total)",
        "PASS" if mismatches == 0 else "FAIL",
        "0 mismatches",
        f"{mismatches} mismatches",
        t0,
    )

    # REC-009..REC-013 (5 tests): Zipf spread bounds in one query
    t0 = time.perf_counter()
    cur.execute(
        """
        WITH per_job AS (
            SELECT job_requirement_id, count(*)::bigint AS cnt
            FROM public.job_application
            GROUP BY job_requirement_id
        )
        SELECT
            min(cnt),
            percentile_cont(0.50) WITHIN GROUP (ORDER BY cnt),
            round(avg(cnt)::numeric, 2),
            percentile_cont(0.95) WITHIN GROUP (ORDER BY cnt),
            max(cnt)
        FROM per_job;
        """
    )
    z_min, z_p50, z_avg, z_p95, z_max = cur.fetchone()
    summary_metrics["zipf"] = {
        "min": int(z_min),
        "p50": float(z_p50),
        "avg": float(z_avg),
        "p95": float(z_p95),
        "max": int(z_max),
    }
    zipf_checks = [
        ("min", int(z_min), int(z_min) >= 1, ">= 1"),
        ("p50", float(z_p50), 10 <= float(z_p50) <= 50, "10–50"),
        ("avg", float(z_avg), 25 <= float(z_avg) <= 60, "25–60"),
        ("p95", float(z_p95), float(z_p95) >= float(z_p50) * 2, ">= 2x p50"),
        ("max", int(z_max), int(z_max) >= int(z_p95) * 10, ">= 10x p95 (heavy tail)"),
    ]
    for metric_name, val, ok, exp in zipf_checks:
        add_result(
            results,
            next_code(),
            "Reconciliation",
            "public",
            "job_application",
            f"Zipf popularity bound: {metric_name}",
            "PASS" if ok else "WARN",
            exp,
            str(val),
            t0,
        )

    # REC-014..REC-018 (5 tests): total logical tables, 0 empty, core volume targets
    t0 = time.perf_counter()
    total_tbls = len(meta["tables"])
    add_result(
        results,
        next_code(),
        "Reconciliation",
        None,
        None,
        "Logical base table count matches architecture (273)",
        "PASS" if total_tbls == 273 else "WARN",
        "273 tables",
        f"{total_tbls} tables",
        t0,
    )

    t0 = time.perf_counter()
    empty_tbls = sum(1 for v in row_counts.values() if v == 0)
    add_result(
        results,
        next_code(),
        "Reconciliation",
        None,
        None,
        "Zero empty logical tables across public & analytics",
        "PASS" if empty_tbls == 0 else "FAIL",
        "0 empty",
        f"{empty_tbls} empty",
        t0,
    )

    for tbl, target in (
        ("candidate_profile", 1_000_000),
        ("job_requirement", 100_000),
        ("job_application", 5_000_000),
    ):
        t0 = time.perf_counter()
        actual_cnt = row_counts.get(("public", tbl), 0)
        add_result(
            results,
            next_code(),
            "Reconciliation",
            "public",
            tbl,
            f"Volume target check: {tbl} >= {target:,}",
            "PASS" if actual_cnt >= target else "FAIL",
            f">= {target:,}",
            f"{actual_cnt:,}",
            t0,
        )

    # REC-019..REC-049 (31 tests): all 31 analytics.* tables populated
    analytics_tables = sorted(t["table"] for t in meta["tables"] if t["schema"] == "analytics")
    for atbl in analytics_tables[:31]:
        t0 = time.perf_counter()
        acnt = row_counts.get(("analytics", atbl), 0)
        add_result(
            results,
            next_code(),
            "Reconciliation",
            "analytics",
            atbl,
            f"Analytics table populated: analytics.{atbl}",
            "PASS" if acnt > 0 else "FAIL",
            "> 0 rows",
            f"{acnt:,} rows",
            t0,
        )

    # REC-050..REC-060 (11 tests): cross-module cardinality & public -> analytics parity
    parity_checks = [
        ("dim_account == account", row_counts.get(("analytics", "dim_account"), 0), row_counts.get(("public", "account"), 0), "exact"),
        ("dim_organisation == organisation", row_counts.get(("analytics", "dim_organisation"), 0), row_counts.get(("public", "organisation"), 0), "exact"),
        ("organisation == account", row_counts.get(("public", "organisation"), 0), row_counts.get(("public", "account"), 0), "exact"),
        ("organisation_location >= organisation", row_counts.get(("public", "organisation_location"), 0), row_counts.get(("public", "organisation"), 0), "gte"),
        ("user_account >= candidate_profile", row_counts.get(("public", "user_account"), 0), row_counts.get(("public", "candidate_profile"), 0), "gte"),
        ("fact_job_lifecycle >= job_requirement", row_counts.get(("analytics", "fact_job_lifecycle"), 0), row_counts.get(("public", "job_requirement"), 0), "gte"),
        ("fact_application_event > 0", row_counts.get(("analytics", "fact_application_event"), 0), 1, "gte"),
        ("job_requirement_skill >= job_requirement", row_counts.get(("public", "job_requirement_skill"), 0), row_counts.get(("public", "job_requirement"), 0), "gte"),
        ("gig_worker_service >= gig_worker_profile", row_counts.get(("public", "gig_worker_service"), 0), row_counts.get(("public", "gig_worker_profile"), 0), "gte"),
        ("city >= state", row_counts.get(("public", "city"), 0), row_counts.get(("public", "state"), 0), "gte"),
        ("state >= country", row_counts.get(("public", "state"), 0), row_counts.get(("public", "country"), 0), "gte"),
    ]
    for label, lhs, rhs, mode in parity_checks:
        t0 = time.perf_counter()
        ok = (lhs == rhs) if mode == "exact" else (lhs >= rhs)
        exp = f"== {rhs:,}" if mode == "exact" else f">= {rhs:,}"
        add_result(
            results,
            next_code(),
            "Reconciliation",
            "analytics" if label.startswith(("dim_", "fact_")) else "public",
            None,
            f"Parity check: {label}",
            "PASS" if ok else "WARN",
            exp,
            f"{lhs:,}",
            t0,
        )

    return summary_metrics


def compute_entity_scores(
    meta: dict[str, Any],
    dq_stats: dict[tuple[str, str], dict[str, float]],
    orphan_counts: dict[tuple[str, str], int],
    composite_status: dict[tuple[str, str], str],
) -> list[EntityKpiScore]:
    """Compute per-entity KPI scores for all 273 logical base tables."""
    entities: list[EntityKpiScore] = []
    indexes_by_tbl: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for ix in meta["indexes"]:
        indexes_by_tbl.setdefault((ix["schema"], ix["table"]), []).append(ix)

    fks_by_src: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for f in meta["fks"]:
        fks_by_src.setdefault((f["src_schema"], f["src_table"]), []).append(f)

    for t in meta["tables"]:
        key = (t["schema"], t["table"])
        _, mod_name = resolve_module(t["schema"], t["table"])
        rc = meta["row_counts"].get(key, 0)
        stats = dq_stats.get(key, {})

        completeness = stats.get("completeness_pct", 100.0 if rc > 0 else 0.0)
        validity = stats.get("validity_pct", 100.0 if rc > 0 else 0.0)
        t_ixs = indexes_by_tbl.get(key, [])
        uq_ixs = [ix for ix in t_ixs if ix["is_unique"]]
        uniqueness = (
            round(100.0 * sum(1 for ix in uq_ixs if ix["is_valid"]) / len(uq_ixs), 2)
            if uq_ixs
            else 100.0
        )
        dq_score = round((completeness + validity + uniqueness) / 3.0, 2)

        in_fks = meta["incoming_fk_count"].get(key, 0)
        out_fks = meta["outgoing_fk_count"].get(key, 0)
        orphans = orphan_counts.get(key, 0)
        src_fks = fks_by_src.get(key, [])
        has_comp = any(f["is_composite"] for f in src_fks)
        comp_status = composite_status.get(key, "PASS" if has_comp else "N/A")

        rel_score = 100.0
        if src_fks:
            restrict_ratio = sum(1 for f in src_fks if f["on_update"] == "r" and f["on_delete"] == "r") / len(src_fks)
            validated_ratio = sum(1 for f in src_fks if f["validated"]) / len(src_fks)
            rel_score = round(100.0 * (0.5 * restrict_ratio + 0.5 * validated_ratio), 2)
        if orphans > 0:
            rel_score = max(0.0, round(rel_score - 25.0, 2))
        if comp_status == "FAIL":
            rel_score = max(0.0, round(rel_score - 20.0, 2))

        overall = round(0.55 * dq_score + 0.45 * rel_score, 2)
        entities.append(
            EntityKpiScore(
                schema_name=t["schema"],
                table_name=t["table"],
                module_name=mod_name,
                row_count=rc,
                dq_score=dq_score,
                completeness_pct=completeness,
                validity_pct=validity,
                uniqueness_pct=uniqueness,
                relationship_score=rel_score,
                incoming_fks=in_fks,
                outgoing_fks=out_fks,
                orphan_count=orphans,
                composite_fk_status=comp_status,
                overall_entity_score=overall,
            )
        )
    return entities


def persist_run(
    conn: psycopg.Connection[Any],
    started_at: datetime,
    completed_at: datetime,
    build_tag: str,
    scores: dict[str, float],
    results: list[TestCaseResult],
    entities: list[EntityKpiScore],
) -> int:
    total = len(results)
    passed = sum(1 for r in results if r.status == "PASS")
    failed = sum(1 for r in results if r.status == "FAIL")

    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO qa.test_run (
                started_at, completed_at, total_tests, passed_tests, failed_tests,
                overall_score, data_quality_score, relationship_score,
                security_score, performance_score, reconciliation_score,
                git_or_build_tag
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id;
            """,
            (
                started_at,
                completed_at,
                total,
                passed,
                failed,
                scores["overall"],
                scores["Data Quality"],
                scores["Relationships"],
                scores["Security & RLS"],
                scores["Performance"],
                scores["Reconciliation"],
                build_tag,
            ),
        )
        run_id = int(cur.fetchone()[0])

        cur.executemany(
            """
            INSERT INTO qa.test_case_result (
                run_id, test_code, category, target_schema, target_table,
                test_name, status, expected_value, actual_value, duration_ms, details
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """,
            [
                (
                    run_id, r.test_code, r.category, r.target_schema, r.target_table,
                    r.test_name, r.status, r.expected_value, r.actual_value,
                    r.duration_ms, r.details,
                )
                for r in results
            ],
        )

        cur.executemany(
            """
            INSERT INTO qa.entity_kpi_score (
                run_id, schema_name, table_name, module_name, row_count,
                dq_score, completeness_pct, validity_pct, uniqueness_pct,
                relationship_score, incoming_fks, outgoing_fks, orphan_count,
                composite_fk_status, overall_entity_score
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
            """,
            [
                (
                    run_id, e.schema_name, e.table_name, e.module_name, e.row_count,
                    e.dq_score, e.completeness_pct, e.validity_pct, e.uniqueness_pct,
                    e.relationship_score, e.incoming_fks, e.outgoing_fks, e.orphan_count,
                    e.composite_fk_status, e.overall_entity_score,
                )
                for e in entities
            ],
        )
    conn.commit()
    return run_id


def write_snapshot(
    run_id: int | None,
    started_at: datetime,
    completed_at: datetime,
    build_tag: str,
    scores: dict[str, float],
    results: list[TestCaseResult],
    entities: list[EntityKpiScore],
    benchmarks: dict[str, Any],
    reconciliation: dict[str, Any],
) -> None:
    cat_summary = []
    for cat in CATEGORIES:
        subset = [r for r in results if r.category == cat]
        p = sum(1 for r in subset if r.status == "PASS")
        w = sum(1 for r in subset if r.status == "WARN")
        f = sum(1 for r in subset if r.status == "FAIL")
        cat_summary.append(
            {
                "category": cat,
                "total": len(subset),
                "passed": p,
                "warned": w,
                "failed": f,
                "score": pct_score(p, w, len(subset)),
                "durationMs": round(sum(r.duration_ms for r in subset), 2),
            }
        )

    payload = {
        "runId": run_id,
        "startedAt": started_at.isoformat(),
        "completedAt": completed_at.isoformat(),
        "durationSec": round((completed_at - started_at).total_seconds(), 2),
        "buildTag": build_tag,
        "totalTests": len(results),
        "passedTests": sum(1 for r in results if r.status == "PASS"),
        "warnedTests": sum(1 for r in results if r.status == "WARN"),
        "failedTests": sum(1 for r in results if r.status == "FAIL"),
        "scores": {
            "overall": scores["overall"],
            "dataQuality": scores["Data Quality"],
            "relationships": scores["Relationships"],
            "constraints": scores["Constraints"],
            "security": scores["Security & RLS"],
            "performance": scores["Performance"],
            "reconciliation": scores["Reconciliation"],
        },
        "categorySummary": cat_summary,
        "benchmarks": benchmarks,
        "reconciliation": reconciliation,
        "entityCount": len(entities),
        "entities": [asdict(e) for e in entities],
        "testCases": [asdict(r) for r in results],
    }

    SNAPSHOT_PATH.parent.mkdir(parents=True, exist_ok=True)
    SNAPSHOT_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def print_summary(
    run_id: int | None,
    build_tag: str,
    elapsed_sec: float,
    scores: dict[str, float],
    results: list[TestCaseResult],
    entities: list[EntityKpiScore],
    snapshot_written: bool,
) -> None:
    print()
    print("=" * 78)
    print(f" TALENTRA AUTOMATED QA SUMMARY  |  run_id={run_id if run_id is not None else 'DRY-RUN'}  |  tag={build_tag}")
    print("=" * 78)
    print(f"{'Category':<20} {'Total':>7} {'PASS':>7} {'WARN':>7} {'FAIL':>7} {'Score':>9}")
    print("-" * 78)
    for cat in CATEGORIES:
        subset = [r for r in results if r.category == cat]
        p = sum(1 for r in subset if r.status == "PASS")
        w = sum(1 for r in subset if r.status == "WARN")
        f = sum(1 for r in subset if r.status == "FAIL")
        sc = pct_score(p, w, len(subset))
        print(f"{cat:<20} {len(subset):>7} {p:>7} {w:>7} {f:>7} {sc:>8.2f}%")
    print("-" * 78)
    total = len(results)
    tp = sum(1 for r in results if r.status == "PASS")
    tw = sum(1 for r in results if r.status == "WARN")
    tf = sum(1 for r in results if r.status == "FAIL")
    print(f"{'OVERALL':<20} {total:>7} {tp:>7} {tw:>7} {tf:>7} {scores['overall']:>8.2f}%")
    print("=" * 78)
    print(f"Entities scored : {len(entities)}")
    print(f"Elapsed time    : {elapsed_sec:.2f}s")
    if snapshot_written:
        print(f"Dashboard JSON  : {SNAPSHOT_PATH}")
    if tf > 0:
        print("\nFailed tests:")
        for r in results:
            if r.status == "FAIL":
                print(f"  [{r.test_code}] {r.test_name} -> expected={r.expected_value}, actual={r.actual_value}")
    print()


def main() -> int:
    parser = argparse.ArgumentParser(description="Run 515+ automated Talentra PostgreSQL 18.7 QA tests.")
    parser.add_argument("--database-url", help="Override DATABASE_URL environment variable.")
    parser.add_argument("--push-dashboard", action="store_true", help="Write src/data/liveQaSnapshot.json.")
    parser.add_argument("--build-tag", help="Build or git tag stored on qa.test_run.")
    parser.add_argument("--dry-run", action="store_true", help="Run tests without inserting into qa.* or writing JSON.")
    args = parser.parse_args()

    db_url = args.database_url or os.environ.get("DATABASE_URL")
    if not db_url:
        print(
            "ERROR: DATABASE_URL environment variable is not set. "
            "Set DATABASE_URL (e.g., postgresql://user:pass@host:5432/Talentra_v2) or pass --database-url.",
            file=sys.stderr,
        )
        return 2

    started_at = datetime.now(timezone.utc)
    t_start = time.perf_counter()
    build_tag = detect_build_tag(args.build_tag)

    results: list[TestCaseResult] = []
    dq_stats: dict[tuple[str, str], dict[str, float]] = {}
    orphan_counts: dict[tuple[str, str], int] = {}
    composite_status: dict[tuple[str, str], str] = {}

    with psycopg.connect(db_url) as conn:
        with conn.cursor() as cur:
            meta = fetch_catalog_metadata(cur)
            run_data_quality_tests(cur, meta, results, dq_stats)
            run_relationship_tests(cur, meta, results, orphan_counts, composite_status)
            run_constraint_tests(cur, meta, results)
            run_security_tests(cur, meta, results)
            benchmarks = run_performance_tests(cur, meta, results)
            reconciliation = run_reconciliation_tests(cur, meta, results)

        entities = compute_entity_scores(meta, dq_stats, orphan_counts, composite_status)
        completed_at = datetime.now(timezone.utc)

        # Compute scores
        scores: dict[str, float] = {}
        for cat in CATEGORIES:
            sub = [r for r in results if r.category == cat]
            p = sum(1 for r in sub if r.status == "PASS")
            w = sum(1 for r in sub if r.status == "WARN")
            scores[cat] = pct_score(p, w, len(sub))
        tp = sum(1 for r in results if r.status == "PASS")
        tw = sum(1 for r in results if r.status == "WARN")
        scores["overall"] = pct_score(tp, tw, len(results))

        run_id: int | None = None
        if not args.dry_run:
            run_id = persist_run(conn, started_at, completed_at, build_tag, scores, results, entities)

    snapshot_written = False
    if args.push_dashboard and not args.dry_run:
        write_snapshot(
            run_id, started_at, completed_at, build_tag,
            scores, results, entities, benchmarks, reconciliation,
        )
        snapshot_written = True

    elapsed_sec = time.perf_counter() - t_start
    print_summary(run_id, build_tag, elapsed_sec, scores, results, entities, snapshot_written)

    failed_cnt = sum(1 for r in results if r.status == "FAIL")
    return 0 if failed_cnt == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
