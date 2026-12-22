export interface ExplainPlanNode {
  id: string;
  operator: string;
  target: string;
  actualTimeMs: string;
  rows: string;
  sharedHit: number;
  sharedRead: number;
  badgeText: string;
  status: 'active' | 'bypassed' | 'leaf_index';
  edgeLabelToParent?: string;
  highlightLines: readonly number[];
  explanationTitle: string;
  explanation: string;
}

export interface ExplainPlanPreset {
  id: 'q6-1' | 'q6-2';
  code: string;
  tabLabel: string;
  title: string;
  targetTable: string;
  planMs: number;
  execMs: number;
  seqScans: number;
  indexName: string;
  indexDdl: string;
  summaryTakeaway: string;
  defaultNodeId: string;
  nodes: readonly ExplainPlanNode[];
  rawLines: readonly string[];
}

export const EXPLAIN_PLANS: readonly ExplainPlanPreset[] = [
  {
    id: 'q6-1',
    code: 'Q6.1',
    tabLabel: 'Q6.1 — GIN Trigram Search (%Sharma%, 1M)',
    title: 'GIN Trigram Fuzzy Search (%Sharma% across 1,000,000 candidates)',
    targetTable: 'public.candidate_profile',
    planMs: 3.797,
    execMs: 48.076,
    seqScans: 0,
    indexName: 'idx_candidate_profile_full_name_trgm',
    indexDdl:
      'CREATE INDEX idx_candidate_profile_full_name_trgm ON public.candidate_profile USING gin (full_name gin_trgm_ops) WHERE (deleted_at IS NULL);',
    summaryTakeaway:
      'Leading-wildcard ILIKE normally forces a full sequential scan across all 1,000,000 rows. The partial GIN pg_trgm index resolves matching trigrams in a single index search and stops after reading just 50 exact heap blocks.',
    defaultNodeId: 'q61-index',
    nodes: [
      {
        id: 'q61-limit',
        operator: 'Limit',
        target: 'First 50 matching rows',
        actualTimeMs: '37.940..48.076 ms',
        rows: '50 rows',
        sharedHit: 76,
        sharedRead: 161,
        badgeText: '0 Seq Scans',
        status: 'active',
        highlightLines: [1, 2],
        explanationTitle: 'Early-Exit Limit Cutoff',
        explanation:
          'Stops requesting additional heap pages the moment 50 rows satisfy ILIKE \'%Sharma%\' AND deleted_at IS NULL, avoiding unnecessary I/O across the remaining bitmap blocks.',
      },
      {
        id: 'q61-heap',
        operator: 'Bitmap Heap Scan',
        target: 'on candidate_profile',
        actualTimeMs: '37.938..48.055 ms',
        rows: '50 rows (50 exact blocks)',
        sharedHit: 76,
        sharedRead: 161,
        badgeText: '0 Seq Scans',
        status: 'active',
        edgeLabelToParent: '50 rows emitted',
        highlightLines: [3, 4, 5, 6],
        explanationTitle: 'Minimal Exact Heap Block Reads',
        explanation:
          'Reads only 50 exact heap blocks (out of ~101,000+ table pages) guided by the bitmap produced below, and runs Recheck Cond on the partial soft-delete predicate.',
      },
      {
        id: 'q61-index',
        operator: 'Bitmap Index Scan',
        target: 'idx_candidate_profile_full_name_trgm',
        actualTimeMs: '34.414..34.414 ms',
        rows: '4,965 matching TIDs',
        sharedHit: 76,
        sharedRead: 95,
        badgeText: '0 Seq Scans',
        status: 'leaf_index',
        edgeLabelToParent: '4,965 candidate TIDs',
        highlightLines: [7, 8, 9, 10],
        explanationTitle: 'Why GIN (pg_trgm) Stays Sub-50ms on 1M Rows',
        explanation:
          'PostgreSQL splits \'%Sharma%\' into trigrams (sha, har, arm, rma) and intersects their GIN posting lists in 1 index search — eliminating a 1M-row sequential scan and keeping total execution at 48.076 ms (11.17 ms warm).',
      },
    ],
    rawLines: [
      'Limit  (cost=175.33..372.12 rows=50 width=20) (actual time=37.940..48.076 rows=50.00 loops=1)',
      '  Buffers: shared hit=76 read=161',
      '  ->  Bitmap Heap Scan on candidate_profile  (cost=175.33..435.10 rows=66 width=20) (actual time=37.938..48.055 rows=50.00 loops=1)',
      "        Recheck Cond: (((full_name)::text ~~* '%Sharma%'::text) AND (deleted_at IS NULL))",
      '        Heap Blocks: exact=50',
      '        Buffers: shared hit=76 read=161',
      '        ->  Bitmap Index Scan on idx_candidate_profile_full_name_trgm  (cost=0.00..175.31 rows=66 width=0) (actual time=34.414..34.414 rows=4965.00 loops=1)',
      "              Index Cond: ((full_name)::text ~~* '%Sharma%'::text)",
      '              Index Searches: 1',
      '              Buffers: shared hit=76 read=95',
      'Planning:',
      '  Buffers: shared hit=141 read=2',
      'Planning Time: 3.797 ms',
      'Execution Time: 48.076 ms',
    ],
  },
  {
    id: 'q6-2',
    code: 'Q6.2',
    tabLabel: 'Q6.2 — Composite B-Tree Lookup + Sort (5M)',
    title: 'Composite B-Tree Equality + Pre-Sorted Range (5,000,000 applications)',
    targetTable: 'public.job_application',
    planMs: 3.885,
    execMs: 0.812,
    seqScans: 0,
    indexName: 'idx_job_application_job_status_applied',
    indexDdl:
      'CREATE INDEX idx_job_application_job_status_applied ON public.job_application USING btree (job_requirement_id, application_status_id, applied_at DESC) WHERE (deleted_at IS NULL);',
    summaryTakeaway:
      'By aligning the partial composite B-Tree columns exactly to (WHERE equality, WHERE equality, ORDER BY DESC), PostgreSQL eliminates the Sort operator completely and returns the top 25 rows in 0.812 ms across 5M rows.',
    defaultNodeId: 'q62-index',
    nodes: [
      {
        id: 'q62-limit',
        operator: 'Limit',
        target: 'Top 25 ordered rows',
        actualTimeMs: '0.414..0.780 ms',
        rows: '25 rows',
        sharedHit: 28,
        sharedRead: 3,
        badgeText: '0 Seq Scans',
        status: 'active',
        highlightLines: [1, 2],
        explanationTitle: 'Instant Top-25 Termination',
        explanation:
          'Because rows arrive from the index already sorted by applied_at DESC, Limit halts the scan after reading just 25 tuples and 31 total shared buffer pages.',
      },
      {
        id: 'q62-sort',
        operator: 'Sort (Eliminated)',
        target: 'ORDER BY applied_at DESC satisfied by index',
        actualTimeMs: '0.000 ms · Bypassed',
        rows: '25 rows (pre-sorted)',
        sharedHit: 0,
        sharedRead: 0,
        badgeText: 'SORT ELIMINATED',
        status: 'bypassed',
        edgeLabelToParent: 'No Sort node needed',
        highlightLines: [3, 4],
        explanationTitle: 'Zero In-Memory or Disk Filesort',
        explanation:
          'No explicit Sort operator appears in the raw EXPLAIN plan because idx_job_application_job_status_applied physically stores leaf entries ordered by applied_at DESC for each (job_requirement_id, application_status_id) key.',
      },
      {
        id: 'q62-index',
        operator: 'Index Scan',
        target: 'idx_job_application_job_status_applied',
        actualTimeMs: '0.412..0.771 ms',
        rows: '25 rows (2,077 est.)',
        sharedHit: 28,
        sharedRead: 3,
        badgeText: '0 Seq Scans',
        status: 'leaf_index',
        edgeLabelToParent: '25 pre-sorted tuples',
        highlightLines: [3, 4, 5, 6],
        explanationTitle: 'Why Composite B-Tree Hits Sub-1ms on 5M Rows',
        explanation:
          'A single B-Tree descent jumps straight to (job_requirement_id = 1, application_status_id = 2) and walks 25 adjacent leaf entries in descending order — 28 buffer hits, 3 reads, 0 sequential scans, and 0.812 ms total execution.',
      },
    ],
    rawLines: [
      'Limit  (cost=0.43..51.23 rows=25 width=24) (actual time=0.414..0.780 rows=25.00 loops=1)',
      '  Buffers: shared hit=28 read=3',
      '  ->  Index Scan using idx_job_application_job_status_applied on job_application  (cost=0.43..4221.10 rows=2077 width=24) (actual time=0.412..0.771 rows=25.00 loops=1)',
      '        Index Cond: ((job_requirement_id = 1) AND (application_status_id = 2))',
      '        Index Searches: 1',
      '        Buffers: shared hit=28 read=3',
      'Planning:',
      '  Buffers: shared hit=173',
      'Planning Time: 3.885 ms',
      'Execution Time: 0.812 ms',
    ],
  },
];
