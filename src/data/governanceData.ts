import { ENTITIES_CATALOG, type PiiTier } from './entitiesCatalog';
import { TOP_JOB_HIGHLIGHT, STORAGE_SUMMARY } from './scaleData';
import { BENCHMARK_CARDS, OVERALL_SCORE, RADAR_AXES } from './scorecardQaData';
import {
  CONSTRAINT_METRICS,
  INDEX_METRICS,
  INVENTORY_METRICS,
  SCALE_METRICS,
  SECURITY_QA_METRICS,
} from './talentraMetrics';

export interface RoleProfile {
  name: string;
  archetype: string;
  flags: string;
  rlsScope: string;
  granted: readonly string[];
  denied: readonly string[];
  description: string;
}

export interface LiveViewDetail {
  name: string;
  schema: 'public';
  badge: 'ADMIN' | 'PII MASKED' | 'TELEMETRY';
  purpose: string;
  protectionNote: string;
}

export interface PiiTierLegendItem {
  tier: PiiTier;
  label: string;
  tableCount: number;
  maskingRule: string;
  cryptoRule: string;
  examples: readonly string[];
}

export interface PitchBeat {
  window: string;
  phase: string;
  heading: string;
  script: string;
}

export const ROLE_PROFILES: readonly RoleProfile[] = [
  {
    name: 'talentra_admin',
    archetype: 'Platform Operations Role',
    flags: 'NOSUPERUSER · NOLOGIN · NOBYPASSRLS',
    rlsScope: 'Administrative access via audited SECURITY DEFINER workflows',
    granted: ['Schema Admin', 'Role Assignment', 'Audit Read', 'Consent Publishing'],
    denied: ['SUPERUSER', 'BYPASSRLS', 'Append-Only UPDATE/DELETE'],
    description:
      'Governs platform configuration, RBAC policy administration, and published consent versioning without superuser escalation.',
  },
  {
    name: 'talentra_app',
    archetype: 'Application Runtime Role',
    flags: 'NOSUPERUSER · NOLOGIN · NOBYPASSRLS',
    rlsScope: 'Strict tenant/owner RLS across 281 tables / 762 policies',
    granted: ['OLTP SELECT/INSERT', 'Soft-Delete UPDATE', '23 SEC DEFINER RPCs'],
    denied: ['analytics Schema (0 privs)', 'wallet Direct UPDATE', 'AUD-A TRUNCATE'],
    description:
      'Primary backend service role. Enforces block-aware privacy (fn_is_blocked_by_user) and tenant isolation on every OLTP query.',
  },
  {
    name: 'talentra_analytics',
    archetype: 'Warehouse Analyst Role',
    flags: 'NOSUPERUSER · NOLOGIN · NOBYPASSRLS',
    rlsScope: 'Scoped analytics read access (zero raw PII or auth secrets)',
    granted: ['analytics SELECT', 'Masked View SELECT', 'pg_stat_statements'],
    denied: ['user_credential', 'user_mfa_factor', 'session_refresh_token'],
    description:
      'Serves internal analytical queries across star-schema dims, facts, and reporting marts with zero access to credentials or tokens.',
  },
  {
    name: 'talentra_auditor',
    archetype: 'Compliance & Audit Role',
    flags: 'NOSUPERUSER · NOLOGIN · NOBYPASSRLS',
    rlsScope: 'Read-only access to audit_log, error logs & immutable ledgers',
    granted: ['audit_log SELECT', 'AUD-A Ledger Read', 'Verification History'],
    denied: ['INSERT / UPDATE / DELETE', 'TRUNCATE', 'Credential Hash Read'],
    description:
      'Enables independent forensic reviews and financial reconciliation across 28 append-only tables with strictly read-only grants.',
  },
  {
    name: 'talentra_etl',
    archetype: 'Pipeline Ingestion Role',
    flags: 'NOSUPERUSER · NOLOGIN · NOBYPASSRLS',
    rlsScope: 'Batch OLAP upsert & etl_batch_run control table writes',
    granted: ['analytics Upsert', 'etl_batch_run Write', 'Source Snapshot Read'],
    denied: ['4 Immutable Fact UPDATE/DEL', 'OLTP Mutation', 'BYPASSRLS'],
    description:
      'Executes anti-fanout CTE warehouse loads into dim_*, fact_*, and agg_* while blocked from modifying immutable financial/referral facts.',
  },
  {
    name: 'talentra_bi_reader',
    archetype: 'Tenant BI Reporting Role',
    flags: 'NOSUPERUSER · NOLOGIN · NOBYPASSRLS',
    rlsScope: 'Tenant-isolated analytics RLS (31 analytics tables, part of 281 / 762)',
    granted: ['Tenant Mart SELECT', 'SCD2 Dimension Read'],
    denied: ['Global NULL-Account Rows', 'OLTP Auth Tables', 'Any Write Ops'],
    description:
      'Powers external/tenant BI dashboards. RLS strictly hides global NULL-account rows and cross-tenant facts.',
  },
];

export const LIVE_VIEWS_DETAIL: readonly LiveViewDetail[] = [
  {
    name: 'v_account_administrator',
    schema: 'public',
    badge: 'ADMIN',
    purpose: 'Derives active ACCOUNT_ADMIN assignments from Administration user_role.',
    protectionNote: 'Eliminates duplicated account_administrator tables while enforcing RBAC validity windows.',
  },
  {
    name: 'v_candidate_contact_masked',
    schema: 'public',
    badge: 'PII MASKED',
    purpose: 'Masks candidate email addresses and E.164 phone numbers for non-privileged queries.',
    protectionNote: 'Protects PER/SEN contact data during general reporting and UI previews.',
  },
  {
    name: 'v_organisation_registration_masked',
    schema: 'public',
    badge: 'PII MASKED',
    purpose: 'Redacts encrypted tax/legal registration ciphertext and 32-byte HMAC hashes.',
    protectionNote: 'Prevents inadvertent exposure of legal identifiers outside verification workflows.',
  },
  {
    name: 'pg_stat_statements',
    schema: 'public',
    badge: 'TELEMETRY',
    purpose: 'PostgreSQL 18.7 query latency, execution count, and buffer usage telemetry.',
    protectionNote: 'Supports Phase 5 p50/p95/p99 benchmarking and regression tracking.',
  },
  {
    name: 'pg_stat_statements_info',
    schema: 'public',
    badge: 'TELEMETRY',
    purpose: 'Reports pg_stat_statements reset timestamps and deallocation counters.',
    protectionNote: 'Validates telemetry window completeness during benchmark runs.',
  },
];

const PII_COUNT_MAP: Record<PiiTier, number> = ENTITIES_CATALOG.reduce(
  (acc, entity) => {
    acc[entity.piiTier] += 1;
    return acc;
  },
  { PUB: 0, INT: 0, PER: 0, SEN: 0 },
);

export const PII_CLASSIFICATION_TIERS: readonly PiiTierLegendItem[] = [
  {
    tier: 'PUB',
    label: 'Public Reference & Catalog',
    tableCount: PII_COUNT_MAP.PUB,
    maskingRule: 'No masking required; safe for public read & caching.',
    cryptoRule: 'No cryptographic hashing needed; validated via CHECK & UNIQUE(code).',
    examples: ['country', 'state', 'city', 'skill', 'job_requirement'],
  },
  {
    tier: 'INT',
    label: 'Internal Operational & OLAP',
    tableCount: PII_COUNT_MAP.INT,
    maskingRule: 'Tenant-scoped RLS on BI marts; zero raw PII replicated into analytics.',
    cryptoRule: 'Surrogate BIGINT identity keys; zero PII embedded in PKs.',
    examples: ['analytics.dim_*', 'analytics.fact_*', 'licence', 'sourcing_request'],
  },
  {
    tier: 'PER',
    label: 'Personal Data (GDPR/DPDP)',
    tableCount: PII_COUNT_MAP.PER,
    maskingRule: 'Anonymized emails & E.164 placeholder phones; exposed via masked views.',
    cryptoRule: 'Block-aware RLS via fn_is_blocked_by_user(); owner-only writes.',
    examples: ['user_account', 'candidate_profile', 'job_application', 'gig_worker_profile'],
  },
  {
    tier: 'SEN',
    label: 'Sensitive Secrets, PII & Finance',
    tableCount: PII_COUNT_MAP.SEN,
    maskingRule: 'Strict redaction via v_candidate_contact_masked & v_organisation_registration_masked.',
    cryptoRule: '32-byte keyed HMAC-SHA-256 (BYTEA) on device_fingerprint_hash, identifier_hash & identifier_hmac; Argon2id credentials.',
    examples: ['user_credential', 'user_device', 'organisation_registration', 'payment_order', 'audit_log'],
  },
];

export const PITCH_BEATS: readonly PitchBeat[] = [
  {
    window: '00–12s',
    phase: 'PHASE 1–4',
    heading: 'Enterprise Architecture & Inventory',
    script:
      'Talentra is a production-grade PostgreSQL 18.7 database combining a 3NF OLTP core with a Kimball Star OLAP warehouse — 281 live base tables across 11 modules, 5 views, 4 custom domains, and zero duplicated canonical entities.',
  },
  {
    window: '12–24s',
    phase: 'INTEGRITY',
    heading: 'Zero-Cascade Integrity & Concurrency',
    script:
      'Every single one of our 853 foreign keys enforces ON UPDATE and ON DELETE RESTRICT with zero cascades. We pair 37 cross-module composite keys with 15 btree_gist temporal exclusions and deterministic FOR UPDATE and SKIP LOCKED protocols to eliminate deadlocks and double-booking.',
  },
  {
    window: '24–36s',
    phase: 'SECURITY',
    heading: 'Defense-in-Depth Security & Privacy',
    script:
      'Security is enforced inside the engine: 281/281 RLS-protected tables with 762 active policies, 6 least-privilege non-superuser roles, 28 dual-protected append-only ledgers, masked PII views, and 32-byte keyed HMAC-SHA-256 hashing on sensitive identifiers.',
  },
  {
    window: '36–48s',
    phase: 'PHASE 5',
    heading: 'Real-World Scale & Live Benchmarks',
    script:
      'In Talentra_v2 we populated all 273 logical tables with 22.05 million rows — 1 million candidates, 127K real jobs, 5 million Zipf-distributed applications, 9.95 million status transitions, and 2.6M aggregated funnel rows — passing 130/130 QA tests with 0 invalid indexes and 0/50 invoice mismatches.',
  },
  {
    window: '48–60s',
    phase: 'READINESS',
    heading: 'Maturity Score & 100× Readiness',
    script:
      'Scoring 98.7 out of 100 at Enterprise L5 maturity, Talentra_v2 scales cleanly from our 4,871 MB baseline to 10× and 100× hyperscale on Neon with partitioned hot ledgers, read replicas, and PgBouncer pooling already mapped.',
  },
];

export const FULL_EXECUTIVE_PITCH = PITCH_BEATS.map(
  (beat) => `[${beat.window} · ${beat.heading}] ${beat.script}`,
).join('\n\n');

export function buildMetricsSnapshot() {
  return {
    project: 'Talentra_v2 — PostgreSQL 18.7 Enterprise Database Architecture',
    generatedAt: new Date().toISOString(),
    overallScore: OVERALL_SCORE,
    maturityLevel: 'Enterprise L5 — Production-Ready',
    radarAxes: RADAR_AXES,
    inventory: {
      engine: INVENTORY_METRICS.engine,
      platform: INVENTORY_METRICS.platform,
      totalBaseTables: INVENTORY_METRICS.totalBaseTables,
      logicalBaseTables: INVENTORY_METRICS.logicalBaseTables,
      coreOltpTables: INVENTORY_METRICS.coreOltpTables,
      masterDataLookups: INVENTORY_METRICS.masterDataLookups,
      analyticsOlapTables: INVENTORY_METRICS.analyticsOlapTables,
      monthlyPartitions: INVENTORY_METRICS.monthlyPartitions,
      views: INVENTORY_METRICS.views.map((v) => v.name),
      extensions: INVENTORY_METRICS.extensions,
      customDomains: INVENTORY_METRICS.customDomains,
    },
    scale: {
      ...SCALE_METRICS,
      storageSummary: STORAGE_SUMMARY,
      topJobHighlight: TOP_JOB_HIGHLIGHT,
    },
    constraints: CONSTRAINT_METRICS,
    indexes: INDEX_METRICS,
    securityQa: SECURITY_QA_METRICS,
    roles: ROLE_PROFILES.map((r) => ({
      name: r.name,
      flags: r.flags,
      rlsScope: r.rlsScope,
    })),
    benchmarks: BENCHMARK_CARDS.map((b) => ({
      code: b.code,
      title: b.title,
      indexUsed: b.indexUsed,
      planMs: b.planMs,
      execMs: b.execMs,
      clientMs: b.clientMs,
      warmHitMs: b.warmHitMs ?? null,
    })),
    piiTierCounts: PII_COUNT_MAP,
  };
}
