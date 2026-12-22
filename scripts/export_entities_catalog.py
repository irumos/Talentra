#!/usr/bin/env python3
"""Read-only exporter for Talentra PostgreSQL 18.7 catalog metadata.

Connects to local PostgreSQL (`Talentra_v2` on port 5433), inspects all 273
logical base tables (242 public + 31 analytics, excluding child partitions),
and writes `src/data/entitiesCatalog.json`.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

import psycopg

OUT_PATH = (
    Path(__file__).resolve().parent.parent / "src" / "data" / "entitiesCatalog.json"
)

DB_PARAMS = {
    "host": os.environ.get("PGHOST", "localhost"),
    "port": int(os.environ.get("PGPORT", "5433")),
    "dbname": os.environ.get("PGDATABASE", "Talentra_v2"),
    "user": os.environ.get("PGUSER", "postgres"),
    "password": os.environ.get("PGPASSWORD", ""),
}

MODULE_TABLES: dict[str, tuple[str, set[str]]] = {
    "profile": (
        "Profile",
        {
            "candidate_profile",
            "candidate_contact",
            "candidate_address",
            "candidate_education",
            "candidate_work_experience",
            "candidate_skill",
            "candidate_language",
            "candidate_resume",
            "resume_template",
            "resume_version",
            "profile_project",
            "candidate_work_preference",
            "assessment",
            "candidate_assessment",
            "assessment_score",
            "course",
            "course_enrolment",
            "profile_completion_score",
            "profile_view_history",
            "candidate_activity_log",
            "candidate_bookmark",
            "referral_tracking",
        },
    ),
    "jobs-applications": (
        "Jobs & Applications",
        {
            "job_requirement",
            "job_position",
            "job_requirement_skill",
            "job_requirement_qualification",
            "job_requirement_location",
            "job_requirement_language",
            "job_requirement_benefit",
            "job_publish_history",
            "job_status_history",
            "job_questionnaire",
            "job_question",
            "job_question_option",
            "job_application",
            "application_status_history",
            "application_answer",
            "application_answer_option",
            "application_document",
            "application_note",
            "job_shortlist",
            "job_shortlist_candidate",
            "application_interview",
            "interview_feedback",
            "interview_participant",
            "application_offer",
            "offer_revision",
            "offer_status_history",
            "candidate_joining",
            "joining_document",
            "candidate_job_search_history",
            "candidate_job_bookmark",
            "candidate_job_view_history",
            "job_recruiter_assignment",
        },
    ),
    "admin-auth": (
        "Administration & Shared Auth",
        {
            "user_account",
            "user_credential",
            "user_session",
            "user_consent",
            "consent_policy_version",
            "access_role",
            "permission",
            "user_role",
            "role_permission",
            "audit_log",
            "system_error_log",
            "user_block",
            "user_mfa_factor",
            "user_external_identity",
            "session_refresh_token",
        },
    ),
    "org-account": (
        "Organisation & Account",
        {
            "account",
            "organisation",
            "organisation_location",
            "organisation_registration",
            "organisation_verification",
            "organisation_hierarchy",
            "organisation_recruiter",
        },
    ),
    "gig-marketplace": (
        "Gig Marketplace",
        {
            "gig_worker_profile",
            "gig_worker_service",
            "gig_worker_availability",
            "gig_project",
            "gig_request",
            "gig_request_skill",
            "gig_application",
            "gig_assignment",
            "gig_assignment_status_history",
            "gig_handoff",
            "gig_earning_reference",
            "gig_worker_list",
            "gig_worker_list_member",
            "gig_rating",
        },
    ),
    "licences-sessions": (
        "Licences, Seats, Devices & Sessions",
        {
            "licence",
            "licence_seat_allocation",
            "user_device",
            "session_control_policy",
            "login_attempt",
            "access_revocation_event",
        },
    ),
    "sourcing-consultants": (
        "Sourcing & Consultant Requests",
        {
            "sourcing_request",
            "consultant_openness_profile",
            "consultant_request",
            "consultant_request_decision",
            "sourcing_request_skill",
            "sourcing_outreach_batch",
            "sourcing_outreach_recipient",
        },
    ),
    "billing-payments": (
        "Subscriptions, Wallet, Payments & Downloads",
        {
            "subscription_plan",
            "subscription_plan_entitlement",
            "subscription_period",
            "wallet",
            "payment_order",
            "wallet_ledger_entry",
            "refund",
            "invoice",
            "profile_download_event",
        },
    ),
    "notifications-community": (
        "Notifications, Preferences & Community",
        {
            "notification_preference",
            "job_alert_preference",
            "user_language_preference",
            "user_privacy_setting",
            "notification",
            "notification_delivery",
            "community_post",
            "community_post_reaction",
            "support_ticket",
            "faq_entry",
            "referral_event",
        },
    ),
}

SEN_TABLES = {
    "user_credential",
    "user_mfa_factor",
    "user_external_identity",
    "session_refresh_token",
    "user_device",
    "organisation_registration",
    "payment_order",
    "invoice",
    "refund",
    "wallet",
    "wallet_ledger_entry",
    "candidate_contact",
    "candidate_address",
    "joining_document",
    "application_offer",
    "offer_revision",
    "login_attempt",
    "user_session",
    "user_consent",
    "audit_log",
    "system_error_log",
    "access_revocation_event",
}

PER_TABLES = {
    "user_account",
    "candidate_profile",
    "candidate_resume",
    "resume_version",
    "candidate_education",
    "candidate_work_experience",
    "candidate_skill",
    "candidate_language",
    "candidate_work_preference",
    "candidate_assessment",
    "assessment_score",
    "course_enrolment",
    "profile_project",
    "profile_completion_score",
    "profile_view_history",
    "candidate_activity_log",
    "candidate_bookmark",
    "referral_tracking",
    "referral_event",
    "job_application",
    "application_answer",
    "application_answer_option",
    "application_document",
    "application_note",
    "application_interview",
    "interview_feedback",
    "interview_participant",
    "candidate_joining",
    "candidate_job_search_history",
    "candidate_job_bookmark",
    "candidate_job_view_history",
    "gig_worker_profile",
    "gig_worker_availability",
    "gig_application",
    "gig_assignment",
    "gig_earning_reference",
    "gig_rating",
    "consultant_openness_profile",
    "consultant_request",
    "consultant_request_decision",
    "sourcing_outreach_recipient",
    "profile_download_event",
    "notification",
    "notification_delivery",
    "notification_preference",
    "job_alert_preference",
    "user_language_preference",
    "user_privacy_setting",
    "user_block",
    "support_ticket",
    "community_post",
    "community_post_reaction",
    "organisation_recruiter",
    "user_role",
    "licence_seat_allocation",
}

PUB_CORE_TABLES = {
    "job_requirement",
    "job_position",
    "job_requirement_skill",
    "job_requirement_qualification",
    "job_requirement_location",
    "job_requirement_language",
    "job_requirement_benefit",
    "gig_worker_service",
    "organisation",
    "organisation_location",
    "subscription_plan",
    "subscription_plan_entitlement",
    "assessment",
    "course",
    "resume_template",
    "faq_entry",
}

IMMUTABLE_ANALYTICS_FACTS = {
    "fact_payment_transaction",
    "fact_referral_event",
    "fact_refund_transaction",
    "fact_wallet_ledger",
}

FK_ACTION_LABELS = {
    "a": "NO ACTION",
    "r": "RESTRICT",
    "c": "CASCADE",
    "n": "SET NULL",
    "d": "SET DEFAULT",
}


def resolve_module(schema: str, table_name: str) -> tuple[str, str]:
    if schema == "analytics":
        return ("analytics-layer", "Analytics Layer & Reporting Marts")
    for mod_id, (mod_name, tables) in MODULE_TABLES.items():
        if table_name in tables:
            return (mod_id, mod_name)
    return ("master-data", "Master Data")


def resolve_pii_tier(schema: str, module_id: str, table_name: str) -> str:
    if schema == "analytics":
        return "INT"
    if module_id == "master-data":
        return "PUB"
    if table_name in SEN_TABLES:
        return "SEN"
    if table_name in PER_TABLES:
        return "PER"
    if table_name in PUB_CORE_TABLES:
        return "PUB"
    return "INT"


def compact_index_def(indexdef: str) -> str:
    """Shorten verbose CREATE INDEX DDL into a compact expression."""
    m = re.search(r"USING\s+(\w+)\s*\((.+)\)(?:\s+WHERE\s+(.+))?$", indexdef, re.IGNORECASE)
    if not m:
        return indexdef
    method = m.group(1).upper()
    expr = m.group(2).strip()
    where_clause = m.group(3).strip() if m.group(3) else None
    if where_clause:
        return f"{method} ({expr}) WHERE {where_clause}"
    return f"{method} ({expr})"


def main() -> None:
    with psycopg.connect(**DB_PARAMS, autocommit=True) as conn:
        with conn.cursor() as cur:
            # 1. Base tables (242 public + 31 analytics, excluding child partitions)
            cur.execute(
                """
                SELECT
                    c.oid,
                    n.nspname AS schema_name,
                    c.relname AS table_name,
                    c.relkind = 'p' AS is_partitioned,
                    c.relrowsecurity AS rls_enabled
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname IN ('public', 'analytics')
                  AND c.relkind IN ('r', 'p')
                  AND NOT c.relispartition
                ORDER BY n.nspname, c.relname;
                """
            )
            base_tables = cur.fetchall()
            oid_to_key = {row[0]: (row[1], row[2]) for row in base_tables}

            # 2. Exact columns
            cur.execute(
                """
                SELECT
                    a.attrelid,
                    a.attnum,
                    a.attname,
                    format_type(a.atttypid, a.atttypmod) AS data_type,
                    NOT a.attnotnull AS is_nullable
                FROM pg_attribute a
                WHERE a.attrelid = ANY(%s)
                  AND a.attnum > 0
                  AND NOT a.attisdropped
                ORDER BY a.attrelid, a.attnum;
                """,
                (list(oid_to_key.keys()),),
            )
            columns_by_oid: dict[int, list[dict[str, Any]]] = {}
            attnum_name_by_oid: dict[int, dict[int, str]] = {}
            for attrelid, attnum, attname, data_type, is_nullable in cur.fetchall():
                columns_by_oid.setdefault(attrelid, []).append(
                    {
                        "name": attname,
                        "dataType": data_type,
                        "nullable": bool(is_nullable),
                        "tags": [],
                    }
                )
                attnum_name_by_oid.setdefault(attrelid, {})[attnum] = attname

            # 3. Constraints (PK, FK, UQ, CHECK, EXCLUDE)
            cur.execute(
                """
                SELECT
                    con.conrelid,
                    con.conname,
                    con.contype,
                    con.conkey,
                    con.confrelid,
                    con.confkey,
                    con.confupdtype,
                    con.confdeltype,
                    tn.nspname AS target_schema,
                    tc.relname AS target_table
                FROM pg_constraint con
                LEFT JOIN pg_class tc ON tc.oid = con.confrelid
                LEFT JOIN pg_namespace tn ON tn.oid = tc.relnamespace
                WHERE con.conrelid = ANY(%s)
                  AND con.conparentid = 0
                ORDER BY con.conrelid, con.contype, con.conname;
                """,
                (list(oid_to_key.keys()),),
            )
            pk_cols_by_oid: dict[int, list[str]] = {}
            fk_cols_by_oid: dict[int, set[str]] = {}
            uq_cols_by_oid: dict[int, set[str]] = {}
            fks_by_oid: dict[int, list[dict[str, Any]]] = {}
            counts_by_oid: dict[int, dict[str, int]] = {}

            for (
                conrelid,
                conname,
                contype,
                conkey,
                _confrelid,
                _confkey,
                confupdtype,
                confdeltype,
                target_schema,
                target_table,
            ) in cur.fetchall():
                col_map = attnum_name_by_oid.get(conrelid, {})
                cols = [col_map[k] for k in (conkey or []) if k in col_map]
                c_counts = counts_by_oid.setdefault(
                    conrelid, {"pk": 0, "fk": 0, "check": 0, "unique": 0, "exclusion": 0, "total": 0}
                )
                c_counts["total"] += 1

                if contype == "p":
                    c_counts["pk"] += 1
                    pk_cols_by_oid[conrelid] = cols
                elif contype == "f":
                    c_counts["fk"] += 1
                    fk_cols_by_oid.setdefault(conrelid, set()).update(cols)
                    fks_by_oid.setdefault(conrelid, []).append(
                        {
                            "name": conname,
                            "columns": cols,
                            "targetTable": target_table or "",
                            "targetSchema": target_schema or "",
                            "onUpdate": FK_ACTION_LABELS.get(confupdtype, str(confupdtype)),
                            "onDelete": FK_ACTION_LABELS.get(confdeltype, str(confdeltype)),
                        }
                    )
                elif contype == "c":
                    c_counts["check"] += 1
                elif contype == "u":
                    c_counts["unique"] += 1
                    uq_cols_by_oid.setdefault(conrelid, set()).update(cols)
                elif contype == "x":
                    c_counts["exclusion"] += 1

            # 4. Indexes
            cur.execute(
                """
                SELECT
                    i.indrelid,
                    ic.relname AS index_name,
                    am.amname AS method,
                    i.indisunique AS is_unique,
                    i.indpred IS NOT NULL AS is_partial,
                    pg_get_indexdef(i.indexrelid) AS indexdef
                FROM pg_index i
                JOIN pg_class ic ON ic.oid = i.indexrelid
                JOIN pg_am am ON am.oid = ic.relam
                WHERE i.indrelid = ANY(%s)
                  AND i.indisvalid
                ORDER BY i.indrelid, i.indisprimary DESC, i.indisunique DESC, ic.relname;
                """,
                (list(oid_to_key.keys()),),
            )
            indexes_by_oid: dict[int, list[dict[str, Any]]] = {}
            for indrelid, index_name, method, is_unique, is_partial, indexdef in cur.fetchall():
                indexes_by_oid.setdefault(indrelid, []).append(
                    {
                        "name": index_name,
                        "method": method.upper(),
                        "isUnique": bool(is_unique),
                        "isPartial": bool(is_partial),
                        "definition": compact_index_def(indexdef),
                    }
                )

            # 5. Triggers
            cur.execute(
                """
                SELECT
                    t.tgrelid,
                    t.tgname,
                    p.proname
                FROM pg_trigger t
                JOIN pg_proc p ON p.oid = t.tgfoid
                WHERE t.tgrelid = ANY(%s)
                  AND NOT t.tgisinternal
                ORDER BY t.tgrelid, t.tgname;
                """,
                (list(oid_to_key.keys()),),
            )
            triggers_by_oid: dict[int, list[tuple[str, str]]] = {}
            for tgrelid, tgname, proname in cur.fetchall():
                triggers_by_oid.setdefault(tgrelid, []).append((tgname, proname))

            # 6. RLS policy counts
            cur.execute(
                """
                SELECT
                    pol.polrelid,
                    count(*)
                FROM pg_policy pol
                WHERE pol.polrelid = ANY(%s)
                GROUP BY pol.polrelid;
                """,
                (list(oid_to_key.keys()),),
            )
            rls_counts_by_oid = dict(cur.fetchall())

            # 7. Exact partition counts for partitioned parents
            cur.execute(
                """
                SELECT
                    inh.inhparent,
                    count(*)
                FROM pg_inherits inh
                WHERE inh.inhparent = ANY(%s)
                GROUP BY inh.inhparent;
                """,
                (list(oid_to_key.keys()),),
            )
            partition_counts_by_oid = dict(cur.fetchall())

            # 8. Exact row counts & assemble records
            records: list[dict[str, Any]] = []
            for oid, schema_name, table_name, is_partitioned, rls_enabled in base_tables:
                cur.execute(f'SELECT count(*) FROM "{schema_name}"."{table_name}";')
                row_count = int(cur.fetchone()[0])

                module_id, module_name = resolve_module(schema_name, table_name)
                triggers = triggers_by_oid.get(oid, [])
                has_prevent_update_delete = any(
                    "prevent_update" in proname.lower() for _, proname in triggers
                )

                if schema_name == "analytics":
                    lifecycle = "OLAP"
                elif module_id == "master-data":
                    lifecycle = "Lookup"
                elif has_prevent_update_delete:
                    lifecycle = "AUD-A"
                else:
                    lifecycle = "AUD+SOFT"

                pii_tier = resolve_pii_tier(schema_name, module_id, table_name)

                cols = columns_by_oid.get(oid, [])
                pk_cols = pk_cols_by_oid.get(oid, [])
                pk_set = set(pk_cols)
                fk_set = fk_cols_by_oid.get(oid, set())
                uq_set = uq_cols_by_oid.get(oid, set())

                annotated_cols: list[dict[str, Any]] = []
                for col in cols:
                    tags: list[str] = []
                    if col["name"] in pk_set:
                        tags.append("PK")
                    if col["name"] in fk_set:
                        tags.append("FK")
                    if col["name"] in uq_set:
                        tags.append("UQ")
                    annotated_cols.append({**col, "tags": tags})

                # Primary key display string
                if pk_cols:
                    col_types = {c["name"]: c["dataType"] for c in cols}
                    primary_key = ", ".join(f"{c} ({col_types.get(c, 'unknown')})" for c in pk_cols)
                else:
                    primary_key = "None"

                # Top 10 key columns: PK first, then FK/UQ, then business cols, then audit cols
                def col_priority(c: dict[str, Any]) -> tuple[int, str]:
                    tags = c["tags"]
                    name = c["name"]
                    if "PK" in tags:
                        return (0, name)
                    if "UQ" in tags and "FK" in tags:
                        return (1, name)
                    if "FK" in tags:
                        return (2, name)
                    if "UQ" in tags:
                        return (3, name)
                    if name in ("created_at", "updated_at", "deleted_at", "is_active", "occurred_at"):
                        return (5, name)
                    return (4, name)

                key_columns = sorted(annotated_cols, key=col_priority)[:10]

                c_counts = counts_by_oid.get(
                    oid, {"pk": 0, "fk": 0, "check": 0, "unique": 0, "exclusion": 0, "total": 0}
                )
                rls_policy_count = int(rls_counts_by_oid.get(oid, 0))

                key_constraints: list[str] = []
                if c_counts["fk"] > 0:
                    key_constraints.append(f"{c_counts['fk']} FK (RESTRICT)")
                if c_counts["check"] > 0:
                    key_constraints.append(f"{c_counts['check']} CHECK")
                if c_counts["unique"] > 0:
                    key_constraints.append(f"{c_counts['unique']} UQ")
                if c_counts["exclusion"] > 0:
                    key_constraints.append(f"{c_counts['exclusion']} btree_gist EXCLUDE")
                if rls_enabled:
                    key_constraints.append(f"RLS ({rls_policy_count} policies)")
                if is_partitioned:
                    p_count = int(partition_counts_by_oid.get(oid, 0))
                    key_constraints.append(f"PARTITIONED ({p_count})")

                # Audit rules derived from triggers, RLS, partitioning, and columns
                col_names = {c["name"] for c in cols}
                audit_rules: list[str] = []
                if schema_name == "analytics" and table_name in IMMUTABLE_ANALYTICS_FACTS:
                    audit_rules.append("Append-Only Immutable Fact (fn_prevent_update_delete)")
                elif has_prevent_update_delete:
                    audit_rules.append("Append-Only Ledger (fn_prevent_update_delete)")
                elif lifecycle == "Lookup":
                    audit_rules.append("Controlled Reference Lookup (UNIQUE code, is_active)")
                elif lifecycle == "OLAP":
                    audit_rules.append("Analytics Mart / Warehouse Table (ETL batch governed)")
                else:
                    if "deleted_at" in col_names or "is_deleted" in col_names:
                        audit_rules.append("Soft-Delete Enabled (deleted_at / is_deleted)")
                    else:
                        audit_rules.append("Audited OLTP Record (ON DELETE RESTRICT)")

                for tgname, proname in triggers:
                    if "prevent_update" in proname.lower():
                        audit_rules.append(f"Trigger: {tgname} ({proname})")
                    elif "updated_at" in proname.lower() or "touch" in proname.lower():
                        audit_rules.append(f"Auto Timestamp Trigger: {tgname} ({proname})")
                    else:
                        audit_rules.append(f"Trigger: {tgname} ({proname})")

                if "created_at" in col_names:
                    audit_rules.append("UTC Audit Column: created_at (TIMESTAMPTZ)")
                if "updated_at" in col_names:
                    audit_rules.append("UTC Audit Column: updated_at (TIMESTAMPTZ)")
                if rls_enabled:
                    audit_rules.append(
                        f"Row-Level Security Enabled ({rls_policy_count} active policies)"
                    )
                if is_partitioned:
                    p_count = int(partition_counts_by_oid.get(oid, 0))
                    audit_rules.append(
                        f"Monthly RANGE Partitioned Parent ({p_count} child partitions)"
                    )

                records.append(
                    {
                        "tableName": table_name,
                        "schema": schema_name,
                        "moduleId": module_id,
                        "moduleName": module_name,
                        "rowCount": row_count,
                        "lifecycle": lifecycle,
                        "piiTier": pii_tier,
                        "primaryKey": primary_key,
                        "columnCount": len(cols),
                        "keyColumns": key_columns,
                        "foreignKeys": fks_by_oid.get(oid, []),
                        "indexes": indexes_by_oid.get(oid, []),
                        "constraintCounts": {
                            "fk": c_counts["fk"],
                            "check": c_counts["check"],
                            "unique": c_counts["unique"],
                            "exclusion": c_counts["exclusion"],
                            "total": c_counts["total"],
                        },
                        "keyConstraints": key_constraints,
                        "rlsEnabled": bool(rls_enabled),
                        "rlsPolicyCount": rls_policy_count,
                        "isPartitioned": bool(is_partitioned),
                        "auditRules": audit_rules,
                    }
                )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(records, separators=(",", ":")), encoding="utf-8")

    # Summary checks
    total_tables = len(records)
    total_rows = sum(r["rowCount"] for r in records)
    empty_tables = sum(1 for r in records if r["rowCount"] == 0)
    by_schema = {}
    by_lifecycle = {}
    by_module = {}
    for r in records:
        by_schema[r["schema"]] = by_schema.get(r["schema"], 0) + 1
        by_lifecycle[r["lifecycle"]] = by_lifecycle.get(r["lifecycle"], 0) + 1
        by_module[r["moduleId"]] = by_module.get(r["moduleId"], 0) + 1

    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"EXPORTED: {OUT_PATH}")
    print(f"SIZE: {size_kb:.1f} KB")
    print(f"TABLES: {total_tables} | ROWS: {total_rows:,} | EMPTY: {empty_tables}")
    print(f"BY_SCHEMA: {by_schema}")
    print(f"BY_LIFECYCLE: {by_lifecycle}")
    print(f"BY_MODULE: {dict(sorted(by_module.items()))}")


if __name__ == "__main__":
    main()
