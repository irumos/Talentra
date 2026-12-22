export interface PresentationStep {
  stepNumber: number;
  code: string;
  title: string;
  metricBadge: string;
  route: string;
  basePath: string;
  speakerCue: string;
  enableBeautifyOnEnter?: boolean;
}

export const PRESENTATION_STEPS: readonly PresentationStep[] = [
  {
    stepNumber: 1,
    code: '01',
    title: 'Executive Scale',
    metricBadge: '281 tables · 22.05M rows · 4,871 MB',
    route: '/overview',
    basePath: '/overview',
    speakerCue:
      'Talentra_v2 unites a 3NF OLTP core with a Kimball Star OLAP warehouse across 281 live base tables, 11 finalized modules, and 5 views — scoring 98.7/100 at Enterprise L5 maturity. Every single logical table is populated with zero empty relations, totaling 22,049,045 verified rows inside a 4,871 MB PostgreSQL 18.7 footprint.',
  },
  {
    stepNumber: 2,
    code: '02',
    title: 'Schema & Composite FK Architecture',
    metricBadge: '853 RESTRICT FKs · 15 GiST',
    route: '/relations?beautify=on',
    basePath: '/relations',
    enableBeautifyOnEnter: true,
    speakerCue:
      'All 853 foreign keys strictly enforce ON UPDATE and ON DELETE RESTRICT with zero cascading deletes, reinforced by 37 cross-module composite ownership keys that stop tenant leaks at the engine level. Temporal integrity is guarded by 15 btree_gist non-overlap exclusions alongside deterministic FOR UPDATE and SKIP LOCKED concurrency protocols.',
  },
  {
    stepNumber: 3,
    code: '03',
    title: '5M Hiring Funnel & Zipf Distribution',
    metricBadge: '12,980 max apps/job · 4.00% hired',
    route: '/scale',
    basePath: '/scale',
    speakerCue:
      'Our Talentra_v2 dataset models 5,000,000 Zipf-distributed applications backed by 9,950,226 status transitions and 2.6M aggregated funnel rows, peaking at 12,980 applications and 511 hires on Marketing Coordinator (Corcoran Sawyer Smith). Toggle the live extrapolator to see projected storage, partitioning, and Neon compute scaling cleanly from 1× baseline through 10× and 100× hyperscale.',
  },
  {
    stepNumber: 4,
    code: '04',
    title: 'Sub-Millisecond Benchmarks',
    metricBadge: 'Q6.2 0.812 ms · Q6.1 48.076 ms',
    route: '/benchmarks',
    basePath: '/benchmarks',
    speakerCue:
      'Across 721 valid indexes and zero sequential scans, Q6.2 delivers top-25 pipeline pagination across 5 million applications in 0.812 ms by eliminating the Sort operator via a partial composite B-Tree. Even leading-wildcard fuzzy search (%Sharma%) across 1 million candidates runs in 48.076 ms cold (11.17 ms warm) using pg_trgm GIN.',
  },
  {
    stepNumber: 5,
    code: '05',
    title: 'Zero-Defect QA & Security',
    metricBadge: '130/130 PASS · 281 RLS / 762 policies',
    route: '/governance',
    basePath: '/governance',
    speakerCue:
      'Talentra_v2 passes 130/130 automated QA assertions with 0 disabled triggers, 0 invalid indexes, and 0/50 invoice math mismatches — backed by 28 dual-protected append-only ledgers and 6 NOBYPASSRLS roles. Switch roles in the live simulator above to demonstrate real-time tenant row filtering, v_candidate_contact_masked redaction, and HMAC-SHA-256 hashing.',
  },
];
