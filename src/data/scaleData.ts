export interface ScaleTableMetric {
  tableName: string;
  schema: 'public' | 'analytics';
  rowCount: number;
  totalMb: number;
  heapMb: number;
  indexMb: number;
  module: string;
  isTop5Size: boolean;
}

export interface FunnelStageDetail {
  status: 'APPLIED' | 'REJECTED' | 'SHORTLISTED' | 'INTERVIEWED' | 'OFFERED' | 'HIRED';
  count: number;
  sharePct: number;
  volumeOrder: number;
  pipelineOrder: number;
  note: string;
}

export interface ZipfPercentilePoint {
  label: string;
  value: number;
  highlight: 'default' | 'median' | 'avg' | 'p95' | 'max';
  description: string;
}

export interface PartitionRecommendation {
  tableName: string;
  strategy: string;
  detail: string;
}

export interface CapacityProjection {
  multiplier: number;
  tierLabel: string;
  totalRows: number;
  transactionalRows: number;
  staticLookupRows: number;
  heapToastGb: number;
  indexGb: number;
  totalStorageGb: number;
  neonCompute: string;
  neonRam: string;
  neonStorageAlloc: string;
  replicas: string;
  pooling: string;
  tableProjections: {
    tableName: string;
    baselineRows: number;
    projectedRows: number;
    projectedStorageGb: number;
  }[];
  partitioning: PartitionRecommendation[];
}

export const TOP_18_SEEDED_TABLES: readonly ScaleTableMetric[] = [
  {
    tableName: 'application_status_history',
    schema: 'public',
    rowCount: 9_950_226,
    totalMb: 1_354.65,
    heapMb: 842.13,
    indexMb: 512.34,
    module: 'Jobs & Applications',
    isTop5Size: true,
  },
  {
    tableName: 'job_application',
    schema: 'public',
    rowCount: 5_000_000,
    totalMb: 1_166.92,
    heapMb: 601.13,
    indexMb: 565.66,
    module: 'Jobs & Applications',
    isTop5Size: true,
  },
  {
    tableName: 'agg_hiring_funnel_daily',
    schema: 'analytics',
    rowCount: 2_599_833,
    totalMb: 653.49,
    heapMb: 451.53,
    indexMb: 201.81,
    module: 'Analytics OLAP',
    isTop5Size: true,
  },
  {
    tableName: 'user_account',
    schema: 'public',
    rowCount: 1_001_929,
    totalMb: 251.96,
    heapMb: 182.5,
    indexMb: 69.38,
    module: 'Administration',
    isTop5Size: false,
  },
  {
    tableName: 'fact_application_event',
    schema: 'analytics',
    rowCount: 1_000_020,
    totalMb: 253.98,
    heapMb: 177.13,
    indexMb: 76.79,
    module: 'Analytics OLAP',
    isTop5Size: false,
  },
  {
    tableName: 'candidate_profile',
    schema: 'public',
    rowCount: 1_000_000,
    totalMb: 506.35,
    heapMb: 406.63,
    indexMb: 99.59,
    module: 'Profile',
    isTop5Size: true,
  },
  {
    tableName: 'job_requirement_skill',
    schema: 'public',
    rowCount: 205_778,
    totalMb: 37.07,
    heapMb: 20.19,
    indexMb: 16.85,
    module: 'Jobs & Applications',
    isTop5Size: false,
  },
  {
    tableName: 'ui_label',
    schema: 'public',
    rowCount: 192_045,
    totalMb: 34.11,
    heapMb: 21.88,
    indexMb: 12.2,
    module: 'Master Data',
    isTop5Size: false,
  },
  {
    tableName: 'ui_translation',
    schema: 'public',
    rowCount: 192_006,
    totalMb: 28.74,
    heapMb: 17.5,
    indexMb: 11.2,
    module: 'Master Data',
    isTop5Size: false,
  },
  {
    tableName: 'city',
    schema: 'public',
    rowCount: 172_352,
    totalMb: 60.71,
    heapMb: 30.56,
    indexMb: 30.11,
    module: 'Master Data',
    isTop5Size: false,
  },
  {
    tableName: 'fact_job_lifecycle',
    schema: 'analytics',
    rowCount: 127_098,
    totalMb: 31.9,
    heapMb: 22.13,
    indexMb: 9.74,
    module: 'Analytics OLAP',
    isTop5Size: false,
  },
  {
    tableName: 'job_requirement',
    schema: 'public',
    rowCount: 127_078,
    totalMb: 340.59,
    heapMb: 86.75,
    indexMb: 23.67,
    module: 'Jobs & Applications',
    isTop5Size: true,
  },
  {
    tableName: 'dim_location',
    schema: 'analytics',
    rowCount: 127_025,
    totalMb: 21.03,
    heapMb: 18.25,
    indexMb: 2.75,
    module: 'Analytics OLAP',
    isTop5Size: false,
  },
  {
    tableName: 'job_requirement_location',
    schema: 'public',
    rowCount: 123_849,
    totalMb: 24.06,
    heapMb: 11.19,
    indexMb: 12.84,
    module: 'Jobs & Applications',
    isTop5Size: false,
  },
  {
    tableName: 'job_requirement_benefit',
    schema: 'public',
    rowCount: 65_393,
    totalMb: 7.58,
    heapMb: 6.13,
    indexMb: 1.41,
    module: 'Jobs & Applications',
    isTop5Size: false,
  },
  {
    tableName: 'organisation',
    schema: 'public',
    rowCount: 24_473,
    totalMb: 28.2,
    heapMb: 25.06,
    indexMb: 2.58,
    module: 'Org & Account',
    isTop5Size: false,
  },
  {
    tableName: 'dim_organisation',
    schema: 'analytics',
    rowCount: 24_473,
    totalMb: 7.03,
    heapMb: 4.13,
    indexMb: 2.88,
    module: 'Analytics OLAP',
    isTop5Size: false,
  },
  {
    tableName: 'account',
    schema: 'public',
    rowCount: 24_473,
    totalMb: 6.52,
    heapMb: 4.8,
    indexMb: 1.67,
    module: 'Org & Account',
    isTop5Size: false,
  },
];

export const TOP_5_STORAGE_TABLES = TOP_18_SEEDED_TABLES.filter(
  (t) => t.isTop5Size,
).sort((a, b) => b.totalMb - a.totalMb);

export const STORAGE_SUMMARY = {
  dbTotalMb: 4_871,
  top5TotalMb: 4_022,
  top5SharePct: 82.6,
  liveHeapToastMb: 3_177.6,
  liveIndexesMb: 1_670.8,
  remainingMb: 849,
} as const;

export const HIRING_FUNNEL_STAGES: readonly FunnelStageDetail[] = [
  {
    status: 'APPLIED',
    count: 2_249_607,
    sharePct: 44.99,
    volumeOrder: 1,
    pipelineOrder: 1,
    note: 'Awaiting initial screening review',
  },
  {
    status: 'REJECTED',
    count: 1_000_173,
    sharePct: 20.0,
    volumeOrder: 2,
    pipelineOrder: 6,
    note: 'Exited pipeline post-screening or interview',
  },
  {
    status: 'SHORTLISTED',
    count: 699_770,
    sharePct: 14.0,
    volumeOrder: 3,
    pipelineOrder: 2,
    note: 'Passed initial recruiter screening',
  },
  {
    status: 'INTERVIEWED',
    count: 599_947,
    sharePct: 12.0,
    volumeOrder: 4,
    pipelineOrder: 3,
    note: 'Completed ≥ 1 technical or hiring-manager loop',
  },
  {
    status: 'OFFERED',
    count: 250_571,
    sharePct: 5.01,
    volumeOrder: 5,
    pipelineOrder: 4,
    note: 'Active or finalized offer packets issued',
  },
  {
    status: 'HIRED',
    count: 199_932,
    sharePct: 4.0,
    volumeOrder: 6,
    pipelineOrder: 5,
    note: 'Accepted offer & completed conversion (79.8% of offers)',
  },
];

export const ZIPF_PERCENTILES: readonly ZipfPercentilePoint[] = [
  { label: 'Min', value: 10, highlight: 'default', description: 'Niche roles floor across 127,078 jobs' },
  { label: 'p25', value: 13, highlight: 'default', description: 'Lower quartile application volume' },
  { label: 'p50', value: 18, highlight: 'median', description: 'Median (p50) applications per job' },
  { label: 'p75', value: 31, highlight: 'default', description: 'Upper quartile application volume' },
  { label: 'Avg', value: 39.35, highlight: 'avg', description: 'Arithmetic mean (5,000,000 / 127,078)' },
  { label: 'p90', value: 61, highlight: 'default', description: 'Top 10% threshold' },
  { label: 'p95', value: 103, highlight: 'p95', description: 'Top 5% high-demand roles' },
  { label: 'p99', value: 341, highlight: 'default', description: 'Top 1% viral listings' },
  { label: 'p99.9', value: 1_822, highlight: 'default', description: 'Extreme Zipf tail listings' },
  { label: 'Max', value: 12_980, highlight: 'max', description: '#1 job: Marketing Coordinator (Corcoran Sawyer Smith)' },
];

export const TOP_JOB_HIGHLIGHT = {
  title: 'Marketing Coordinator',
  company: 'Corcoran Sawyer Smith',
  totalJobs: 127_078,
  applications: 12_980,
  hires: 511,
  hireRatePct: 3.94,
  minApps: 10,
  medianApps: 18,
  avgApps: 39.35,
  p95Apps: 103,
  maxApps: 12_980,
  skewVsAvg: 329.9,
  skewVsMedian: 721.1,
} as const;

export const SCALE_STEPS: readonly number[] = [1, 2, 5, 10, 25, 50, 100];

const STATIC_LOOKUP_ROWS = 576_000;
const BASE_TOTAL_ROWS = 22_049_045;
const BASE_TRANSACTIONAL_ROWS = BASE_TOTAL_ROWS - STATIC_LOOKUP_ROWS;
const BASE_HEAP_TOAST_GB = STORAGE_SUMMARY.liveHeapToastMb / 1024;
const BASE_INDEX_GB = STORAGE_SUMMARY.liveIndexesMb / 1024;

export function formatStorage(gb: number): string {
  if (gb >= 1024) return `${(gb / 1024).toFixed(2)} TB`;
  return `${gb.toFixed(1)} GB`;
}

export function formatRowsCompact(rows: number): string {
  if (rows >= 1_000_000_000) return `${(rows / 1_000_000_000).toFixed(2)}B`;
  if (rows >= 1_000_000) return `${(rows / 1_000_000).toFixed(1)}M`;
  if (rows >= 1_000) return `${(rows / 1_000).toFixed(1)}K`;
  return String(Math.round(rows));
}

export function computeCapacityProjection(multiplier: number): CapacityProjection {
  const transactionalRows = Math.round(BASE_TRANSACTIONAL_ROWS * multiplier);
  const totalRows = STATIC_LOOKUP_ROWS + transactionalRows;

  // B-Tree depth growth factor models mild super-linear index overhead
  const indexGrowthFactor = 1 + 0.04 * Math.log10(Math.max(1, multiplier));
  const heapToastGb = BASE_HEAP_TOAST_GB * (0.97 * multiplier + 0.03);
  const indexGb = BASE_INDEX_GB * multiplier * indexGrowthFactor;
  const totalStorageGb = heapToastGb + indexGb;

  let tierLabel = '1× Baseline';
  let neonCompute = '1–2 CU Autoscale';
  let neonRam = '4–8 GB RAM';
  let neonStorageAlloc = '10 GB SSD (4.9 GB used)';
  let replicas = '0 Replicas (single primary)';
  let pooling = 'Direct or built-in PgBouncer (100 conns)';

  let partitioning: PartitionRecommendation[];

  if (multiplier >= 50) {
    tierLabel = multiplier === 100 ? '100× Hyperscale' : `${multiplier}× Hyperscale`;
    neonCompute = '16–56 CU Autoscale (dedicated)';
    neonRam = '64–224 GB RAM';
    neonStorageAlloc = `${Math.ceil(totalStorageGb * 1.4)} GB (tiered cold S3)`;
    replicas = '3–4 Read Replicas (BI, Search, ATS)';
    pooling = 'PgBouncer Transaction Mode (2,000+ clients)';
    partitioning = [
      {
        tableName: 'audit_log',
        strategy: 'Weekly RANGE + Cold Archive',
        detail: '7-day hot partitions on NVMe; detach > 90 days to S3 Parquet archive.',
      },
      {
        tableName: 'job_application',
        strategy: 'HASH(16) × Quarterly RANGE',
        detail: 'Composite partitioning keeps active B-Tree indexes resident in RAM.',
      },
      {
        tableName: 'application_status_history',
        strategy: 'Monthly RANGE (1B+ rows)',
        detail: '120+ partitions with BRIN on changed_at and aggressive autovacuum.',
      },
    ];
  } else if (multiplier >= 8) {
    tierLabel = multiplier === 10 ? '10× Scale' : `${multiplier}× Scale`;
    neonCompute = '4–16 CU Autoscale';
    neonRam = '16–64 GB RAM';
    neonStorageAlloc = `${Math.ceil(totalStorageGb * 1.45)} GB NVMe SSD`;
    replicas = '1–2 Read Replicas (Analytics & Reporting)';
    pooling = 'PgBouncer Transaction Mode (500+ clients)';
    partitioning = [
      {
        tableName: 'audit_log',
        strategy: 'Monthly RANGE (Active)',
        detail: 'Keep 6 months hot; auto-create upcoming partitions via cron.',
      },
      {
        tableName: 'job_application',
        strategy: 'Quarterly RANGE by applied_at',
        detail: 'Enable partition pruning for funnel queries and faster VACUUM.',
      },
      {
        tableName: 'application_status_history',
        strategy: 'Monthly RANGE (100M+ rows)',
        detail: 'Pair with BRIN index on transitioned_at to cut write amplification.',
      },
    ];
  } else {
    tierLabel = multiplier === 1 ? '1× Baseline' : `${multiplier}× Growth`;
    neonCompute = multiplier === 1 ? '0.5–2 CU Autoscale' : '2–4 CU Autoscale';
    neonRam = multiplier === 1 ? '2–8 GB RAM' : '8–16 GB RAM';
    neonStorageAlloc = `${Math.max(10, Math.ceil(totalStorageGb * 1.6))} GB SSD`;
    replicas = multiplier === 1 ? '0 Replicas (optional BI replica)' : '1 Read Replica (BI)';
    pooling = 'Built-in PgBouncer pooling (default)';
    partitioning = [
      {
        tableName: 'audit_log',
        strategy: 'Monthly RANGE (Already Live)',
        detail: '4 child partitions live (_p_202612, _p_202701, _p_202702, _p_default).',
      },
      {
        tableName: 'job_application',
        strategy: 'Unpartitioned (B-Tree Optimal)',
        detail: '5M rows fit inside 1.17 GB; composite index hits in 0.812 ms.',
      },
      {
        tableName: 'application_status_history',
        strategy: 'Plan Quarterly RANGE @ >25M',
        detail: '9.95M rows run cleanly on single table (1.35 GB); partition on 10× jump.',
      },
    ];
  }

  const tableProjections = [
    {
      tableName: 'application_status_history',
      baselineRows: 9_950_226,
      projectedRows: Math.round(9_950_226 * multiplier),
      projectedStorageGb: (1_354.65 / 1024) * multiplier * (1 + 0.02 * Math.log10(multiplier)),
    },
    {
      tableName: 'job_application',
      baselineRows: 5_000_000,
      projectedRows: 5_000_000 * multiplier,
      projectedStorageGb: (1_166.92 / 1024) * multiplier * (1 + 0.025 * Math.log10(multiplier)),
    },
    {
      tableName: 'agg_hiring_funnel_daily',
      baselineRows: 2_599_833,
      projectedRows: Math.round(2_599_833 * multiplier),
      projectedStorageGb: (653.49 / 1024) * multiplier * (1 + 0.02 * Math.log10(multiplier)),
    },
    {
      tableName: 'candidate_profile',
      baselineRows: 1_000_000,
      projectedRows: 1_000_000 * multiplier,
      projectedStorageGb: (506.35 / 1024) * multiplier * (1 + 0.015 * Math.log10(multiplier)),
    },
    {
      tableName: 'fact_application_event',
      baselineRows: 1_000_020,
      projectedRows: Math.round(1_000_020 * multiplier),
      projectedStorageGb: (253.98 / 1024) * multiplier * (1 + 0.015 * Math.log10(multiplier)),
    },
    {
      tableName: 'job_requirement',
      baselineRows: 127_078,
      projectedRows: Math.round(127_078 * multiplier),
      projectedStorageGb: (340.59 / 1024) * multiplier * (1 + 0.015 * Math.log10(multiplier)),
    },
  ];

  return {
    multiplier,
    tierLabel,
    totalRows,
    transactionalRows,
    staticLookupRows: STATIC_LOOKUP_ROWS,
    heapToastGb,
    indexGb,
    totalStorageGb,
    neonCompute,
    neonRam,
    neonStorageAlloc,
    replicas,
    pooling,
    tableProjections,
    partitioning,
  };
}
