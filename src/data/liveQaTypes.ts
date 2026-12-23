export type LiveQaCategory =
  | 'Data Quality'
  | 'Relationships'
  | 'Constraints'
  | 'Security & RLS'
  | 'Performance'
  | 'Reconciliation';

export type LiveQaStatus = 'PASS' | 'FAIL' | 'WARN';

export type CompositeFkStatus = 'PASS' | 'FAIL' | 'WARN' | 'N/A';

export interface LiveQaCategorySummary {
  category: LiveQaCategory;
  total: number;
  passed: number;
  warned: number;
  failed: number;
  score: number;
  durationMs: number;
}

export interface LiveQaEntityKpi {
  schema_name: string;
  table_name: string;
  module_name: string;
  row_count: number;
  dq_score: number;
  completeness_pct: number;
  validity_pct: number;
  uniqueness_pct: number;
  relationship_score: number;
  incoming_fks: number;
  outgoing_fks: number;
  orphan_count: number;
  composite_fk_status: CompositeFkStatus;
  overall_entity_score: number;
}

export interface LiveQaTestCase {
  test_code: string;
  category: LiveQaCategory;
  target_schema: string | null;
  target_table: string | null;
  test_name: string;
  status: LiveQaStatus;
  expected_value: string;
  actual_value: string;
  duration_ms: number;
  details: string;
}

export interface LiveQaBenchmarkEntry {
  name: string;
  planningMs: number;
  executionMs: number;
  nodeType: string;
}

export interface LiveQaSnapshot {
  runId: number | null;
  startedAt: string;
  completedAt: string;
  durationSec: number;
  buildTag: string;
  totalTests: number;
  passedTests: number;
  warnedTests: number;
  failedTests: number;
  scores: {
    overall: number;
    dataQuality: number;
    relationships: number;
    constraints: number;
    security: number;
    performance: number;
    reconciliation: number;
  };
  categorySummary: LiveQaCategorySummary[];
  benchmarks: {
    q6_1?: LiveQaBenchmarkEntry;
    q6_2?: LiveQaBenchmarkEntry;
  };
  reconciliation: Record<string, unknown>;
  entityCount: number;
  entities: LiveQaEntityKpi[];
  testCases: LiveQaTestCase[];
}

export interface ScoreTone {
  label: 'Healthy' | 'Watch' | 'Action';
  text: string;
  bar: string;
  badge: string;
}

export function getScoreTone(score: number): ScoreTone {
  if (score >= 95) {
    return {
      label: 'Healthy',
      text: 'text-emerald-700 dark:text-emerald-400',
      bar: 'bg-emerald-600 dark:bg-emerald-400',
      badge: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    };
  }
  if (score >= 85) {
    return {
      label: 'Watch',
      text: 'text-amber-700 dark:text-amber-400',
      bar: 'bg-amber-500 dark:bg-amber-400',
      badge: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    };
  }
  return {
    label: 'Action',
    text: 'text-rose-700 dark:text-rose-400',
    bar: 'bg-rose-600 dark:bg-rose-400',
    badge: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  };
}

export function formatRunTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const LIVE_QA_CATEGORIES: readonly LiveQaCategory[] = [
  'Data Quality',
  'Relationships',
  'Constraints',
  'Security & RLS',
  'Performance',
  'Reconciliation',
];
