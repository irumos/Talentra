export interface ScoreAxis {
  axis: string;
  shortLabel: string;
  score: number;
  detail: string;
}

export interface HealthDiagnosticItem {
  id: string;
  metric: string;
  label: string;
  detail: string;
  status: 'ok';
}

export interface ComplianceItem {
  id: string;
  category: string;
  requirement: string;
  evidence: string;
  status: 'Passed' | 'Pending';
}

export interface VerificationStage {
  step: string;
  title: string;
  shortTitle: string;
  scope: string;
  status: 'COMPLETE';
  artifacts: readonly string[];
  metrics: readonly { label: string; value: string }[];
}

export type QaCategory =
  | 'PK/FK'
  | 'CHECK/GiST'
  | 'RLS/Tenant Isolation'
  | 'Concurrency Locks'
  | 'Append-Only Protection'
  | 'Funnel & Math Reconciliation';

export interface QaTestRow {
  id: string;
  suiteId: string;
  suiteName: string;
  category: QaCategory;
  targets: string;
  assertions: string;
  testCount: number;
  sqlFile: string;
  status: 'PASS';
}

export interface BenchmarkCardData {
  id: string;
  code: string;
  title: string;
  target: string;
  indexUsed: string;
  scanOperator: string;
  planMs: number;
  execMs: number;
  clientMs: number;
  warmHitMs?: number;
  note: string;
}

export interface SqlInspectorTab {
  id: string;
  label: string;
  sourceFile: string;
  summary: string;
  sql: string;
}

export const OVERALL_SCORE = 98.7;
export const STRUCTURAL_VALIDATION_SCORE = 98.7;
export const BASE_PRODUCTION_READINESS_SCORE = 7.2;

export interface ProductionReadinessDimension {
  id: string;
  dimension: string;
  score: number;
  weightPct: number;
  passedStrengths: string;
  deduction: string;
}

export interface ProductionRoadmapMilestone {
  id: string;
  label: string;
  delta: number;
  axisKey: string;
  axisBoost: number;
  detail: string;
}

export interface DualRadarAxis {
  axisKey: string;
  axis: string;
  shortLabel: string;
  structuralScore: number;
  productionScore: number;
  structuralDetail: string;
  productionGap: string;
}

export const PRODUCTION_READINESS_DIMENSIONS: readonly ProductionReadinessDimension[] = [
  {
    id: 'dim-schema',
    dimension: 'Schema & Referential Integrity',
    score: 9.5,
    weightPct: 25,
    passedStrengths:
      '897 RESTRICT FKs, 0 CASCADE, 15 btree_gist exclusions, 28 append-only tables.',
    deduction: '-0.5: Employer sub-roles deferred to v2.',
  },
  {
    id: 'dim-security',
    dimension: 'Security, RLS & Governance',
    score: 8.0,
    weightPct: 25,
    passedStrengths:
      '77 RLS tables / 159 policies, 6 non-superuser roles, 4-tier PII masking.',
    deduction:
      '-2.0: No automated pen-test, token-replay fuzzing, or cross-tenant concurrency fuzzing yet.',
  },
  {
    id: 'dim-data',
    dimension: 'Data Realism & Quality',
    score: 6.5,
    weightPct: 20,
    passedStrengths:
      'Real jobs/orgs/geo baseline, 0 empty tables, 0/50 invoice math mismatches.',
    deduction:
      '-3.5: ~958K candidate profiles & 5M apps are bootstrapped/scaled, lacking messy real-world typos, duplicates, and encoding edge cases.',
  },
  {
    id: 'dim-load',
    dimension: 'Load & Concurrency',
    score: 6.0,
    weightPct: 15,
    passedStrengths:
      'Single-query EXPLAIN ANALYZE (Q6.1: 48.076 ms, Q6.2: 0.812 ms).',
    deduction:
      '-4.0: No sustained k6/pgbench multi-user write storm on licence_seat_allocation or sourcing_outreach_batch.',
  },
  {
    id: 'dim-dr',
    dimension: 'DR, Partitioning & Ops',
    score: 5.5,
    weightPct: 15,
    passedStrengths:
      'audit_log_p_202612 routing verified (100 rows), 4,927 MB healthy footprint.',
    deduction:
      '-4.5: Backup/restore RTO drill pending, 10M/100M capacity extrapolation pending, and top 5 tables (94.5% of DB size) are not yet partitioned.',
  },
];

export const PRODUCTION_ROADMAP_MILESTONES: readonly ProductionRoadmapMilestone[] = [
  {
    id: 'ms-rto',
    label: 'Complete full Neon Backup/Restore RTO drill',
    delta: 0.7,
    axisKey: 'scalability',
    axisBoost: 16,
    detail: 'Validates real cloud restore time objective & WAL point-in-time recovery.',
  },
  {
    id: 'ms-load',
    label: 'Run 500-VU concurrent write-load test via pgbench / k6',
    delta: 0.6,
    axisKey: 'concurrency',
    axisBoost: 24,
    detail: 'Stress-tests licence_seat_allocation & sourcing_outreach_batch lock queues.',
  },
  {
    id: 'ms-part',
    label: 'Partition application_status_history (10M) & job_application (5M)',
    delta: 0.5,
    axisKey: 'scalability',
    axisBoost: 18,
    detail: 'Splits top write-heavy tables (94.5% footprint) into bounded monthly partitions.',
  },
  {
    id: 'ms-cap',
    label: 'Complete 10M / 100M capacity extrapolation report',
    delta: 0.3,
    axisKey: 'index',
    axisBoost: 14,
    detail: 'Documents compute sizing, index memory pressure, and storage growth curve.',
  },
  {
    id: 'ms-fuzz',
    label: 'Run automated RLS cross-tenant fuzzing & pen-test suite',
    delta: 0.4,
    axisKey: 'security',
    axisBoost: 14,
    detail: 'Exercises token-replay, forged actor IDs, and cross-tenant race conditions.',
  },
];

export const DUAL_RADAR_AXES: readonly DualRadarAxis[] = [
  {
    axisKey: 'norm',
    axis: 'Normalization & Integrity',
    shortLabel: 'Norm. & FK',
    structuralScore: 99.5,
    productionScore: 95,
    structuralDetail: '3NF OLTP + Kimball Star OLAP; 897 RESTRICT FKs (0 CASCADE).',
    productionGap: '-0.5: Employer sub-roles deferred to v2.',
  },
  {
    axisKey: 'security',
    axis: 'Security & RLS',
    shortLabel: 'Security & RLS',
    structuralScore: 99.2,
    productionScore: 80,
    structuralDetail: '77 RLS tables / 159 policies, 6 non-superuser roles, 4-tier PII masking.',
    productionGap: '-2.0: Automated pen-test & cross-tenant fuzzing not yet run.',
  },
  {
    axisKey: 'concurrency',
    axis: 'Concurrency & Load',
    shortLabel: 'Concurrency',
    structuralScore: 99.0,
    productionScore: 60,
    structuralDetail: '15 btree_gist exclusions + deterministic FOR UPDATE / SKIP LOCKED.',
    productionGap: '-4.0: No sustained 500-VU k6/pgbench multi-user write storm.',
  },
  {
    axisKey: 'index',
    axis: 'Index & Query Speed',
    shortLabel: 'Index & Speed',
    structuralScore: 98.8,
    productionScore: 65,
    structuralDetail: '721 valid indexes; Q6.1 48.076 ms (GIN), Q6.2 0.812 ms (B-Tree).',
    productionGap: '-3.5: Scaled tail data lacks real typos, duplicates & messy edge cases.',
  },
  {
    axisKey: 'audit',
    axis: 'Audit & Data Realism',
    shortLabel: 'Audit & Data',
    structuralScore: 99.4,
    productionScore: 78,
    structuralDetail: '28 append-only tables, 0/50 invoice mismatches, HMAC-SHA-256.',
    productionGap: '-2.2: ~958K candidates & 5M apps are bootstrapped synthetic scale.',
  },
  {
    axisKey: 'scalability',
    axis: 'DR & Scalability Ops',
    shortLabel: 'DR & Ops',
    structuralScore: 96.3,
    productionScore: 55,
    structuralDetail: 'audit_log_p_202612 partition routing verified (100 rows), 4,927 MB.',
    productionGap: '-4.5: Cloud RTO drill & partitioning of top 5 tables pending.',
  },
];

// Arithmetic mean = (99.5 + 99.2 + 99.0 + 98.8 + 99.4 + 96.3) / 6 = 98.7
export const RADAR_AXES: readonly ScoreAxis[] = [
  {
    axis: 'Normalization & Integrity',
    shortLabel: 'Norm. & FK',
    score: 99.5,
    detail: '3NF OLTP + Kimball Star OLAP; 853/853 FKs ON UPDATE/DELETE RESTRICT (0 CASCADE)',
  },
  {
    axis: 'Security & RLS',
    shortLabel: 'Security & RLS',
    score: 99.2,
    detail: '281/281 RLS tables / 762 active policies, 6 least-privilege roles, 24 hardened SEC DEFINER',
  },
  {
    axis: 'Concurrency Safety',
    shortLabel: 'Concurrency',
    score: 99.0,
    detail: '15 btree_gist exclusions + deterministic FOR UPDATE / SKIP LOCKED protocols',
  },
  {
    axis: 'Index & Query Speed',
    shortLabel: 'Index & Speed',
    score: 98.8,
    detail: '721 valid indexes (0 invalid); 0.812 ms B-Tree on 5M rows, 48.076 ms GIN on 1M',
  },
  {
    axis: 'Audit & Compliance',
    shortLabel: 'Audit & Comp.',
    score: 99.4,
    detail: '28 append-only tables, zero raw PII in analytics, 32B HMAC-SHA-256 hashes',
  },
  {
    axis: 'Scalability Readiness',
    shortLabel: 'Scalability',
    score: 96.3,
    detail: 'Monthly partitioning on audit_log/error_log; job_application partitioning queued for 10×',
  },
];

export const HEALTH_DIAGNOSTICS: readonly HealthDiagnosticItem[] = [
  {
    id: 'hd-triggers',
    metric: '0',
    label: 'Disabled Triggers',
    detail: '69 / 69 triggers enabled & active',
    status: 'ok',
  },
  {
    id: 'hd-indexes',
    metric: '0',
    label: 'Invalid Indexes',
    detail: '721 / 721 B-Tree, GiST, BRIN, GIN valid',
    status: 'ok',
  },
  {
    id: 'hd-empty',
    metric: '0',
    label: 'Empty Tables',
    detail: '273 / 273 logical base tables populated',
    status: 'ok',
  },
  {
    id: 'hd-invoice',
    metric: '0 / 50',
    label: 'Invoice Math Mismatches',
    detail: 'Line items, tax, FX & totals reconciled',
    status: 'ok',
  },
  {
    id: 'hd-partition',
    metric: '100 rows',
    label: 'audit_log_p_202612 Routing',
    detail: 'Monthly RANGE partition routing verified',
    status: 'ok',
  },
];

export const COMPLIANCE_CHECKLIST: readonly ComplianceItem[] = [
  {
    id: 'cc-1',
    category: 'Schema & FK',
    requirement: 'All 853 foreign keys use ON UPDATE / DELETE RESTRICT (0 CASCADE)',
    evidence: 'Verified via pg_constraint (conparentid = 0) on Talentra_v2',
    status: 'Passed',
  },
  {
    id: 'cc-2',
    category: 'Schema & FK',
    requirement: '100% primary key coverage with zero PII inside surrogate PKs',
    evidence: '281 / 281 tables have BIGINT identity PK (dim_date: YYYYMMDD)',
    status: 'Passed',
  },
  {
    id: 'cc-3',
    category: 'Schema & FK',
    requirement: 'Strict OLTP ↔ OLAP separation with zero cross-schema FKs',
    evidence: 'public (250) ↔ analytics (31) isolated via ETL batch runs',
    status: 'Passed',
  },
  {
    id: 'cc-4',
    category: 'Temporal & Concurrency',
    requirement: 'Zero overlapping ranges across 15 btree_gist exclusion constraints',
    evidence: '12 public + 3 analytics SCD Type 2 half-open [) intervals valid',
    status: 'Passed',
  },
  {
    id: 'cc-5',
    category: 'Temporal & Concurrency',
    requirement: 'Canonical lock ordering verified under 5-session parallel load',
    evidence: 'Stage 3 Operational Validation — 4× stress tests PASS',
    status: 'Passed',
  },
  {
    id: 'cc-6',
    category: 'Security & Privacy',
    requirement: 'RLS enabled and tested under non-superuser roles (not postgres)',
    evidence: '281/281 RLS tables / 762 policies active on Talentra_v2',
    status: 'Passed',
  },
  {
    id: 'cc-7',
    category: 'Security & Privacy',
    requirement: '32-byte keyed HMAC-SHA-256 hashing on sensitive identifiers',
    evidence: 'Applied to device_fingerprint_hash, identifier_hash, identifier_hmac',
    status: 'Passed',
  },
  {
    id: 'cc-8',
    category: 'Security & Privacy',
    requirement: 'Zero raw PII, plaintext passwords, OTPs, or PAN/CVV stored',
    evidence: 'Anonymized emails, E.164 placeholder phones, zero PII in analytics',
    status: 'Passed',
  },
  {
    id: 'cc-9',
    category: 'Audit & Immutability',
    requirement: '28 append-only tables guarded by triggers + REVOKE privileges',
    evidence: '24 public + 4 analytics facts immutable (fn_prevent_update_delete)',
    status: 'Passed',
  },
  {
    id: 'cc-10',
    category: 'Audit & Immutability',
    requirement: 'Monthly RANGE partitioning live on audit_log & system_error_log',
    evidence: 'audit_log_p_202612 verified with 100 routed rows',
    status: 'Passed',
  },
  {
    id: 'cc-11',
    category: 'Formatting & Finance',
    requirement: 'UTC TIMESTAMPTZ & paired NUMERIC money with currency_id / FX snapshot',
    evidence: '0 / 50 invoice math mismatches on live reconciliation',
    status: 'Passed',
  },
  {
    id: 'cc-12',
    category: 'Data Quality',
    requirement: 'All 273 logical tables seeded with zero synthetic placeholders',
    evidence: '22,049,045 live rows in Talentra_v2; 0 empty tables',
    status: 'Passed',
  },
  {
    id: 'cc-13',
    category: 'Performance',
    requirement: 'pg_stat_statements enabled & live EXPLAIN ANALYZE verified',
    evidence: 'Q6.1 GIN 48.076 ms (1M) · Q6.2 B-Tree 0.812 ms (5M)',
    status: 'Passed',
  },
  {
    id: 'cc-14',
    category: 'QA Automation',
    requirement: 'All 10 automated module & Stage 3 operational suites passing',
    evidence: '130 / 130 PASS · 0 Failed · 0 Blocked',
    status: 'Passed',
  },
  {
    id: 'cc-15',
    category: 'Operations & DR',
    requirement: 'Backup/Restore RTO drill on Neon production branch',
    evidence: 'Local pg_restore TOC verified (3,633 entries); cloud RTO drill scheduled',
    status: 'Pending',
  },
  {
    id: 'cc-16',
    category: 'Operations & DR',
    requirement: 'Automated monthly partition rollover cron beyond 2027-02',
    evidence: 'Manual partitions active through 2027-02 + default catch-all',
    status: 'Pending',
  },
  {
    id: 'cc-17',
    category: 'Maintenance',
    requirement: 'Top-up 49,774 delta rows on application_status_history (optional)',
    evidence: 'Talentra_v2 holds 9,950,226 rows cleanly vacuumed (4,871 MB); fresh dump synced',
    status: 'Pending',
  },
];

export const VERIFICATION_STAGES: readonly VerificationStage[] = [
  {
    step: '01',
    title: 'Phase 1 Schema',
    shortTitle: 'Phase 1',
    scope: 'Core Foundation: Master Data lookups, Profile (22 tables), and Jobs & Applications (32 tables).',
    status: 'COMPLETE',
    artifacts: ['01_master_data.sql', '03_profile.sql', '04_jobs_applications.sql', '06_indexes_phase1.sql'],
    metrics: [
      { label: 'Lookups', value: '51 tables' },
      { label: 'Profile', value: '22 tables' },
      { label: 'Jobs/Apps', value: '32 tables' },
    ],
  },
  {
    step: '02',
    title: 'Phase 2–4 Cross-Module',
    shortTitle: 'Phase 2–4',
    scope: 'Admin & Shared Auth, Org & Account, Gig Marketplace, Licences, Sourcing, Billing/Wallet, Notifications, and Analytics OLAP.',
    status: 'COMPLETE',
    artifacts: ['07_administration_module.sql', '08_organisation_module.sql', '12_subscriptions_wallet_payments.sql', '14_analytics_layer.sql'],
    metrics: [
      { label: 'Modules', value: '11 / 11' },
      { label: 'OLAP Tables', value: '31 tables' },
      { label: 'Partitions', value: '8 children' },
    ],
  },
  {
    step: '03',
    title: 'Live pg_catalog Audit',
    shortTitle: 'pg_catalog',
    scope: 'Direct catalog inspection confirming PK/FK integrity, 0 CASCADE, active triggers, valid indexes, and RLS policy counts.',
    status: 'COMPLETE',
    artifacts: ['postgress.sql', 'finalreport.md'],
    metrics: [
      { label: 'Constraints', value: '4,334' },
      { label: 'Indexes', value: '721 valid' },
      { label: 'RLS Policies', value: '762 active' },
    ],
  },
  {
    step: '04',
    title: '130-Test Suite',
    shortTitle: '130 Tests',
    scope: '9 module suites (B33–B59) plus 53 Stage 3 operational validation tests executed under real least-privilege roles.',
    status: 'COMPLETE',
    artifacts: ['test_administration_b33.sql', 'test_analytics_b58.sql', 'test_shared_security_b59.sql', 'STAGE_3_REPORT.md'],
    metrics: [
      { label: 'Passed', value: '130 / 130' },
      { label: 'Failed', value: '0' },
      { label: 'Blocked', value: '0' },
    ],
  },
  {
    step: '05',
    title: 'Phase 5 Scale Seeding',
    shortTitle: 'Phase 5',
    scope: '1M candidates / 127K jobs / 5M applications / 10M status history loaded, de-mechanized, and benchmarked with EXPLAIN ANALYZE.',
    status: 'COMPLETE',
    artifacts: ['etl_real_talentra.py', 'generate_remaining_tables.py', 'load_neon.sh', 'analytics_etl.sql'],
    metrics: [
      { label: 'Total Rows', value: '22.05M' },
      { label: 'Empty Tables', value: '0 / 273' },
      { label: 'Invoice Audit', value: '0 / 50 err' },
    ],
  },
];

// testCount sums to exactly 130 matching finalreport.md Section 4:
// B33(11) + B34(12) + B35(8) + B45(8) + B46(8) + B47(8) + B57(9) + B58(7) + B59(6) + Stage3(53) = 130
export const QA_TEST_MATRIX: readonly QaTestRow[] = [
  {
    id: 'qa-b33-fk',
    suiteId: 'B33',
    suiteName: 'Administration Core',
    category: 'PK/FK',
    targets: 'user_account, user_credential, access_role, permission',
    assertions: 'Unique lowercase email_domain, single-current Argon2id credential, RESTRICT FK policy',
    testCount: 5,
    sqlFile: 'queries/test_administration_b33.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b33-gist',
    suiteId: 'B33',
    suiteName: 'Administration Core',
    category: 'CHECK/GiST',
    targets: 'user_role, audit_log (partitioned)',
    assertions: '3 btree_gist non-overlapping RBAC constraints + monthly RANGE partition routing',
    testCount: 6,
    sqlFile: 'queries/test_administration_b33.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b34-fk',
    suiteId: 'B34',
    suiteName: 'Organisation & Account',
    category: 'PK/FK',
    targets: 'organisation_location, organisation_verification, organisation_hierarchy',
    assertions: 'Composite geo FKs (country, state, city), single active HQ trigger, depth-5 cycle CTE',
    testCount: 7,
    sqlFile: 'queries/test_organisation_b34.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b34-append',
    suiteId: 'B34',
    suiteName: 'Organisation & Account',
    category: 'Append-Only Protection',
    targets: 'organisation_registration, organisation_verification, organisation_recruiter',
    assertions: '32B HMAC uniqueness, immutable terminal verification, last ACCOUNT_ADMIN guard',
    testCount: 5,
    sqlFile: 'queries/test_organisation_b34.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b35-gist',
    suiteId: 'B35',
    suiteName: 'Gig Marketplace',
    category: 'CHECK/GiST',
    targets: 'gig_assignment, gig_worker_list_member, gig_rating',
    assertions: 'btree_gist non-overlap double-booking block & FAVOURITE/BLACKLIST exclusivity',
    testCount: 4,
    sqlFile: 'queries/test_gig_b35.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b35-lock',
    suiteId: 'B35',
    suiteName: 'Gig Marketplace',
    category: 'Concurrency Locks',
    targets: 'gig_request, gig_worker_profile, gig_earning_reference',
    assertions: 'Row-locked fn_accept_gig_application() capacity + append-only earnings & COMPLETED ratings',
    testCount: 4,
    sqlFile: 'queries/test_gig_b35.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b45-lock',
    suiteId: 'B45',
    suiteName: 'Licences & Sessions',
    category: 'Concurrency Locks',
    targets: 'licence, licence_seat_allocation, user_device, user_session',
    assertions: 'Seat max_seats lock, max_devices_per_user, max_concurrent_sessions, instant revocation',
    testCount: 5,
    sqlFile: 'queries/test_licences_b45.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b45-fk',
    suiteId: 'B45',
    suiteName: 'Licences & Sessions',
    category: 'PK/FK',
    targets: 'user_session, login_attempt, access_revocation_event',
    assertions: 'Composite ownership FKs (device_owner, seat_owner) preventing cross-user hijacking',
    testCount: 3,
    sqlFile: 'queries/test_licences_b45.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b46-fk',
    suiteId: 'B46',
    suiteName: 'Sourcing & Consultants',
    category: 'PK/FK',
    targets: 'sourcing_request, consultant_request, consultant_request_decision',
    assertions: 'Cross-org composite FK, job vs consultant openness separation, forged actor rejection',
    testCount: 4,
    sqlFile: 'queries/test_sourcing_b46.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b46-lock',
    suiteId: 'B46',
    suiteName: 'Sourcing & Consultants',
    category: 'Concurrency Locks',
    targets: 'sourcing_outreach_recipient, user_block',
    assertions: 'FOR UPDATE SKIP LOCKED claiming with user_block suppression + append-only decision',
    testCount: 4,
    sqlFile: 'queries/test_sourcing_b46.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b47-fin',
    suiteId: 'B47',
    suiteName: 'Subscriptions & Wallet',
    category: 'Funnel & Math Reconciliation',
    targets: 'payment_order, refund, invoice, wallet, wallet_ledger_entry',
    assertions: 'INR FX snapshot immutability, idempotent top-up, over-refund block, invoice immutability',
    testCount: 6,
    sqlFile: 'queries/test_subscriptions_wallet_b47.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b47-gist',
    suiteId: 'B47',
    suiteName: 'Subscriptions & Wallet',
    category: 'CHECK/GiST',
    targets: 'subscription_period, profile_download_event',
    assertions: 'ex_subscription_period_no_overlap + blocked-user download guard & credit debit',
    testCount: 2,
    sqlFile: 'queries/test_subscriptions_wallet_b47.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b57-rls',
    suiteId: 'B57',
    suiteName: 'Notifications & Community',
    category: 'RLS/Tenant Isolation',
    targets: 'notification, notification_delivery, user_privacy_setting, support_ticket',
    assertions: 'Delivery attempt bounds, composite support_ticket FK, owner & tenant RLS under talentra_app',
    testCount: 6,
    sqlFile: 'queries/test_notifications_b57.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b57-append',
    suiteId: 'B57',
    suiteName: 'Notifications & Community',
    category: 'Append-Only Protection',
    targets: 'referral_event, community_post_reaction',
    assertions: 'Append-only referral ledger extending referral_tracking + reaction uniqueness',
    testCount: 3,
    sqlFile: 'queries/test_notifications_b57.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b58-olap',
    suiteId: 'B58',
    suiteName: 'Analytics Layer',
    category: 'RLS/Tenant Isolation',
    targets: 'analytics.dim_*, fact_*, agg_*',
    assertions: 'SCD Type 2 GiST, composite org/acct FK, UNIQUE NULLS NOT DISTINCT, talentra_bi_reader RLS',
    testCount: 7,
    sqlFile: 'queries/test_analytics_b58.sql',
    status: 'PASS',
  },
  {
    id: 'qa-b59-sec',
    suiteId: 'B59',
    suiteName: 'Shared Security',
    category: 'RLS/Tenant Isolation',
    targets: 'user_mfa_factor, user_external_identity, session_refresh_token',
    assertions: 'Token rotation replay family revocation, policy immutability, fn_is_blocked_by_user RLS',
    testCount: 6,
    sqlFile: 'queries/test_shared_security_b59.sql',
    status: 'PASS',
  },
  {
    id: 'qa-s3-rls',
    suiteId: 'STAGE-3',
    suiteName: 'Operational Validation (RLS & Roles)',
    category: 'RLS/Tenant Isolation',
    targets: '4 roles × 23 tables privilege matrix',
    assertions: '14 live talentra_app RLS isolation tests + strict OLTP/OLAP privilege separation',
    testCount: 22,
    sqlFile: 'STAGE_3_FINAL_OPERATIONAL_VALIDATION_REPORT.md',
    status: 'PASS',
  },
  {
    id: 'qa-s3-fin',
    suiteId: 'STAGE-3',
    suiteName: 'Operational Validation (Finance)',
    category: 'Funnel & Math Reconciliation',
    targets: 'wallet_ledger_entry, payment_order, invoice, refund',
    assertions: '7 financial trigger checks + backup/restore temp DB parity + 50-invoice math audit',
    testCount: 15,
    sqlFile: 'STAGE_3_FINAL_OPERATIONAL_VALIDATION_REPORT.md',
    status: 'PASS',
  },
  {
    id: 'qa-s3-conc',
    suiteId: 'STAGE-3',
    suiteName: 'Operational Validation (Concurrency)',
    category: 'Concurrency Locks',
    targets: 'licence, user_device, wallet, consultant_request',
    assertions: '4× 5-session parallel concurrency stress tests with zero deadlocks or over-allocations',
    testCount: 10,
    sqlFile: 'STAGE_3_FINAL_OPERATIONAL_VALIDATION_REPORT.md',
    status: 'PASS',
  },
  {
    id: 'qa-s3-append',
    suiteId: 'STAGE-3',
    suiteName: 'Operational Validation (Immutability)',
    category: 'Append-Only Protection',
    targets: '28 append-only tables (24 public + 4 analytics)',
    assertions: 'UPDATE / DELETE / TRUNCATE blocked by BOTH trigger and REVOKE grants',
    testCount: 6,
    sqlFile: 'STAGE_3_FINAL_OPERATIONAL_VALIDATION_REPORT.md',
    status: 'PASS',
  },
];

export const BENCHMARK_CARDS: readonly BenchmarkCardData[] = [
  {
    id: 'q6-1',
    code: 'Q6.1',
    title: 'GIN Trigram Search (%Sharma% across 1M candidates)',
    target: 'public.candidate_profile (1,000,000 rows)',
    indexUsed: 'idx_candidate_profile_full_name_trgm',
    scanOperator: 'Bitmap Index Scan (pg_trgm GIN)',
    planMs: 3.797,
    execMs: 48.076,
    clientMs: 53.034,
    warmHitMs: 11.17,
    note: 'Full wildcard ILIKE fuzzy search completes under 50 ms cold and 11.17 ms warm.',
  },
  {
    id: 'q6-2',
    code: 'Q6.2',
    title: 'Composite B-Tree Lookup + Sort (5M applications)',
    target: 'public.job_application (5,000,000 rows)',
    indexUsed: 'idx_job_application_job_status_applied',
    scanOperator: 'Index Scan Backward (no sort node)',
    planMs: 3.885,
    execMs: 0.812,
    clientMs: 5.496,
    note: 'Sub-millisecond top-25 pipeline pagination eliminating external filesort.',
  },
];

export const INDEX_DISTRIBUTION = [
  { name: 'B-Tree', value: 685, share: '95.0%', detail: 'PK, FK, unique & composite lookup paths' },
  { name: 'GiST', value: 16, share: '2.2%', detail: '15 btree_gist exclusions + range index' },
  { name: 'BRIN', value: 16, share: '2.2%', detail: 'Append-heavy chronological ledger scans' },
  { name: 'GIN (pg_trgm)', value: 4, share: '0.6%', detail: 'Fuzzy trigram text search indexes' },
] as const;

export const SQL_INSPECTOR_TABS: readonly SqlInspectorTab[] = [
  {
    id: 'composite-fk',
    label: 'Composite FKs',
    sourceFile: 'postgress.sql',
    summary: 'Cross-module ownership keys enforcing tenant & actor alignment at the engine layer.',
    sql: `-- Prevent cross-organisation sourcing against another tenant's job
ALTER TABLE public.sourcing_request
  ADD CONSTRAINT fk_sourcing_req_job_same_org
  FOREIGN KEY (job_requirement_id, organisation_id)
  REFERENCES public.job_requirement (id, organisation_id)
  ON UPDATE RESTRICT ON DELETE RESTRICT;

-- Prevent binding another user's device or seat to a session
ALTER TABLE public.user_session
  ADD CONSTRAINT fk_user_session_device_owner
  FOREIGN KEY (user_device_id, user_account_id)
  REFERENCES public.user_device (id, user_account_id)
  ON UPDATE RESTRICT ON DELETE RESTRICT;

-- Stop forged decisions: only the assigned consultant may decide
ALTER TABLE public.consultant_request_decision
  ADD CONSTRAINT fk_consultant_decision_req_same_consultant
  FOREIGN KEY (consultant_request_id, decided_by_user_account_id)
  REFERENCES public.consultant_request (id, consultant_user_account_id)
  ON UPDATE RESTRICT ON DELETE RESTRICT;`,
  },
  {
    id: 'btree-gist',
    label: 'btree_gist Exclusions',
    sourceFile: 'sql/09_gig_marketplace.sql · sql/14_analytics_layer.sql',
    summary: 'Half-open [start, end) temporal guards preventing double-booking & SCD2 overlaps.',
    sql: `-- Block overlapping blocking assignments for the same gig worker
ALTER TABLE public.gig_assignment
  ADD CONSTRAINT ex_gig_assignment_worker_no_overlap
  EXCLUDE USING gist (
    gig_worker_profile_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (is_window_blocking = true);

-- Block overlapping billing subscription periods per licence
ALTER TABLE public.subscription_period
  ADD CONSTRAINT ex_subscription_period_no_overlap
  EXCLUDE USING gist (
    licence_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  );

-- Enforce non-overlapping SCD Type 2 windows in analytics warehouse
ALTER TABLE analytics.dim_organisation
  ADD CONSTRAINT ex_dim_organisation_no_overlap
  EXCLUDE USING gist (
    source_organisation_id WITH =,
    tstzrange(effective_from, effective_to, '[)') WITH &&
  ) WHERE (member_type = 'STANDARD');`,
  },
  {
    id: 'append-only',
    label: 'Append-Only Revokes',
    sourceFile: 'sql/05_triggers_and_security.sql',
    summary: 'Dual-layer immutability across 28 AUD-A tables: trigger guard + explicit REVOKE.',
    sql: `-- Immutable audit & financial ledger protection function
CREATE OR REPLACE FUNCTION public.fn_prevent_update_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  RAISE EXCEPTION 'Table %.% is append-only; % is prohibited',
    TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP;
END;
$$;

-- Trigger + explicit privilege revocation (example: wallet_ledger_entry)
CREATE TRIGGER trg_wallet_ledger_append_only
  BEFORE UPDATE OR DELETE ON public.wallet_ledger_entry
  FOR EACH ROW EXECUTE FUNCTION public.fn_prevent_update_delete();

REVOKE UPDATE, DELETE, TRUNCATE
  ON public.wallet_ledger_entry
  FROM PUBLIC, talentra_app, talentra_analytics, talentra_auditor;`,
  },
  {
    id: 'skip-locked',
    label: 'SKIP LOCKED Outreach',
    sourceFile: 'sql/11_sourcing_consultants.sql',
    summary: 'Zero-double-send worker queue claiming with real-time user_block suppression.',
    sql: `-- Claim pending outreach recipients without blocking sibling workers
WITH claimable AS (
  SELECT r.id
  FROM public.sourcing_outreach_recipient AS r
  JOIN public.sourcing_outreach_batch AS b
    ON b.id = r.batch_id
  WHERE r.status_code = 'PENDING'
    AND NOT public.fn_is_blocked_by_user(
      r.candidate_user_account_id,
      b.organisation_id
    )
  ORDER BY r.created_at ASC
  LIMIT 100
  FOR UPDATE OF r SKIP LOCKED
)
UPDATE public.sourcing_outreach_recipient AS target
SET status_code = 'CLAIMED',
    claimed_at  = now()
FROM claimable
WHERE target.id = claimable.id
RETURNING target.*;`,
  },
  {
    id: 'explain-analyze',
    label: 'EXPLAIN ANALYZE',
    sourceFile: 'Phase 5 Live Benchmarks (Talentra PG 18.7)',
    summary: 'Executed live against 1,000,000 candidates and 5,000,000 job applications.',
    sql: `-- Q6.1 — GIN Trigram Search (1M candidates)
-- Observed: Planning 3.797 ms | Execution 48.076 ms | Warm 11.17 ms
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, full_name, headline
FROM public.candidate_profile
WHERE full_name ILIKE '%Sharma%'
LIMIT 50;

-- Q6.2 — Composite B-Tree Lookup + Sort (5M applications)
-- Observed: Planning 3.885 ms | Execution 0.812 ms | Client 5.496 ms
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, candidate_profile_id, applied_at
FROM public.job_application
WHERE job_requirement_id = 42
  AND status_code = 'SHORTLISTED'
ORDER BY applied_at DESC
LIMIT 25;`,
  },
];
