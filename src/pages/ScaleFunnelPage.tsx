import { CapacityExtrapolator } from '../components/scale/CapacityExtrapolator';
import { HiringFunnelChart } from '../components/scale/HiringFunnelChart';
import { TopSeededTablesChart } from '../components/scale/TopSeededTablesChart';
import { ZipfPopularityChart } from '../components/scale/ZipfPopularityChart';
import { STORAGE_SUMMARY, TOP_JOB_HIGHLIGHT } from '../data/scaleData';
import { SCALE_METRICS, formatNumber } from '../data/talentraMetrics';

export function ScaleFunnelPage() {
  const kpis = [
    {
      label: 'Total Seeded Rows',
      value: formatNumber(SCALE_METRICS.totalSeededRows),
      sublabel: `${SCALE_METRICS.populatedParentTables} populated · ${SCALE_METRICS.emptyTables} empty tables`,
    },
    {
      label: 'Database Footprint',
      value: `${formatNumber(STORAGE_SUMMARY.dbTotalMb)} MB`,
      sublabel: `${formatNumber(STORAGE_SUMMARY.top5TotalMb)} MB in top 5 (${STORAGE_SUMMARY.top5SharePct}%)`,
    },
    {
      label: '5M Applications',
      value: '4.00% Hired',
      sublabel: '199,932 hired · 250,571 offered · 9.95M transitions',
    },
    {
      label: 'Zipf Max Demand',
      value: formatNumber(TOP_JOB_HIGHLIGHT.maxApps),
      sublabel: `Across ${formatNumber(TOP_JOB_HIGHLIGHT.totalJobs)} jobs · avg ${TOP_JOB_HIGHLIGHT.avgApps} / p50 ${TOP_JOB_HIGHLIGHT.medianApps}`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card p-6">
        <div className="max-w-3xl">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
            <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
              SECTION 05 / 08
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              PHASE 5 SEEDING METRICS
            </span>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
              1M / 127K / 5M / 9.95M VERIFIED
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
            Data Scale &amp; Funnel
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            Live volume distribution across the top 18 seeded tables, exact 5M hiring funnel
            conversions, Zipf job demand skew, and interactive 1× → 10× → 100× capacity projections
            for PostgreSQL 18.7 on Neon.
          </p>
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bento-card flex flex-col justify-between p-5">
            <div className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              {kpi.label}
            </div>
            <div className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 md:text-3xl dark:text-zinc-100">
              {kpi.value}
            </div>
            <div className="mt-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
              {kpi.sublabel}
            </div>
          </div>
        ))}
      </section>

      {/* Top 18 Seeded Tables Log Chart + Top 5 Size Callouts */}
      <TopSeededTablesChart />

      {/* 5M Hiring Funnel Visualization */}
      <HiringFunnelChart />

      {/* Zipf Popularity Spread + #1 Job Highlight Card */}
      <ZipfPopularityChart />

      {/* Interactive 1M -> 10M -> 100M Capacity Extrapolator */}
      <CapacityExtrapolator />
    </div>
  );
}
