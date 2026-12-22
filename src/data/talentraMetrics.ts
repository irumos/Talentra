export type SchemaDomain = 'public' | 'master' | 'analytics' | 'partition';

export interface ViewInventoryItem {
  name: string;
  schema: 'public' | 'pg_catalog';
  kind: 'security_masked' | 'admin' | 'telemetry';
  description: string;
}

export interface InventoryMetrics {
  engine: string;
  platform: string;
  totalBaseTables: number;
  coreOltpTables: number;
  masterDataLookups: number;
  analyticsOlapTables: number;
  monthlyPartitions: number;
  logicalBaseTables: number;
  views: readonly ViewInventoryItem[];
  extensions: readonly string[];
  customDomains: readonly string[];
  sequences: number;
}

export interface ScaleMetrics {
  totalSeededRows: number;
  populatedParentTables: number;
  emptyTables: number;
  dbSizeMb: number;
  top5SizeMb: number;
  top5SharePct: number;
}

export interface SeededTableMetric {
  tableName: string;
  schema: SchemaDomain;
  rowCount: number;
  module: string;
  note: string;
}

export interface ConstraintMetrics {
  total: number;
  primaryKeys: number;
  foreignKeys: number;
  fkOnUpdateAction: 'RESTRICT';
  fkOnDeleteAction: 'RESTRICT';
  fkCascadeCount: number;
  checkConstraints: number;
  uniqueConstraints: number;
  btreeGistExclusions: number;
  notNullConstraints: number;
}

export interface IndexMetrics {
  total: number;
  btree: number;
  gist: number;
  brin: number;
  ginTrgm: number;
  invalidIndexes: number;
}

export interface SecurityQaMetrics {
  functions: number;
  securityDefinerFunctions: number;
  triggers: number;
  disabledTriggers: number;
  appendOnlyTables: number;
  rlsTables: number;
  rlsPolicies: number;
  nonSuperuserRoles: readonly string[];
  testsPassed: number;
  testsTotal: number;
  invalidIndexes: number;
  invoiceMathMismatches: number;
  invoicesAudited: number;
}

export type RoadmapPhase = 'Phase 1' | 'Phase 2' | 'Phase 3' | 'Phase 4';

export interface ArchitectureModule {
  id: string;
  moduleNumber: number;
  name: string;
  phase: string;
  phases: readonly RoadmapPhase[];
  owner: string;
  backlogRange: string;
  backlogIds: readonly string[];
  tableCount: number;
  relationshipCount: number;
  schema: 'public' | 'analytics' | 'mixed';
  summary: string;
  sqlFiles: readonly string[];
  keyConstraints: readonly string[];
  liveStatus: string;
}

export interface FunnelStageMetric {
  status: 'APPLIED' | 'SHORTLISTED' | 'INTERVIEWED' | 'OFFERED' | 'HIRED' | 'REJECTED';
  count: number;
  sharePct: number;
  order: number;
}

export interface BenchmarkMetric {
  id: string;
  label: string;
  targetTable: string;
  indexUsed: string;
  executionMs: number;
  planningMs: number;
  clientMs: number;
  warmHitMs?: number;
  sql: string;
  note: string;
}

export interface NavRouteItem {
  code: string;
  path: string;
  label: string;
  shortLabel: string;
  description: string;
  iconKey:
    | 'overview'
    | 'entities'
    | 'relations'
    | 'scorecard'
    | 'scale'
    | 'verification'
    | 'benchmarks'
    | 'governance';
  accentTag: string;
}

export interface GlobalSearchItem {
  id: string;
  category: 'PAGE' | 'TABLE' | 'VIEW' | 'MODULE' | 'BENCHMARK' | 'ROLE';
  title: string;
  subtitle: string;
  route: string;
  metric?: string;
}

export const INVENTORY_METRICS: InventoryMetrics = {
  engine: 'PostgreSQL 18.7',
  platform: 'Talentra_v2 (Local PG18)',
  totalBaseTables: 281,
  coreOltpTables: 123,
  masterDataLookups: 119,
  analyticsOlapTables: 31,
  monthlyPartitions: 8,
  logicalBaseTables: 273,
  views: [
    {
      name: 'v_account_administrator',
      schema: 'public',
      kind: 'admin',
      description: 'Resolves active tenant administrators with account scoping.',
    },
    {
      name: 'v_candidate_contact_masked',
      schema: 'public',
      kind: 'security_masked',
      description: 'Masks raw candidate email and phone PII for non-privileged roles.',
    },
    {
      name: 'v_organisation_registration_masked',
      schema: 'public',
      kind: 'security_masked',
      description: 'Redacts sensitive organisation tax and registration identifiers.',
    },
    {
      name: 'pg_stat_statements',
      schema: 'public',
      kind: 'telemetry',
      description: 'Extension view tracking query execution statistics and timings.',
    },
    {
      name: 'pg_stat_statements_info',
      schema: 'public',
      kind: 'telemetry',
      description: 'Extension metadata view reporting stats reset and deallocation counters.',
    },
  ],
  extensions: ['btree_gist', 'pg_stat_statements', 'pg_trgm', 'pgcrypto', 'plpgsql'],
  customDomains: ['email_domain', 'name_domain', 'phone_domain', 'token_hash_domain'],
  sequences: 272,
};

export const SCALE_METRICS: ScaleMetrics = {
  totalSeededRows: 22_049_045,
  populatedParentTables: 273,
  emptyTables: 0,
  dbSizeMb: 4_871,
  top5SizeMb: 4_022,
  top5SharePct: 82.6,
};

export const TOP_SEEDED_TABLES: readonly SeededTableMetric[] = [
  {
    tableName: 'application_status_history',
    schema: 'public',
    rowCount: 9_950_226,
    module: 'Jobs & Applications',
    note: 'Full application status transition ledger across 5M applications',
  },
  {
    tableName: 'job_application',
    schema: 'public',
    rowCount: 5_000_000,
    module: 'Jobs & Applications',
    note: 'Zipf-distributed applications across 127K job requirements',
  },
  {
    tableName: 'agg_hiring_funnel_daily',
    schema: 'analytics',
    rowCount: 2_599_833,
    module: 'Analytics Layer & Reporting Marts',
    note: 'Pre-aggregated daily hiring funnel star-schema mart',
  },
  {
    tableName: 'user_account',
    schema: 'public',
    rowCount: 1_001_929,
    module: 'Administration & Shared Auth',
    note: 'Unique identity principals for candidates and gig workers',
  },
  {
    tableName: 'fact_application_event',
    schema: 'analytics',
    rowCount: 1_000_020,
    module: 'Analytics Layer & Reporting Marts',
    note: 'Atomic OLAP application event fact table',
  },
  {
    tableName: 'candidate_profile',
    schema: 'public',
    rowCount: 1_000_000,
    module: 'Profile',
    note: 'Bootstrapped from ~42K real profiles with anonymized PII',
  },
  {
    tableName: 'job_requirement_skill',
    schema: 'public',
    rowCount: 205_778,
    module: 'Jobs & Applications',
    note: 'Normalized skill requirements mapped to canonical skill IDs',
  },
  {
    tableName: 'ui_label',
    schema: 'master',
    rowCount: 192_045,
    module: 'Master Data',
    note: 'Centralized multilingual UI label registry',
  },
  {
    tableName: 'ui_translation',
    schema: 'master',
    rowCount: 192_006,
    module: 'Master Data',
    note: 'Localized UI translations keyed to ui_label and language',
  },
  {
    tableName: 'city',
    schema: 'master',
    rowCount: 172_352,
    module: 'Master Data',
    note: 'Global city reference catalog linked to state and country',
  },
  {
    tableName: 'fact_job_lifecycle',
    schema: 'analytics',
    rowCount: 127_098,
    module: 'Analytics Layer & Reporting Marts',
    note: 'Atomic OLAP job lifecycle fact table',
  },
  {
    tableName: 'job_requirement',
    schema: 'public',
    rowCount: 127_078,
    module: 'Jobs & Applications',
    note: 'LinkedIn & NYC real-world postings with composite org FKs',
  },
  {
    tableName: 'dim_location',
    schema: 'analytics',
    rowCount: 127_025,
    module: 'Analytics Layer & Reporting Marts',
    note: 'Conformed geography dimension for star-schema reporting',
  },
  {
    tableName: 'job_requirement_location',
    schema: 'public',
    rowCount: 123_849,
    module: 'Jobs & Applications',
    note: 'Structured geographic work-location bindings for postings',
  },
  {
    tableName: 'job_requirement_benefit',
    schema: 'public',
    rowCount: 65_393,
    module: 'Jobs & Applications',
    note: 'Normalized benefit packages attached to open requisitions',
  },
  {
    tableName: 'account',
    schema: 'public',
    rowCount: 24_473,
    module: 'Organisation & Account',
    note: 'Tenant root entities paired 1:1 with real organisations',
  },
  {
    tableName: 'organisation',
    schema: 'public',
    rowCount: 24_473,
    module: 'Organisation & Account',
    note: 'Real company directory mapped from public job datasets',
  },
  {
    tableName: 'organisation_location',
    schema: 'public',
    rowCount: 24_473,
    module: 'Organisation & Account',
    note: 'Primary HQ location records with canonical FK integrity',
  },
  {
    tableName: 'dim_organisation',
    schema: 'analytics',
    rowCount: 24_473,
    module: 'Analytics Layer & Reporting Marts',
    note: 'SCD Type 2 conformed organisation dimension',
  },
  {
    tableName: 'dim_account',
    schema: 'analytics',
    rowCount: 24_473,
    module: 'Analytics Layer & Reporting Marts',
    note: 'SCD Type 2 conformed account dimension',
  },
];

export const CONSTRAINT_METRICS: ConstraintMetrics = {
  total: 4_334,
  primaryKeys: 281,
  foreignKeys: 853,
  fkOnUpdateAction: 'RESTRICT',
  fkOnDeleteAction: 'RESTRICT',
  fkCascadeCount: 0,
  checkConstraints: 574,
  uniqueConstraints: 211,
  btreeGistExclusions: 15,
  notNullConstraints: 2_400,
};

export const INDEX_METRICS: IndexMetrics = {
  total: 721,
  btree: 685,
  gist: 16,
  brin: 16,
  ginTrgm: 4,
  invalidIndexes: 0,
};

export const SECURITY_QA_METRICS: SecurityQaMetrics = {
  functions: 44,
  securityDefinerFunctions: 24,
  triggers: 69,
  disabledTriggers: 0,
  appendOnlyTables: 28,
  rlsTables: 281,
  rlsPolicies: 762,
  nonSuperuserRoles: [
    'talentra_admin',
    'talentra_app',
    'talentra_analytics',
    'talentra_auditor',
    'talentra_etl',
    'talentra_bi_reader',
  ],
  testsPassed: 130,
  testsTotal: 130,
  invalidIndexes: 0,
  invoiceMathMismatches: 0,
  invoicesAudited: 50,
};

export const ARCHITECTURE_MODULES: readonly ArchitectureModule[] = [
  {
    id: 'master-data',
    moduleNumber: 1,
    name: 'Master Data',
    phase: 'Phase 1–4',
    phases: ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4'],
    owner: 'Platform Core Engineering',
    backlogRange: 'B1–B6',
    backlogIds: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'],
    tableCount: 119,
    relationshipCount: 8,
    schema: 'public',
    summary: 'Reference taxonomies: geography, skills, job roles, currencies, and lookup codes.',
    sqlFiles: ['sql/01_master_data.sql', 'seed/seed_master_data.sql'],
    keyConstraints: [
      'PK id + UNIQUE(code) on all 119 lookups',
      'Composite geo hierarchy: country → state → city',
      'is_active & display_order >= 0 CHECK rules',
      'Standardized optional ui_label_id FK',
    ],
    liveStatus: 'Finalized & Seeded',
  },
  {
    id: 'profile',
    moduleNumber: 2,
    name: 'Profile',
    phase: 'Phase 1',
    phases: ['Phase 1'],
    owner: 'Candidate Experience Team',
    backlogRange: 'B7–B14',
    backlogIds: ['B7', 'B8', 'B9', 'B10', 'B11', 'B12', 'B13', 'B14'],
    tableCount: 22,
    relationshipCount: 68,
    schema: 'public',
    summary: 'Candidate profiles, contacts, work history, education, skills, and documents.',
    sqlFiles: ['sql/03_profile.sql', 'sql/05_triggers_and_security.sql', 'sql/06_indexes_phase1.sql'],
    keyConstraints: [
      'Single primary resume partial unique index',
      'GIN pg_trgm full-name search index',
      'BRIN time-series indexes on views & activity',
      'fn_check_no_self_referral trigger + 5 AUD-A tables',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'jobs-applications',
    moduleNumber: 3,
    name: 'Jobs & Applications',
    phase: 'Phase 1',
    phases: ['Phase 1'],
    owner: 'ATS & Hiring Platform',
    backlogRange: 'B15–B22',
    backlogIds: ['B15', 'B16', 'B17', 'B18', 'B19', 'B20', 'B21', 'B22'],
    tableCount: 32,
    relationshipCount: 98,
    schema: 'public',
    summary: 'Requisitions, locations, benefits, applications, interviews, and status history.',
    sqlFiles: ['sql/04_jobs_applications.sql', 'sql/05_triggers_and_security.sql', 'sql/06_indexes_phase1.sql'],
    keyConstraints: [
      'btree_gist non-overlapping job_recruiter_assignment',
      'Single active application & active offer partial UQ',
      'Atomic fn_increment_filled_positions() lock',
      '7 append-only history tables + tenant RLS',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'admin-auth',
    moduleNumber: 4,
    name: 'Administration & Shared Auth',
    phase: 'Phase 2 & 4',
    phases: ['Phase 2', 'Phase 4'],
    owner: 'IAM & Security Engineering',
    backlogRange: 'B23–B26, B33, B50, B53, B56, B59',
    backlogIds: ['B23', 'B24', 'B25', 'B26', 'B33', 'B50', 'B53', 'B56', 'B59'],
    tableCount: 15,
    relationshipCount: 41,
    schema: 'public',
    summary: 'User accounts, RBAC roles, permissions, login attempts, and consent versioning.',
    sqlFiles: ['sql/07_administration_module.sql', 'sql/15_shared_auth_extensions.sql'],
    keyConstraints: [
      '3 btree_gist non-overlapping RBAC constraints',
      'Argon2id single-current credential partial UQ',
      'Refresh-token replay family revocation',
      'Monthly RANGE partitioned audit_log & system_error_log',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'org-account',
    moduleNumber: 5,
    name: 'Organisation & Account',
    phase: 'Phase 2',
    phases: ['Phase 2'],
    owner: 'Enterprise Tenant Systems',
    backlogRange: 'B27–B29, B34',
    backlogIds: ['B27', 'B28', 'B29', 'B34'],
    tableCount: 7,
    relationshipCount: 26,
    schema: 'public',
    summary: 'Multi-tenant accounts, organisations, locations, verification, and memberships.',
    sqlFiles: ['sql/08_organisation_module.sql', 'seed/seed_organisation.sql'],
    keyConstraints: [
      'Composite geo FKs (country_id, state_id, city_id)',
      'Single active HEADQUARTERS trigger',
      'WITH RECURSIVE depth-5 cycle guard on hierarchy',
      'Last ACCOUNT_ADMIN revocation guard + 32B HMAC reg',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'gig-marketplace',
    moduleNumber: 6,
    name: 'Gig Marketplace',
    phase: 'Phase 2',
    phases: ['Phase 2'],
    owner: 'Gig Marketplace Squad',
    backlogRange: 'B30–B32, B35',
    backlogIds: ['B30', 'B31', 'B32', 'B35'],
    tableCount: 14,
    relationshipCount: 22,
    schema: 'public',
    summary: 'Gig worker profiles, services, availability windows, requests, handoffs, ratings.',
    sqlFiles: ['sql/09_gig_marketplace.sql', 'seed/seed_gig_marketplace.sql'],
    keyConstraints: [
      'btree_gist ex_gig_assignment_worker_no_overlap',
      'Row-locked fn_accept_gig_application() capacity',
      'FAVOURITE / BLACKLIST mutual exclusivity trigger',
      'Append-only gig_earning_reference & COMPLETED ratings',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'licences-sessions',
    moduleNumber: 7,
    name: 'Licences, Seats, Devices & Sessions',
    phase: 'Phase 3',
    phases: ['Phase 3'],
    owner: 'Access & Licensing Team',
    backlogRange: 'B36–B38, B45',
    backlogIds: ['B36', 'B37', 'B38', 'B45'],
    tableCount: 6,
    relationshipCount: 16,
    schema: 'public',
    summary: 'Seat allocation, device fingerprint hashes, sessions, and revocation events.',
    sqlFiles: ['sql/10_licences_devices_sessions.sql', 'seed/seed_licences.sql'],
    keyConstraints: [
      'Composite FKs fk_user_session_device/seat_owner',
      'btree_gist non-overlapping seat allocations & policies',
      'Row-locked max_seats & max_concurrent_sessions',
      'Append-only login_attempt & access_revocation_event',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'sourcing-consultants',
    moduleNumber: 8,
    name: 'Sourcing & Consultant Requests',
    phase: 'Phase 3',
    phases: ['Phase 3'],
    owner: 'Talent Sourcing Squad',
    backlogRange: 'B39–B41, B46',
    backlogIds: ['B39', 'B40', 'B41', 'B46'],
    tableCount: 7,
    relationshipCount: 18,
    schema: 'public',
    summary: 'Shortlists, recruiter assignments, sourcing requests, and consultant decisions.',
    sqlFiles: ['sql/11_sourcing_consultants.sql', 'seed/seed_sourcing.sql'],
    keyConstraints: [
      'Composite FK (job_requirement_id, organisation_id)',
      'Canonical lock order preventing deadlocks',
      'FOR UPDATE SKIP LOCKED + user_block suppression',
      'Append-only consultant_request_decision',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'billing-payments',
    moduleNumber: 9,
    name: 'Subscriptions, Wallet, Payments & Downloads',
    phase: 'Phase 3',
    phases: ['Phase 3'],
    owner: 'Billing & FinOps Engineering',
    backlogRange: 'B42–B44, B47',
    backlogIds: ['B42', 'B43', 'B44', 'B47'],
    tableCount: 9,
    relationshipCount: 21,
    schema: 'public',
    summary: 'Plans, entitlements, payment orders with FX snapshot, invoices, and wallet ledger.',
    sqlFiles: ['sql/12_subscriptions_wallet_payments.sql', 'seed/seed_subscriptions_wallet.sql'],
    keyConstraints: [
      'btree_gist ex_subscription_period_no_overlap',
      'USD base + NUMERIC(24,12) FX snapshot immutability',
      'Concurrency-safe refund & credit debit locks',
      'Immutable issued invoice snapshots (0/50 errors)',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'notifications-community',
    moduleNumber: 10,
    name: 'Notifications, Preferences & Community',
    phase: 'Phase 4',
    phases: ['Phase 4'],
    owner: 'Engagement & Trust Team',
    backlogRange: 'B48–B49, B51, B54, B57',
    backlogIds: ['B48', 'B49', 'B51', 'B54', 'B57'],
    tableCount: 11,
    relationshipCount: 22,
    schema: 'public',
    summary: 'Notifications, user preferences, outreach, referrals, bookmarks, community posts.',
    sqlFiles: ['sql/13_notifications_community.sql'],
    keyConstraints: [
      'Bounded attempt_count <= max_attempts delivery queue',
      'Composite tenant FK (organisation_id, account_id)',
      'Deny-by-default user_privacy_setting + RLS',
      'Append-only referral_event extending referrals',
    ],
    liveStatus: 'Finalized',
  },
  {
    id: 'analytics-layer',
    moduleNumber: 11,
    name: 'Analytics Layer & Reporting Marts',
    phase: 'Phase 4',
    phases: ['Phase 4'],
    owner: 'Data Platform & BI',
    backlogRange: 'B52, B55, B58',
    backlogIds: ['B52', 'B55', 'B58'],
    tableCount: 31,
    relationshipCount: 12,
    schema: 'analytics',
    summary: 'ETL batch runs, 8 dim_*, 14 fact_*, and 8 agg_* star-schema marts.',
    sqlFiles: ['sql/14_analytics_layer.sql', 'seed/seed_analytics.sql'],
    keyConstraints: [
      '3 btree_gist SCD Type 2 non-overlap constraints',
      'UNIQUE NULLS NOT DISTINCT on all 8 agg_* grains',
      '44 tenant RLS policies for talentra_bi_reader',
      '4 immutable append-only financial/referral facts',
    ],
    liveStatus: 'Finalized',
  },
];

export const FUNNEL_STAGES: readonly FunnelStageMetric[] = [
  { status: 'APPLIED', count: 2_249_607, sharePct: 44.99, order: 1 },
  { status: 'SHORTLISTED', count: 699_770, sharePct: 14.0, order: 2 },
  { status: 'INTERVIEWED', count: 599_947, sharePct: 12.0, order: 3 },
  { status: 'OFFERED', count: 250_571, sharePct: 5.01, order: 4 },
  { status: 'HIRED', count: 199_932, sharePct: 4.0, order: 5 },
  { status: 'REJECTED', count: 1_000_173, sharePct: 20.0, order: 6 },
];

export const BENCHMARK_METRICS: readonly BenchmarkMetric[] = [
  {
    id: 'bench-job-app-btree',
    label: 'Composite B-Tree Lookup on 5M Applications',
    targetTable: 'job_application',
    indexUsed: 'idx_job_application_job_status_applied',
    executionMs: 0.812,
    planningMs: 3.885,
    clientMs: 5.496,
    sql: `EXPLAIN ANALYZE\nSELECT job_application_id, candidate_profile_id, applied_at\nFROM public.job_application\nWHERE job_requirement_id = 42 AND status_code = 'SHORTLISTED'\nORDER BY applied_at DESC\nLIMIT 25;`,
    note: 'Sub-millisecond index scan against 5,000,000 live application rows.',
  },
  {
    id: 'bench-candidate-trgm',
    label: 'GIN Trigram Fuzzy Search on 1M Candidates',
    targetTable: 'candidate_profile',
    indexUsed: 'idx_candidate_profile_full_name_trgm',
    executionMs: 48.076,
    planningMs: 3.797,
    clientMs: 53.034,
    warmHitMs: 11.17,
    sql: `EXPLAIN ANALYZE\nSELECT candidate_profile_id, full_name, headline\nFROM public.candidate_profile\nWHERE full_name ILIKE '%Sharma%'\nLIMIT 50;`,
    note: 'Bitmap Index Scan via pg_trgm GIN index across 1,000,000 candidate profiles.',
  },
];

export const NAV_ROUTES: readonly NavRouteItem[] = [
  {
    code: '01',
    path: '/overview',
    label: 'Overview',
    shortLabel: 'Overview',
    description: 'Executive bento summary of inventory, scale, constraints, and live readiness.',
    iconKey: 'overview',
    accentTag: 'EXECUTIVE',
  },
  {
    code: '02',
    path: '/entities',
    label: 'Entities',
    shortLabel: 'Entities',
    description: '281 live base tables, 5 views, 4 custom domains, and 11 architectural modules.',
    iconKey: 'entities',
    accentTag: 'SCHEMA',
  },
  {
    code: '03',
    path: '/relations',
    label: 'Relations',
    shortLabel: 'Relations',
    description: '853 RESTRICT foreign keys, composite keys, and 15 btree_gist exclusions.',
    iconKey: 'relations',
    accentTag: 'TOPOLOGY',
  },
  {
    code: '04',
    path: '/scorecard',
    label: 'Scorecard',
    shortLabel: 'Scorecard',
    description: '4,334 constraints, 721 indexes, and enterprise data standards compliance matrix.',
    iconKey: 'scorecard',
    accentTag: 'STANDARDS',
  },
  {
    code: '05',
    path: '/scale',
    label: 'Scale & Funnel',
    shortLabel: 'Scale & Funnel',
    description: '22.05M rows, 4,871 MB storage profile, top 18 tables, and 5M application funnel.',
    iconKey: 'scale',
    accentTag: 'VOLUME',
  },
  {
    code: '06',
    path: '/verification',
    label: 'Verification',
    shortLabel: 'Verification',
    description: '130/130 QA tests, 0 disabled triggers, 0 invalid indexes, 0/50 invoice errors.',
    iconKey: 'verification',
    accentTag: 'QA AUDIT',
  },
  {
    code: '07',
    path: '/benchmarks',
    label: 'Benchmarks & SQL',
    shortLabel: 'Benchmarks',
    description: 'Live EXPLAIN ANALYZE timings for composite B-Tree and pg_trgm GIN plans.',
    iconKey: 'benchmarks',
    accentTag: 'PERF',
  },
  {
    code: '08',
    path: '/governance',
    label: 'Governance & Pitch',
    shortLabel: 'Governance',
    description: '281 RLS tables, 762 policies, 6 roles, 28 append-only ledgers, and architecture narrative.',
    iconKey: 'governance',
    accentTag: 'SECURITY',
  },
];

export const TALENTRA_METRICS = {
  inventory: INVENTORY_METRICS,
  scale: SCALE_METRICS,
  topSeededTables: TOP_SEEDED_TABLES,
  constraints: CONSTRAINT_METRICS,
  indexes: INDEX_METRICS,
  securityQa: SECURITY_QA_METRICS,
  modules: ARCHITECTURE_MODULES,
  funnel: FUNNEL_STAGES,
  benchmarks: BENCHMARK_METRICS,
} as const;

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

export const GLOBAL_SEARCH_ITEMS: readonly GlobalSearchItem[] = [
  ...NAV_ROUTES.map((route) => ({
    id: `page-${route.code}`,
    category: 'PAGE' as const,
    title: `${route.code} · ${route.label}`,
    subtitle: route.description,
    route: route.path,
    metric: route.accentTag,
  })),
  ...TOP_SEEDED_TABLES.map((table) => ({
    id: `table-${table.tableName}`,
    category: 'TABLE' as const,
    title: table.tableName,
    subtitle: `${table.module} — ${table.note}`,
    route: `/entities?table=${encodeURIComponent(table.tableName)}`,
    metric: `${formatNumber(table.rowCount)} rows`,
  })),
  ...INVENTORY_METRICS.views.map((view) => ({
    id: `view-${view.name}`,
    category: 'VIEW' as const,
    title: view.name,
    subtitle: view.description,
    route: '/entities',
    metric: view.kind.toUpperCase(),
  })),
  ...ARCHITECTURE_MODULES.map((mod) => ({
    id: `module-${mod.id}`,
    category: 'MODULE' as const,
    title: mod.name,
    subtitle: `${mod.phase} — ${mod.summary}`,
    route: '/entities',
    metric: `${mod.tableCount} tbl / ${mod.relationshipCount} rel`,
  })),
  ...BENCHMARK_METRICS.map((bench) => ({
    id: bench.id,
    category: 'BENCHMARK' as const,
    title: bench.label,
    subtitle: `${bench.targetTable} · ${bench.indexUsed}`,
    route: '/benchmarks',
    metric: `${bench.executionMs} ms`,
  })),
  ...SECURITY_QA_METRICS.nonSuperuserRoles.map((role) => ({
    id: `role-${role}`,
    category: 'ROLE' as const,
    title: role,
    subtitle: 'Non-superuser PostgreSQL 18.7 RBAC role',
    route: '/governance',
    metric: 'RLS SCOPED',
  })),
];
