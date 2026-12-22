import { ENTITIES_CATALOG, ENTITY_BY_NAME } from './entitiesCatalog';

export type RelationNodeKind = 'module' | 'table' | 'external' | 'lookup' | 'partition';
export type EdgeKind = 'fk' | 'composite_fk' | 'module_link' | 'etl_lineage' | 'partition';
export type Cardinality = '1:N' | '1:0..1' | 'N:1' | 'ETL' | 'PART';

export interface RelationNodeDef {
  id: string;
  kind: RelationNodeKind;
  label: string;
  subtitle: string;
  schema: 'public' | 'analytics';
  badge: string;
  meta: string;
  tableName?: string;
  moduleId?: string;
  position: { x: number; y: number };
}

export interface RelationEdgeDef {
  id: string;
  source: string;
  target: string;
  edgeKind: EdgeKind;
  constraintName: string;
  fkColumns: string;
  cardinality: Cardinality;
  policy: string;
  description: string;
}

export type CompositeCategory =
  | 'Tenant & Org'
  | 'Session & Actor'
  | 'Financial & FX'
  | 'Gig Marketplace'
  | 'Analytics Star';

export interface CompositeFkItem {
  id: string;
  category: CompositeCategory;
  sourceSchema: 'public' | 'analytics';
  sourceTable: string;
  targetSchema: 'public' | 'analytics';
  targetTable: string;
  constraintName: string;
  columns: string;
  invariant: string;
  policy: string;
  linkableSource?: boolean;
}

export interface ExclusionConstraintItem {
  id: string;
  schema: 'public' | 'analytics';
  tableName: string;
  constraintName: string;
  scopeKeys: string;
  rangeExpression: string;
  whereClause?: string;
  guarantee: string;
}

export interface LockProtocolItem {
  id: string;
  title: string;
  module: string;
  fnName: string;
  lockMode: 'FOR UPDATE' | 'FOR UPDATE SKIP LOCKED' | 'FOR UPDATE + GiST';
  chain: readonly string[];
  invariant: string;
  note: string;
}

function liveRowsLabel(tableName: string): string {
  const entity = ENTITY_BY_NAME.get(tableName);
  if (!entity) return 'live';
  if (entity.rowCount >= 1_000_000) return `${(entity.rowCount / 1_000_000).toFixed(2)}M rows`;
  if (entity.rowCount >= 1_000) return `${(entity.rowCount / 1_000).toFixed(1)}K rows`;
  return `${entity.rowCount} rows`;
}

export const RELATION_NODES: readonly RelationNodeDef[] = [
  // Row 1 — Top Foundation / Identity / Governance Modules
  {
    id: 'mod-admin',
    kind: 'module',
    label: 'Administration',
    subtitle: 'Auth, RBAC, Audit & Partitions',
    schema: 'public',
    badge: 'MODULE 04',
    meta: '15 tbl + 8 part',
    moduleId: 'admin-auth',
    position: { x: 40, y: 30 },
  },
  {
    id: 'mod-org',
    kind: 'module',
    label: 'Org & Account',
    subtitle: 'Tenants, Hierarchy & Recruiters',
    schema: 'public',
    badge: 'MODULE 05',
    meta: '7 tbl + 2 views',
    moduleId: 'org-account',
    position: { x: 350, y: 30 },
  },
  {
    id: 'mod-licences',
    kind: 'module',
    label: 'Licences & Sessions',
    subtitle: 'Seats, Devices & Revocation',
    schema: 'public',
    badge: 'MODULE 07',
    meta: '6 tables',
    moduleId: 'licences-sessions',
    position: { x: 660, y: 30 },
  },
  {
    id: 'mod-billing',
    kind: 'module',
    label: 'Subscriptions & Wallet',
    subtitle: 'Plans, FX Payments & Invoices',
    schema: 'public',
    badge: 'MODULE 09',
    meta: '9 tables',
    moduleId: 'billing-payments',
    position: { x: 970, y: 30 },
  },

  // Row 2 — Core Anchor Tables (Tenant & Identity)
  {
    id: 'tbl-user_account',
    kind: 'table',
    label: 'user_account',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('user_account'),
    tableName: 'user_account',
    position: { x: 60, y: 200 },
  },
  {
    id: 'tbl-organisation',
    kind: 'table',
    label: 'organisation',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('organisation'),
    tableName: 'organisation',
    position: { x: 370, y: 200 },
  },
  {
    id: 'tbl-licence',
    kind: 'table',
    label: 'licence',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('licence'),
    tableName: 'licence',
    position: { x: 680, y: 200 },
  },
  {
    id: 'tbl-payment_order',
    kind: 'table',
    label: 'payment_order',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('payment_order'),
    tableName: 'payment_order',
    position: { x: 990, y: 200 },
  },

  // Row 3 — Core Operational Tables (Talent & Hiring Flow)
  {
    id: 'tbl-candidate_profile',
    kind: 'table',
    label: 'candidate_profile',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('candidate_profile'),
    tableName: 'candidate_profile',
    position: { x: 60, y: 380 },
  },
  {
    id: 'tbl-job_application',
    kind: 'table',
    label: 'job_application',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('job_application'),
    tableName: 'job_application',
    position: { x: 370, y: 380 },
  },
  {
    id: 'tbl-job_requirement',
    kind: 'table',
    label: 'job_requirement',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('job_requirement'),
    tableName: 'job_requirement',
    position: { x: 680, y: 380 },
  },
  {
    id: 'tbl-sourcing_request',
    kind: 'table',
    label: 'sourcing_request',
    subtitle: 'public · PK id',
    schema: 'public',
    badge: 'CORE TABLE',
    meta: liveRowsLabel('sourcing_request'),
    tableName: 'sourcing_request',
    position: { x: 990, y: 380 },
  },

  // Row 4 — Domain Modules
  {
    id: 'mod-profile',
    kind: 'module',
    label: 'Foundation / Profile',
    subtitle: '22 Profile + 119 Lookups',
    schema: 'public',
    badge: 'MODULE 01–02',
    meta: '141 tables',
    moduleId: 'profile',
    position: { x: 40, y: 560 },
  },
  {
    id: 'mod-jobs',
    kind: 'module',
    label: 'Jobs & Apps',
    subtitle: 'Requisitions, Offers & History',
    schema: 'public',
    badge: 'MODULE 03',
    meta: '32 tables',
    moduleId: 'jobs-applications',
    position: { x: 350, y: 560 },
  },
  {
    id: 'mod-sourcing',
    kind: 'module',
    label: 'Sourcing & Consultants',
    subtitle: 'Outreach, Openness & Decisions',
    schema: 'public',
    badge: 'MODULE 08',
    meta: '7 tables',
    moduleId: 'sourcing-consultants',
    position: { x: 660, y: 560 },
  },
  {
    id: 'mod-gig',
    kind: 'module',
    label: 'Gig Marketplace',
    subtitle: 'Services, Assignments & Ratings',
    schema: 'public',
    badge: 'MODULE 06',
    meta: '14 tables',
    moduleId: 'gig-marketplace',
    position: { x: 970, y: 560 },
  },

  // Row 5 — Engagement & Analytics Layers
  {
    id: 'mod-notifications',
    kind: 'module',
    label: 'Notifications & Community',
    subtitle: 'Delivery Queue, Support & Referrals',
    schema: 'public',
    badge: 'MODULE 10',
    meta: '11 tables',
    moduleId: 'notifications-community',
    position: { x: 260, y: 730 },
  },
  {
    id: 'mod-analytics',
    kind: 'module',
    label: 'Analytics OLAP',
    subtitle: '8 Dims · 14 Facts · 8 Agg Marts',
    schema: 'analytics',
    badge: 'MODULE 11',
    meta: '31 tables',
    moduleId: 'analytics-layer',
    position: { x: 740, y: 730 },
  },
];

export const RELATION_EDGES: readonly RelationEdgeDef[] = [
  // Core table FKs
  {
    id: 'e-cand-user',
    source: 'tbl-candidate_profile',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_candidate_profile_user',
    fkColumns: 'user_account_id → user_account(id)',
    cardinality: '1:0..1',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Each user principal owns at most one candidate profile.',
  },
  {
    id: 'e-org-user',
    source: 'tbl-organisation',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_organisation_created_by',
    fkColumns: 'created_by → user_account(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Audit creator reference anchoring organisation records to a user.',
  },
  {
    id: 'e-job-org',
    source: 'tbl-job_requirement',
    target: 'tbl-organisation',
    edgeKind: 'fk',
    constraintName: 'fk_job_req_org',
    fkColumns: 'organisation_id → organisation(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Binds every job requisition strictly to its owning organisation.',
  },
  {
    id: 'e-job-user',
    source: 'tbl-job_requirement',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_job_req_created_by',
    fkColumns: 'created_by → user_account(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Tracks requisition authoring principal.',
  },
  {
    id: 'e-app-job',
    source: 'tbl-job_application',
    target: 'tbl-job_requirement',
    edgeKind: 'fk',
    constraintName: 'fk_job_app_req',
    fkColumns: 'job_requirement_id → job_requirement(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Links 5M applications to 127K job requirements with RESTRICT safety.',
  },
  {
    id: 'e-app-cand',
    source: 'tbl-job_application',
    target: 'tbl-candidate_profile',
    edgeKind: 'fk',
    constraintName: 'fk_job_app_candidate',
    fkColumns: 'candidate_profile_id → candidate_profile(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Connects each application to a single candidate profile.',
  },
  {
    id: 'e-src-job-comp',
    source: 'tbl-sourcing_request',
    target: 'tbl-job_requirement',
    edgeKind: 'composite_fk',
    constraintName: 'fk_sourcing_req_job_same_org',
    fkColumns: '(job_requirement_id, organisation_id) → job_requirement(id, organisation_id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Composite tenant FK preventing cross-organisation sourcing requests.',
  },
  {
    id: 'e-src-org',
    source: 'tbl-sourcing_request',
    target: 'tbl-organisation',
    edgeKind: 'fk',
    constraintName: 'fk_sourcing_req_org',
    fkColumns: 'organisation_id → organisation(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Establishes the owning tenant organisation for sourcing workflows.',
  },
  {
    id: 'e-src-user',
    source: 'tbl-sourcing_request',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_sourcing_req_requested_by',
    fkColumns: 'requested_by_user_account_id → user_account(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Identifies the recruiter principal issuing the sourcing request.',
  },
  {
    id: 'e-lic-user',
    source: 'tbl-licence',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_licence_created_by',
    fkColumns: 'created_by → user_account(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Audits licence provisioning user.',
  },
  {
    id: 'e-pay-user',
    source: 'tbl-payment_order',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_payment_order_created_by',
    fkColumns: 'created_by → user_account(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Audits initiating billing principal.',
  },

  // Module ownership & cross-module links
  {
    id: 'e-mod-admin-user',
    source: 'mod-admin',
    target: 'tbl-user_account',
    edgeKind: 'module_link',
    constraintName: 'module_anchor_user_account',
    fkColumns: 'Owns user_account, user_role, user_credential, audit_log',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Administration & Shared Auth anchors global identity & RBAC.',
  },
  {
    id: 'e-mod-org-org',
    source: 'mod-org',
    target: 'tbl-organisation',
    edgeKind: 'module_link',
    constraintName: 'fk_organisation_account',
    fkColumns: 'account_id → account(id) · owns organisation',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Multi-tenant root linking account → organisation & recruiters.',
  },
  {
    id: 'e-mod-lic-lic',
    source: 'mod-licences',
    target: 'tbl-licence',
    edgeKind: 'module_link',
    constraintName: 'fk_licence_account',
    fkColumns: 'account_id → account(id) · owns licence & seat allocations',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Controls seat capacity, device limits, and session revocations.',
  },
  {
    id: 'e-mod-lic-sess-comp',
    source: 'mod-licences',
    target: 'mod-admin',
    edgeKind: 'composite_fk',
    constraintName: 'fk_user_session_device_owner / seat_owner',
    fkColumns: '(user_device_id, user_account_id) & (licence_seat_allocation_id, user_account_id)',
    cardinality: 'N:1',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Prevents binding another user’s device or seat to a session.',
  },
  {
    id: 'e-mod-bill-pay',
    source: 'mod-billing',
    target: 'tbl-payment_order',
    edgeKind: 'composite_fk',
    constraintName: 'fk_payment_order_wallet_account',
    fkColumns: '(wallet_id, account_id) → wallet(id, account_id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Guarantees payment orders settle into a same-account wallet.',
  },
  {
    id: 'e-mod-bill-lic',
    source: 'mod-billing',
    target: 'tbl-licence',
    edgeKind: 'fk',
    constraintName: 'fk_subscription_period_licence',
    fkColumns: 'licence_id → licence(id) (non-overlapping GiST)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Links billing subscription periods directly to tenant licences.',
  },
  {
    id: 'e-mod-profile-cand',
    source: 'mod-profile',
    target: 'tbl-candidate_profile',
    edgeKind: 'module_link',
    constraintName: 'module_anchor_candidate_profile',
    fkColumns: '22 profile tables + 119 Master Data lookup FKs',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Resume, skill, education, and geography foundation for candidates.',
  },
  {
    id: 'e-mod-jobs-app',
    source: 'mod-jobs',
    target: 'tbl-job_application',
    edgeKind: 'module_link',
    constraintName: 'module_anchor_job_application',
    fkColumns: '32 ATS tables incl. application_status_history (10M)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'End-to-end hiring pipeline from requisition through joining.',
  },
  {
    id: 'e-mod-jobs-job',
    source: 'mod-jobs',
    target: 'tbl-job_requirement',
    edgeKind: 'module_link',
    constraintName: 'module_anchor_job_requirement',
    fkColumns: 'Owns job_requirement, interviews, offers, shortlists',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Core requisition lifecycle with GiST recruiter assignment windows.',
  },
  {
    id: 'e-mod-src-src',
    source: 'mod-sourcing',
    target: 'tbl-sourcing_request',
    edgeKind: 'composite_fk',
    constraintName: 'fk_outreach_batch_sourcing_same_org',
    fkColumns: '(sourcing_request_id, organisation_id) → sourcing_request(id, organisation_id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Sourcing & outreach batches bound to same-org sourcing requests.',
  },
  {
    id: 'e-mod-gig-org',
    source: 'mod-gig',
    target: 'tbl-organisation',
    edgeKind: 'composite_fk',
    constraintName: 'fk_gig_assign_request_org_composite',
    fkColumns: '(gig_request_id, organisation_id) → gig_request(id, organisation_id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Gig assignments & ratings stay tenant-scoped to organisation.',
  },
  {
    id: 'e-mod-gig-user',
    source: 'mod-gig',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_gig_worker_profile_user',
    fkColumns: 'user_account_id → user_account(id)',
    cardinality: '1:0..1',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Anchors independent gig specialists to global user identity.',
  },
  {
    id: 'e-mod-notif-org',
    source: 'mod-notifications',
    target: 'tbl-organisation',
    edgeKind: 'composite_fk',
    constraintName: 'fk_support_ticket_org_same_account',
    fkColumns: '(organisation_id, account_id) → organisation(id, account_id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Tenant-safe support tickets & multi-channel delivery preferences.',
  },
  {
    id: 'e-mod-notif-user',
    source: 'mod-notifications',
    target: 'tbl-user_account',
    edgeKind: 'fk',
    constraintName: 'fk_notification_recipient',
    fkColumns: 'user_account_id → user_account(id)',
    cardinality: '1:N',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    description: 'Logical notifications, delivery queue, privacy settings & referrals.',
  },
  {
    id: 'e-etl-jobs-analytics',
    source: 'mod-jobs',
    target: 'mod-analytics',
    edgeKind: 'etl_lineage',
    constraintName: 'etl_jobs_to_olap',
    fkColumns: 'job_lifecycle & application_event → analytics.fact_*',
    cardinality: 'ETL',
    policy: 'Zero cross-schema OLTP FK · ETL batch load',
    description: 'Star-schema ingestion feeding hiring funnel facts & agg_hiring_funnel_daily.',
  },
  {
    id: 'e-etl-gig-analytics',
    source: 'mod-gig',
    target: 'mod-analytics',
    edgeKind: 'etl_lineage',
    constraintName: 'etl_gig_to_olap',
    fkColumns: 'gig_request & gig_assignment → analytics.fact_gig_*',
    cardinality: 'ETL',
    policy: 'Zero cross-schema OLTP FK · ETL batch load',
    description: 'Anti-fanout CTE aggregation for agg_gig_marketplace_daily.',
  },
  {
    id: 'e-etl-bill-analytics',
    source: 'mod-billing',
    target: 'mod-analytics',
    edgeKind: 'etl_lineage',
    constraintName: 'etl_billing_to_olap',
    fkColumns: 'payment_order, refund & wallet → immutable analytics facts',
    cardinality: 'ETL',
    policy: 'Zero cross-schema OLTP FK · Append-Only facts',
    description: 'Feeds immutable fact_payment_transaction, fact_refund_transaction & fact_wallet_ledger.',
  },
];

export const COMPOSITE_OWNERSHIP_FKS: readonly CompositeFkItem[] = [
  {
    id: 'cfk-1',
    category: 'Tenant & Org',
    sourceSchema: 'public',
    sourceTable: 'sourcing_request',
    targetSchema: 'public',
    targetTable: 'job_requirement',
    constraintName: 'fk_sourcing_req_job_same_org',
    columns: '(job_requirement_id, organisation_id)',
    invariant: 'Blocks cross-organisation sourcing against another tenant’s job requisition.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-2',
    category: 'Session & Actor',
    sourceSchema: 'public',
    sourceTable: 'user_session',
    targetSchema: 'public',
    targetTable: 'user_device',
    constraintName: 'fk_user_session_device_owner',
    columns: '(user_device_id, user_account_id)',
    invariant: 'Ensures a session can only bind to a device owned by the same user.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-3',
    category: 'Session & Actor',
    sourceSchema: 'public',
    sourceTable: 'user_session',
    targetSchema: 'public',
    targetTable: 'licence_seat_allocation',
    constraintName: 'fk_user_session_seat_owner',
    columns: '(licence_seat_allocation_id, user_account_id)',
    invariant: 'Prevents session hijacking of a licence seat allocated to another user.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-4',
    category: 'Session & Actor',
    sourceSchema: 'public',
    sourceTable: 'consultant_request_decision',
    targetSchema: 'public',
    targetTable: 'consultant_request',
    constraintName: 'fk_consultant_decision_req_same_consultant',
    columns: '(consultant_request_id, decided_by_user_account_id)',
    invariant: 'Stops forged decisions: only the assigned consultant user may record a decision.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-5',
    category: 'Tenant & Org',
    sourceSchema: 'public',
    sourceTable: 'sourcing_outreach_batch',
    targetSchema: 'public',
    targetTable: 'sourcing_request',
    constraintName: 'fk_outreach_batch_sourcing_same_org',
    columns: '(sourcing_request_id, organisation_id)',
    invariant: 'Keeps outreach batches strictly scoped to the sourcing request’s organisation.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-6',
    category: 'Financial & FX',
    sourceSchema: 'public',
    sourceTable: 'invoice',
    targetSchema: 'public',
    targetTable: 'payment_order',
    constraintName: 'fk_invoice_payment_same_account',
    columns: '(payment_order_id, account_id)',
    invariant: 'Prevents issuing an invoice against another tenant account’s payment order.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-7',
    category: 'Financial & FX',
    sourceSchema: 'public',
    sourceTable: 'payment_order',
    targetSchema: 'public',
    targetTable: 'wallet',
    constraintName: 'fk_payment_order_wallet_account',
    columns: '(wallet_id, account_id)',
    invariant: 'Enforces same-account credit top-ups between payment_order and wallet.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-8',
    category: 'Financial & FX',
    sourceSchema: 'public',
    sourceTable: 'refund',
    targetSchema: 'public',
    targetTable: 'payment_order',
    constraintName: 'fk_refund_payment_same_currency',
    columns: '(payment_order_id, currency_id)',
    invariant: 'Guarantees refunds are always denominated in the original payment currency.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-9',
    category: 'Tenant & Org',
    sourceSchema: 'public',
    sourceTable: 'profile_download_event',
    targetSchema: 'public',
    targetTable: 'organisation',
    constraintName: 'fk_profile_dl_org_same_account',
    columns: '(organisation_id, account_id)',
    invariant: 'Aligns resume download billing events with the owning tenant account.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-10',
    category: 'Tenant & Org',
    sourceSchema: 'public',
    sourceTable: 'support_ticket',
    targetSchema: 'public',
    targetTable: 'organisation',
    constraintName: 'fk_support_ticket_org_same_account',
    columns: '(organisation_id, account_id)',
    invariant: 'Prevents attaching a support ticket to an organisation in another account.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-11',
    category: 'Gig Marketplace',
    sourceSchema: 'public',
    sourceTable: 'gig_assignment',
    targetSchema: 'public',
    targetTable: 'gig_application',
    constraintName: 'fk_gig_assign_application_composite',
    columns: '(gig_application_id, gig_request_id, gig_worker_profile_id)',
    invariant: '3-column lock ensuring assignment matches the exact request & accepted worker.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-12',
    category: 'Gig Marketplace',
    sourceSchema: 'public',
    sourceTable: 'gig_assignment',
    targetSchema: 'public',
    targetTable: 'gig_request',
    constraintName: 'fk_gig_assign_request_org_composite',
    columns: '(gig_request_id, organisation_id)',
    invariant: 'Keeps gig assignments scoped to the originating organisation.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-13',
    category: 'Gig Marketplace',
    sourceSchema: 'public',
    sourceTable: 'gig_rating',
    targetSchema: 'public',
    targetTable: 'gig_assignment',
    constraintName: 'fk_gig_rating_assign_org_composite',
    columns: '(gig_assignment_id, organisation_id)',
    invariant: 'Restricts bidirectional ratings to the exact assignment organisation.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-14',
    category: 'Tenant & Org',
    sourceSchema: 'public',
    sourceTable: 'organisation_verification',
    targetSchema: 'public',
    targetTable: 'organisation_registration',
    constraintName: 'fk_organisation_verification_registration',
    columns: '(organisation_id, organisation_registration_id)',
    invariant: 'Ensures verification records point strictly to that org’s registration doc.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-15',
    category: 'Session & Actor',
    sourceSchema: 'public',
    sourceTable: 'session_refresh_token',
    targetSchema: 'public',
    targetTable: 'session_refresh_token',
    constraintName: 'fk_session_refresh_token_predecessor',
    columns: '(predecessor_token_id, user_session_id)',
    invariant: 'Guarantees refresh-token rotation chains remain strictly within one session.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: true,
  },
  {
    id: 'cfk-16',
    category: 'Analytics Star',
    sourceSchema: 'analytics',
    sourceTable: 'fact_* / agg_* (17 tables)',
    targetSchema: 'analytics',
    targetTable: 'dim_organisation',
    constraintName: 'fk_f01_org_account .. fk_a03_org_account',
    columns: '(organisation_id, account_id)',
    invariant: 'All 14 facts & 3 tenant-scoped aggs enforce SCD Type 2 org↔account alignment.',
    policy: 'ON UPDATE RESTRICT / ON DELETE RESTRICT',
    linkableSource: false,
  },
];

export const BTREE_GIST_EXCLUSIONS: readonly ExclusionConstraintItem[] = [
  {
    id: 'gx-1',
    schema: 'analytics',
    tableName: 'dim_account',
    constraintName: 'ex_dim_account_no_overlap',
    scopeKeys: 'source_account_id',
    rangeExpression: "tstzrange(effective_from, effective_to, '[)')",
    whereClause: "member_type = 'STANDARD'",
    guarantee: 'Non-overlapping SCD Type 2 history windows per source account.',
  },
  {
    id: 'gx-2',
    schema: 'analytics',
    tableName: 'dim_organisation',
    constraintName: 'ex_dim_organisation_no_overlap',
    scopeKeys: 'source_organisation_id',
    rangeExpression: "tstzrange(effective_from, effective_to, '[)')",
    whereClause: "member_type = 'STANDARD'",
    guarantee: 'Non-overlapping SCD Type 2 history windows per source organisation.',
  },
  {
    id: 'gx-3',
    schema: 'analytics',
    tableName: 'dim_user_role',
    constraintName: 'ex_dim_user_role_no_overlap',
    scopeKeys: 'source_role_code',
    rangeExpression: "tstzrange(effective_from, effective_to, '[)')",
    whereClause: "member_type = 'STANDARD'",
    guarantee: 'Non-overlapping SCD Type 2 validity intervals per role code.',
  },
  {
    id: 'gx-4',
    schema: 'public',
    tableName: 'consent_policy_version',
    constraintName: 'ex_consent_policy_no_overlap',
    scopeKeys: 'consent_type_id, language_id',
    rangeExpression: "tstzrange(effective_from, COALESCE(effective_to, 'infinity'), '[)')",
    whereClause: 'deleted_at IS NULL',
    guarantee: 'Exactly one active policy version per consent type & language at any instant.',
  },
  {
    id: 'gx-5',
    schema: 'public',
    tableName: 'gig_assignment',
    constraintName: 'ex_gig_assignment_worker_no_overlap',
    scopeKeys: 'gig_worker_profile_id',
    rangeExpression: "tstzrange(start_at, end_at, '[)')",
    whereClause: 'is_window_blocking = true',
    guarantee: 'Prevents double-booking a gig worker on overlapping blocking assignments.',
  },
  {
    id: 'gx-6',
    schema: 'public',
    tableName: 'job_recruiter_assignment',
    constraintName: 'ex_job_rec_assign_no_overlap',
    scopeKeys: 'job_requirement_id, recruiter_user_id',
    rangeExpression: "tstzrange(effective_from, effective_to, '[)')",
    guarantee: 'Prevents duplicate overlapping recruiter assignments on the same job.',
  },
  {
    id: 'gx-7',
    schema: 'public',
    tableName: 'licence_seat_allocation',
    constraintName: 'ex_seat_alloc_no_overlap',
    scopeKeys: 'licence_id, user_account_id',
    rangeExpression: "tstzrange(allocated_from, COALESCE(allocated_to, 'infinity'), '[)')",
    whereClause: 'released_at IS NULL AND revoked_at IS NULL',
    guarantee: 'One active seat allocation per (licence, user) interval.',
  },
  {
    id: 'gx-8',
    schema: 'public',
    tableName: 'organisation_hierarchy',
    constraintName: 'ex_org_hier_single_parent_per_period',
    scopeKeys: 'child_organisation_id',
    rangeExpression: "tstzrange(valid_from, COALESCE(valid_to, 'infinity'), '[)')",
    guarantee: 'Strict tree invariant: each child org has at most one parent at any time.',
  },
  {
    id: 'gx-9',
    schema: 'public',
    tableName: 'organisation_recruiter',
    constraintName: 'ex_org_recruiter_pair_no_overlap',
    scopeKeys: 'recruiter_user_account_id, organisation_id',
    rangeExpression:
      "tstzrange(valid_from, LEAST(COALESCE(valid_to, 'infinity'), COALESCE(revoked_at, 'infinity')), '[)')",
    guarantee: 'No overlapping membership periods for a recruiter in an organisation.',
  },
  {
    id: 'gx-10',
    schema: 'public',
    tableName: 'session_control_policy',
    constraintName: 'ex_session_policy_account_no_overlap',
    scopeKeys: 'account_id',
    rangeExpression: "tstzrange(effective_from, COALESCE(effective_to, 'infinity'), '[)')",
    whereClause: 'account_id IS NOT NULL AND deleted_at IS NULL',
    guarantee: 'Single active session control policy per account interval.',
  },
  {
    id: 'gx-11',
    schema: 'public',
    tableName: 'session_control_policy',
    constraintName: 'ex_session_policy_licence_no_overlap',
    scopeKeys: 'licence_id',
    rangeExpression: "tstzrange(effective_from, COALESCE(effective_to, 'infinity'), '[)')",
    whereClause: 'licence_id IS NOT NULL AND deleted_at IS NULL',
    guarantee: 'Single active session control policy per licence interval.',
  },
  {
    id: 'gx-12',
    schema: 'public',
    tableName: 'subscription_period',
    constraintName: 'ex_subscription_period_no_overlap',
    scopeKeys: 'licence_id',
    rangeExpression: "tstzrange(starts_at, ends_at, '[)')",
    guarantee: 'Prevents overlapping billing/subscription periods for the same licence.',
  },
  {
    id: 'gx-13',
    schema: 'public',
    tableName: 'user_role',
    constraintName: 'ex_user_role_account_no_overlap',
    scopeKeys: 'user_account_id, access_role_id, account_id',
    rangeExpression:
      "tstzrange(valid_from, LEAST(COALESCE(valid_to, 'infinity'), COALESCE(revoked_at, 'infinity')), '[)')",
    whereClause: 'account_id IS NOT NULL',
    guarantee: 'No overlapping account-scoped RBAC role grants.',
  },
  {
    id: 'gx-14',
    schema: 'public',
    tableName: 'user_role',
    constraintName: 'ex_user_role_org_no_overlap',
    scopeKeys: 'user_account_id, access_role_id, organisation_id',
    rangeExpression:
      "tstzrange(valid_from, LEAST(COALESCE(valid_to, 'infinity'), COALESCE(revoked_at, 'infinity')), '[)')",
    whereClause: 'organisation_id IS NOT NULL',
    guarantee: 'No overlapping org-scoped RBAC role grants.',
  },
  {
    id: 'gx-15',
    schema: 'public',
    tableName: 'user_role',
    constraintName: 'ex_user_role_unscoped_no_overlap',
    scopeKeys: 'user_account_id, access_role_id',
    rangeExpression:
      "tstzrange(valid_from, LEAST(COALESCE(valid_to, 'infinity'), COALESCE(revoked_at, 'infinity')), '[)')",
    whereClause: 'account_id IS NULL AND organisation_id IS NULL',
    guarantee: 'No overlapping global/unscoped RBAC role grants.',
  },
];

export const LOCK_PROTOCOLS: readonly LockProtocolItem[] = [
  {
    id: 'lock-1',
    title: 'Sourcing & Consultant Decision Chain',
    module: 'Sourcing & Consultants',
    fnName: 'fn_create_consultant_request() / fn_record_consultant_decision()',
    lockMode: 'FOR UPDATE',
    chain: ['job_requirement', 'sourcing_request', 'consultant_request'],
    invariant: 'Eliminates AB-BA deadlocks with mid-flight openness & org revalidation.',
    note: 'Strict canonical top-down acquisition order across concurrent recruiter & consultant calls.',
  },
  {
    id: 'lock-2',
    title: 'User Account Lock Anchor (Devices & Sessions)',
    module: 'Licences & Sessions',
    fnName: 'fn_register_device_and_create_session()',
    lockMode: 'FOR UPDATE',
    chain: ['user_account', 'user_device', 'user_session'],
    invariant: 'Enforces max_devices_per_user, max_concurrent_sessions & single-session/device.',
    note: 'Serializes parallel logins per user so device caps cannot be bypassed under race conditions.',
  },
  {
    id: 'lock-3',
    title: 'Per-Licence Seat Capacity Lock',
    module: 'Licences & Sessions',
    fnName: 'fn_allocate_licence_seat()',
    lockMode: 'FOR UPDATE',
    chain: ['licence', 'licence_seat_allocation'],
    invariant: 'Guarantees active seats never exceed licence.max_seats.',
    note: 'Verified with 5-session parallel concurrency stress testing in Stage 3 QA.',
  },
  {
    id: 'lock-4',
    title: 'Financial Settlement & Refund Chain',
    module: 'Subscriptions & Wallet',
    fnName: 'fn_settle_payment_order_topup() / fn_process_payment_refund()',
    lockMode: 'FOR UPDATE',
    chain: ['payment_order', 'wallet', 'wallet_ledger_entry'],
    invariant: 'Idempotent top-ups, zero cumulative over-refunds & atomic credit debits.',
    note: 'Direct UPDATE on wallet is revoked; mutations flow strictly through hardened functions.',
  },
  {
    id: 'lock-5',
    title: 'Gig Capacity & Double-Booking Guard',
    module: 'Gig Marketplace',
    fnName: 'fn_accept_gig_application()',
    lockMode: 'FOR UPDATE + GiST',
    chain: ['gig_request', 'gig_worker_profile', 'gig_assignment'],
    invariant: 'Enforces worker concurrent capacity and non-overlapping assignment windows.',
    note: 'Combines row-level locking with ex_gig_assignment_worker_no_overlap exclusion.',
  },
  {
    id: 'lock-6',
    title: 'Non-Blocking Outreach Queue Claiming',
    module: 'Sourcing & Consultants',
    fnName: 'fn_claim_outreach_recipients()',
    lockMode: 'FOR UPDATE SKIP LOCKED',
    chain: ['sourcing_outreach_batch', 'sourcing_outreach_recipient', 'user_block check'],
    invariant: 'Zero double-sends across parallel workers while suppressing blocked candidates.',
    note: 'High-throughput worker queue pattern paired with partial pending-status index.',
  },
];

// =============================================================================
// 281-Table Drill-Down Subgraph Builder & Search Catalog
// =============================================================================

export interface PartitionTableDef {
  tableName: string;
  parentTable: 'audit_log' | 'system_error_log';
  schema: 'public';
  moduleId: 'admin-auth';
  moduleName: 'Administration & Shared Auth';
  boundLabel: string;
}

export const PARTITION_TABLES: readonly PartitionTableDef[] = [
  {
    tableName: 'audit_log_p_202612',
    parentTable: 'audit_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE [2026-12, 2027-01)',
  },
  {
    tableName: 'audit_log_p_202701',
    parentTable: 'audit_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE [2027-01, 2027-02)',
  },
  {
    tableName: 'audit_log_p_202702',
    parentTable: 'audit_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE [2027-02, 2027-03)',
  },
  {
    tableName: 'audit_log_p_default',
    parentTable: 'audit_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE DEFAULT',
  },
  {
    tableName: 'system_error_log_p_202612',
    parentTable: 'system_error_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE [2026-12, 2027-01)',
  },
  {
    tableName: 'system_error_log_p_202701',
    parentTable: 'system_error_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE [2027-01, 2027-02)',
  },
  {
    tableName: 'system_error_log_p_202702',
    parentTable: 'system_error_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE [2027-02, 2027-03)',
  },
  {
    tableName: 'system_error_log_p_default',
    parentTable: 'system_error_log',
    schema: 'public',
    moduleId: 'admin-auth',
    moduleName: 'Administration & Shared Auth',
    boundLabel: 'RANGE DEFAULT',
  },
];

export interface SearchableTableEntry {
  tableName: string;
  schema: 'public' | 'analytics';
  moduleId: string;
  moduleName: string;
  rowCount: number | null;
  isLookup: boolean;
  isPartition: boolean;
}

export const ALL_281_SEARCH_TABLES: readonly SearchableTableEntry[] = [
  ...ENTITIES_CATALOG.map((e) => ({
    tableName: e.tableName,
    schema: e.schema,
    moduleId: e.moduleId,
    moduleName: e.moduleName,
    rowCount: e.rowCount,
    isLookup: e.moduleId === 'master-data',
    isPartition: false,
  })),
  ...PARTITION_TABLES.map((p) => ({
    tableName: p.tableName,
    schema: p.schema,
    moduleId: p.moduleId,
    moduleName: p.moduleName,
    rowCount: p.tableName === 'audit_log_p_202612' ? 100 : null,
    isLookup: false,
    isPartition: true,
  })),
].sort((a, b) => a.tableName.localeCompare(b.tableName));

export interface DrilldownModuleOption {
  id: string;
  label: string;
  tableCount: number;
  suffix?: string;
}

export const DRILLDOWN_MODULE_OPTIONS: readonly DrilldownModuleOption[] = [
  { id: 'sourcing-consultants', label: 'Sourcing & Consultants', tableCount: 7 },
  { id: 'analytics-layer', label: 'Analytics OLAP', tableCount: 31 },
  { id: 'jobs-applications', label: 'Jobs & Applications', tableCount: 32 },
  { id: 'profile', label: 'Profile', tableCount: 22 },
  { id: 'admin-auth', label: 'Administration & Shared Auth', tableCount: 15, suffix: '+ 8 part' },
  { id: 'org-account', label: 'Org & Account', tableCount: 7 },
  { id: 'gig-marketplace', label: 'Gig Marketplace', tableCount: 14 },
  { id: 'licences-sessions', label: 'Licences & Sessions', tableCount: 6 },
  { id: 'billing-payments', label: 'Subscriptions & Wallet', tableCount: 9 },
  { id: 'notifications-community', label: 'Notifications & Community', tableCount: 11 },
  { id: 'master-data', label: 'Master Data', tableCount: 119, suffix: 'Lookups' },
];

export interface VisualGraphEdge {
  id: string;
  source: string;
  target: string;
  edgeKind: EdgeKind;
  fkCount: number;
  label: string;
}

export interface ModuleSubgraphResult {
  nodes: RelationNodeDef[];
  /** Unmerged detailed FK edges for RelationSidePanel inspection */
  allEdges: RelationEdgeDef[];
  /** Consolidated edges per (source, target) pair for crisp canvas rendering */
  visualEdges: VisualGraphEdge[];
  hiddenLookupFkCount: number;
  hiddenLookupTableCount: number;
  moduleTableCount: number;
  externalTableCount: number;
}

function formatCompactCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)}M rows`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K rows`;
  return `${count} rows`;
}

export function tableNodeId(schema: string, tableName: string): string {
  return `phys-${schema}-${tableName}`;
}

export function buildModuleSubgraph(
  moduleId: string,
  showLookups: boolean,
): ModuleSubgraphResult {
  const moduleEntities = ENTITIES_CATALOG.filter((e) => e.moduleId === moduleId);
  const moduleTableKeySet = new Set(moduleEntities.map((e) => `${e.schema}.${e.tableName}`));

  const nodesMap = new Map<string, RelationNodeDef>();
  const allEdges: RelationEdgeDef[] = [];
  const hiddenLookupTables = new Set<string>();
  let hiddenLookupFkCount = 0;

  // 1. Add all physical tables inside the selected module
  for (const entity of moduleEntities) {
    const id = tableNodeId(entity.schema, entity.tableName);
    const isLookupMod = entity.moduleId === 'master-data';
    nodesMap.set(id, {
      id,
      kind: isLookupMod ? 'lookup' : 'table',
      label: entity.tableName,
      subtitle: `${entity.schema} · ${entity.lifecycle} · ${entity.piiTier}`,
      schema: entity.schema,
      badge: isLookupMod ? 'LOOKUP' : entity.schema === 'analytics' ? 'OLAP' : entity.lifecycle,
      meta: formatCompactCount(entity.rowCount),
      tableName: entity.tableName,
      moduleId: entity.moduleId,
      position: { x: 0, y: 0 },
    });
  }

  // 2. Add the 8 monthly RANGE child partitions when inspecting admin-auth
  if (moduleId === 'admin-auth') {
    for (const part of PARTITION_TABLES) {
      const id = tableNodeId(part.schema, part.tableName);
      nodesMap.set(id, {
        id,
        kind: 'partition',
        label: part.tableName,
        subtitle: part.boundLabel,
        schema: part.schema,
        badge: 'PARTITION',
        meta: part.tableName === 'audit_log_p_202612' ? '100 rows' : 'RANGE',
        tableName: part.tableName,
        moduleId: part.moduleId,
        position: { x: 0, y: 0 },
      });

      allEdges.push({
        id: `part-${part.tableName}-${part.parentTable}`,
        source: id,
        target: tableNodeId('public', part.parentTable),
        edgeKind: 'partition',
        constraintName: `pg_inherits (${part.parentTable})`,
        fkColumns: `ATTACH PARTITION ${part.boundLabel}`,
        cardinality: 'PART',
        policy: 'Monthly RANGE Partition Child',
        description: `Physical partition child storing ${part.boundLabel} slices of ${part.parentTable}.`,
      });
    }
  }

  // 3. Collect outgoing FKs from every module table
  for (const entity of moduleEntities) {
    const srcId = tableNodeId(entity.schema, entity.tableName);
    const uqCols = new Set(
      entity.keyColumns.filter((c) => c.tags.includes('UQ')).map((c) => c.name),
    );

    for (const fk of entity.foreignKeys) {
      if (!fk.targetTable || !fk.targetSchema) continue;
      // Skip noisy audit created_by / updated_by links unless target is inside module
      const targetKey = `${fk.targetSchema}.${fk.targetTable}`;
      const isInternal = moduleTableKeySet.has(targetKey);
      const isAuditActor =
        !isInternal &&
        fk.targetTable === 'user_account' &&
        fk.columns.length === 1 &&
        (fk.columns[0] === 'created_by' || fk.columns[0] === 'updated_by');
      if (isAuditActor) continue;

      const targetEntity = ENTITY_BY_NAME.get(fk.targetTable);
      const targetIsLookup = targetEntity?.moduleId === 'master-data';

      if (!isInternal && targetIsLookup && !showLookups && moduleId !== 'master-data') {
        hiddenLookupFkCount += 1;
        hiddenLookupTables.add(targetKey);
        continue;
      }

      const tgtId = tableNodeId(fk.targetSchema, fk.targetTable);
      if (!nodesMap.has(tgtId)) {
        nodesMap.set(tgtId, {
          id: tgtId,
          kind: targetIsLookup ? 'lookup' : 'external',
          label: fk.targetTable,
          subtitle: targetEntity ? `${targetEntity.moduleName}` : `${fk.targetSchema} external`,
          schema: fk.targetSchema === 'analytics' ? 'analytics' : 'public',
          badge: targetIsLookup ? 'LOOKUP' : 'EXTERNAL',
          meta: targetEntity ? formatCompactCount(targetEntity.rowCount) : 'ext',
          tableName: fk.targetTable,
          moduleId: targetEntity?.moduleId,
          position: { x: 0, y: 0 },
        });
      }

      const isComposite = fk.columns.length > 1;
      const isOneToOne =
        fk.columns.length === 1 && uqCols.has(fk.columns[0]);

      allEdges.push({
        id: `${entity.schema}.${entity.tableName}.${fk.name}`,
        source: srcId,
        target: tgtId,
        edgeKind: isComposite ? 'composite_fk' : 'fk',
        constraintName: fk.name,
        fkColumns: `(${fk.columns.join(', ')}) → ${fk.targetTable}`,
        cardinality: isOneToOne ? '1:0..1' : '1:N',
        policy: `ON UPDATE ${fk.onUpdate} / ON DELETE ${fk.onDelete}`,
        description: isInternal
          ? `Internal ${entity.moduleName} foreign key constraint.`
          : `Cross-module reference to ${fk.targetSchema}.${fk.targetTable}${targetEntity ? ` (${targetEntity.moduleName})` : ''}.`,
      });
    }
  }

  // 4. Consolidate parallel visual edges between same (source, target) pair
  const pairMap = new Map<string, RelationEdgeDef[]>();
  for (const edge of allEdges) {
    if (edge.source === edge.target) continue;
    const key = `${edge.source}=>${edge.target}`;
    const list = pairMap.get(key) ?? [];
    list.push(edge);
    pairMap.set(key, list);
  }

  const visualEdges: VisualGraphEdge[] = [];
  for (const [key, group] of pairMap.entries()) {
    const hasComposite = group.some((e) => e.edgeKind === 'composite_fk');
    const hasPartition = group.some((e) => e.edgeKind === 'partition');
    const first = group[0];
    visualEdges.push({
      id: `vis-${key}`,
      source: first.source,
      target: first.target,
      edgeKind: hasPartition ? 'partition' : hasComposite ? 'composite_fk' : 'fk',
      fkCount: group.length,
      label: group.length > 1 ? `${group.length} FKs` : first.cardinality,
    });
  }

  const nodes = Array.from(nodesMap.values());
  const externalTableCount = nodes.filter((n) => n.kind === 'external' || (n.kind === 'lookup' && moduleId !== 'master-data')).length;

  return {
    nodes,
    allEdges,
    visualEdges,
    hiddenLookupFkCount,
    hiddenLookupTableCount: hiddenLookupTables.size,
    moduleTableCount: moduleEntities.length + (moduleId === 'admin-auth' ? PARTITION_TABLES.length : 0),
    externalTableCount,
  };
}

