export type SimulatorRoleId =
  | 'talentra_admin'
  | 'talentra_app_org_a'
  | 'talentra_app_consultant'
  | 'talentra_analytics'
  | 'talentra_auditor'
  | 'talentra_bi_reader';

export type MaskingMode = 'raw' | 'masked' | 'masked_hmac' | 'redacted_hmac';

export interface SimulatorRoleProfile {
  id: SimulatorRoleId;
  label: string;
  shortLabel: string;
  sessionSql: string;
  maskingMode: MaskingMode;
  activeView: string;
  policyName: string;
  usingPredicate: string;
  revokeBadges: readonly string[];
  summary: string;
}

export interface SimulatorSampleRow {
  id: string;
  tableName: 'candidate_profile' | 'organisation_registration' | 'sourcing_request';
  tenantTag: 'Org A (1042)' | 'Org B (2088)';
  recordKey: string;
  pubValue: string;
  intValue: string;
  perValues: Record<MaskingMode, string>;
  senValues: Record<MaskingMode, string>;
  perBadgeByMode?: Partial<Record<MaskingMode, string>>;
  senBadgeByMode?: Partial<Record<MaskingMode, string>>;
  visibleTo: readonly SimulatorRoleId[];
  hiddenReasonByRole: Partial<Record<SimulatorRoleId, string>>;
}

export const SIMULATOR_ROLES: readonly SimulatorRoleProfile[] = [
  {
    id: 'talentra_admin',
    label: 'talentra_admin',
    shortLabel: 'talentra_admin',
    sessionSql: `SET ROLE talentra_admin;\nSET app.current_role = 'ADMIN';`,
    maskingMode: 'raw',
    activeView: 'Direct base tables (audited ADMIN session)',
    policyName: 'pol_*_admin_all',
    usingPredicate: `USING (\n  true  -- ADMIN / SUPER_ADMIN policy active\n  -- Still subject to NOBYPASSRLS & append-only triggers\n)`,
    revokeBadges: [
      'APPEND-ONLY: UPDATE/DELETE DENIED on audit_log & consultant_request_decision',
      'NOSUPERUSER · NOBYPASSRLS',
    ],
    summary: 'Full audited visibility across Org A and Org B rows; append-only ledgers remain immutable.',
  },
  {
    id: 'talentra_app_org_a',
    label: 'talentra_app (Employer/Org A)',
    shortLabel: 'app · Org A',
    sessionSql: `SET ROLE talentra_app;\nSET app.current_org_id = '1042';`,
    maskingMode: 'masked',
    activeView: 'v_candidate_contact_masked · v_organisation_registration_masked',
    policyName: 'pol_candidate_profile_select_not_blocked · pol_org_registration_app_select',
    usingPredicate: `USING (\n  deleted_at IS NULL AND (\n    organisation_id = NULLIF(current_setting('app.current_org_id', true), '')::bigint\n    OR NOT fn_is_blocked_by_user(user_account_id)\n  )\n)`,
    revokeBadges: [
      'APPEND-ONLY: UPDATE/DELETE DENIED on audit_log & consultant_request_decision',
      'ZERO ACCESS: analytics.*',
      'REVOKE UPDATE ON wallet',
    ],
    summary: 'Org B tenant rows and candidates blocking Org A are filtered out; contact PII is masked.',
  },
  {
    id: 'talentra_app_consultant',
    label: 'talentra_app (Consultant)',
    shortLabel: 'app · Consultant',
    sessionSql: `SET ROLE talentra_app;\nSET app.current_user_id = '88412';`,
    maskingMode: 'masked',
    activeView: 'v_candidate_contact_masked (assigned invitations only)',
    policyName: 'pol_sourcing_request_app · pol_candidate_profile_select_not_blocked',
    usingPredicate: `USING (\n  deleted_at IS NULL AND (\n    consultant_user_account_id = NULLIF(current_setting('app.current_user_id', true), '')::bigint\n    AND NOT fn_is_blocked_by_user(user_account_id)\n  )\n)`,
    revokeBadges: [
      'APPEND-ONLY: UPDATE/DELETE DENIED on consultant_request_decision & audit_log',
      'ZERO ACCESS: organisation_registration',
      'ZERO ACCESS: analytics.*',
    ],
    summary: 'Only assigned sourcing invitations & unblocked candidates appear; org registration docs are hidden.',
  },
  {
    id: 'talentra_analytics',
    label: 'talentra_analytics',
    shortLabel: 'analytics',
    sessionSql: `SET ROLE talentra_analytics;`,
    maskingMode: 'redacted_hmac',
    activeView: 'Masked views + analytics star schema',
    policyName: 'pol_analytics_masked_select',
    usingPredicate: `USING (\n  -- Direct raw PII & auth secret tables revoked\n  current_user = 'talentra_analytics'\n  AND has_table_privilege(oid, 'SELECT')\n)`,
    revokeBadges: [
      'ZERO ACCESS: user_credential / user_mfa_factor / session_refresh_token',
      'APPEND-ONLY: UPDATE/DELETE DENIED on 4 immutable facts & audit_log',
    ],
    summary: 'All PER/SEN fields are redacted or replaced with 32-byte HMAC-SHA-256 hex digests.',
  },
  {
    id: 'talentra_auditor',
    label: 'talentra_auditor',
    shortLabel: 'auditor',
    sessionSql: `SET ROLE talentra_auditor;`,
    maskingMode: 'masked_hmac',
    activeView: 'audit_log + masked compliance views (read-only)',
    policyName: 'pol_auditor_readonly_select',
    usingPredicate: `USING (\n  deleted_at IS NULL OR current_user = 'talentra_auditor'\n  -- Read-only compliance visibility with HMAC identifiers\n)`,
    revokeBadges: [
      'READ-ONLY: INSERT/UPDATE/DELETE DENIED',
      'APPEND-ONLY: TRUNCATE DENIED on audit_log & consultant_request_decision',
    ],
    summary: 'Sees all 5 compliance rows across tenants with masked contacts and HMAC digests; zero write grants.',
  },
  {
    id: 'talentra_bi_reader',
    label: 'talentra_bi_reader',
    shortLabel: 'bi_reader',
    sessionSql: `SET ROLE talentra_bi_reader;\nSET app.current_account_id = '1042';`,
    maskingMode: 'redacted_hmac',
    activeView: 'analytics.fact_* / agg_* (tenant BI RLS)',
    policyName: 'pol_analytics_bi_tenant_isolation',
    usingPredicate: `USING (\n  account_id IS NOT NULL\n  AND account_id = NULLIF(current_setting('app.current_account_id', true), '')::bigint\n)`,
    revokeBadges: [
      'HIDDEN: Global NULL-account rows',
      'ZERO ACCESS: public.* OLTP PII tables',
      'APPEND-ONLY: UPDATE/DELETE DENIED on analytics.fact_*',
    ],
    summary: 'Tenant-scoped Org A rows only; all raw emails, phones, and tax IDs are REDACTED or HMAC-hashed.',
  },
];

export const SIMULATOR_ROWS: readonly SimulatorSampleRow[] = [
  {
    id: 'row-cand-a',
    tableName: 'candidate_profile',
    tenantTag: 'Org A (1042)',
    recordKey: 'cand_104821',
    pubValue: 'Senior Data Engineer · Bengaluru',
    intValue: 'status: ACTIVE · score: 94',
    perValues: {
      raw: 'Kavya Nair · kavya.nair@gmail.com',
      masked: 'Kavya N. · k***@gmail.com',
      masked_hmac: 'k***@gmail.com · usr_104821',
      redacted_hmac: 'REDACTED (sha256:81c4…9d2a)',
    },
    senValues: {
      raw: '+91-9845017428',
      masked: '+91-XXXXXX7428',
      masked_hmac: '+91-XXXXXX7428 · 0x4f9a…e21b',
      redacted_hmac: 'HMAC 0x4f9a8c3d…e21b',
    },
    perBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'MASKED',
      redacted_hmac: 'REDACTED',
    },
    senBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'HMAC-SHA-256',
      redacted_hmac: 'HMAC-SHA-256',
    },
    visibleTo: [
      'talentra_admin',
      'talentra_app_org_a',
      'talentra_app_consultant',
      'talentra_analytics',
      'talentra_auditor',
      'talentra_bi_reader',
    ],
    hiddenReasonByRole: {},
  },
  {
    id: 'row-cand-b',
    tableName: 'candidate_profile',
    tenantTag: 'Org B (2088)',
    recordKey: 'cand_519004',
    pubValue: 'Staff Backend Engineer · Pune',
    intValue: 'status: ACTIVE · user_block: ON',
    perValues: {
      raw: 'Rohan Deshmukh · rohan.d@outlook.com',
      masked: 'Rohan D. · r***@outlook.com',
      masked_hmac: 'r***@outlook.com · usr_519004',
      redacted_hmac: 'REDACTED (sha256:b3e2…14c9)',
    },
    senValues: {
      raw: '+91-9820114893',
      masked: '+91-XXXXXX4893',
      masked_hmac: '+91-XXXXXX4893 · 0x7c1d…90a4',
      redacted_hmac: 'HMAC 0x7c1d3e9f…90a4',
    },
    perBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'MASKED',
      redacted_hmac: 'REDACTED',
    },
    senBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'HMAC-SHA-256',
      redacted_hmac: 'HMAC-SHA-256',
    },
    visibleTo: ['talentra_admin', 'talentra_analytics', 'talentra_auditor'],
    hiddenReasonByRole: {
      talentra_app_org_a: 'fn_is_blocked_by_user() = true (blocked Org A)',
      talentra_app_consultant: 'fn_is_blocked_by_user() = true (unassigned)',
      talentra_bi_reader: 'account_id 2088 ≠ app.current_account_id (1042)',
    },
  },
  {
    id: 'row-org-reg-a',
    tableName: 'organisation_registration',
    tenantTag: 'Org A (1042)',
    recordKey: 'org_reg_1042',
    pubValue: 'Northbridge FinTech · IN-KA',
    intValue: 'verified: APPROVED · v3',
    perValues: {
      raw: 'legal_contact: finance@northbridge.io',
      masked: 'f***@northbridge.io',
      masked_hmac: 'f***@northbridge.io',
      redacted_hmac: 'REDACTED',
    },
    senValues: {
      raw: 'GSTIN 29AABCN4821K1Z5',
      masked: '***K1Z5 · HMAC 0x9b3e…41fd',
      masked_hmac: 'HMAC 0x9b3e71a2…41fd',
      redacted_hmac: 'HMAC 0x9b3e71a2…41fd',
    },
    perBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'MASKED',
      redacted_hmac: 'REDACTED',
    },
    senBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'HMAC-SHA-256',
      redacted_hmac: 'HMAC-SHA-256',
    },
    visibleTo: [
      'talentra_admin',
      'talentra_app_org_a',
      'talentra_analytics',
      'talentra_auditor',
      'talentra_bi_reader',
    ],
    hiddenReasonByRole: {
      talentra_app_consultant: 'Consultant role has zero access to org tax registrations',
    },
  },
  {
    id: 'row-org-reg-b',
    tableName: 'organisation_registration',
    tenantTag: 'Org B (2088)',
    recordKey: 'org_reg_2088',
    pubValue: 'Meridian Cloud Systems · US-CA',
    intValue: 'verified: APPROVED · v2',
    perValues: {
      raw: 'legal_contact: tax@meridiancloud.com',
      masked: 't***@meridiancloud.com',
      masked_hmac: 't***@meridiancloud.com',
      redacted_hmac: 'REDACTED',
    },
    senValues: {
      raw: 'EIN 94-3829104',
      masked: '***9104 · HMAC 0x3a7f…88c2',
      masked_hmac: 'HMAC 0x3a7f55d0…88c2',
      redacted_hmac: 'HMAC 0x3a7f55d0…88c2',
    },
    perBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'MASKED',
      redacted_hmac: 'REDACTED',
    },
    senBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'HMAC-SHA-256',
      redacted_hmac: 'HMAC-SHA-256',
    },
    visibleTo: ['talentra_admin', 'talentra_analytics', 'talentra_auditor'],
    hiddenReasonByRole: {
      talentra_app_org_a: 'organisation_id 2088 ≠ app.current_org_id (1042)',
      talentra_app_consultant: 'Cross-tenant org registration denied',
      talentra_bi_reader: 'account_id 2088 ≠ app.current_account_id (1042)',
    },
  },
  {
    id: 'row-src-a',
    tableName: 'sourcing_request',
    tenantTag: 'Org A (1042)',
    recordKey: 'src_req_7741',
    pubValue: 'Marketing Coordinator · OPEN',
    intValue: 'consultant_id: 88412 · org: 1042',
    perValues: {
      raw: 'Owner: Ananya Rao · ananya.rao@talentra.co',
      masked: 'Ananya R. · a***@talentra.co',
      masked_hmac: 'a***@talentra.co · usr_88412',
      redacted_hmac: 'REDACTED (actor_88412)',
    },
    senValues: {
      raw: 'USD 4,500.00 fee · acct_1042',
      masked: 'USD 4,500.00 · HMAC 0x2d81…c703',
      masked_hmac: 'HMAC 0x2d814c0e…c703',
      redacted_hmac: 'HMAC 0x2d814c0e…c703',
    },
    perBadgeByMode: {
      masked: 'MASKED',
      masked_hmac: 'MASKED',
      redacted_hmac: 'REDACTED',
    },
    senBadgeByMode: {
      masked: 'HMAC-SHA-256',
      masked_hmac: 'HMAC-SHA-256',
      redacted_hmac: 'HMAC-SHA-256',
    },
    visibleTo: [
      'talentra_admin',
      'talentra_app_org_a',
      'talentra_app_consultant',
      'talentra_analytics',
      'talentra_auditor',
      'talentra_bi_reader',
    ],
    hiddenReasonByRole: {},
  },
];
