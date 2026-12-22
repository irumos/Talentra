import { BenchmarksCharts } from '../components/benchmarks/BenchmarksCharts';
import { SqlInspector } from '../components/benchmarks/SqlInspector';
import { VisualExplainTree } from '../components/benchmarks/VisualExplainTree';

export function BenchmarksSqlPage() {
  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card p-6">
        <div className="max-w-3xl">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
            <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
              SECTION 07 / 08
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              EXPLAIN (ANALYZE, BUFFERS)
            </span>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
              721 INDEXES · 0 INVALID
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
            Benchmarks &amp; SQL Inspector
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            Live PostgreSQL 18.7 query latency benchmarks comparing planning vs. execution time,
            full access-method index breakdown, and copyable DDL patterns.
          </p>
        </div>
      </section>

      {/* Benchmark Cards + Grouped Bar Chart + Index Doughnut */}
      <BenchmarksCharts />

      {/* Interactive Visual EXPLAIN (ANALYZE, BUFFERS) Plan Tree */}
      <VisualExplainTree />

      {/* 5-Tab Syntax-Highlighted SQL Inspector */}
      <SqlInspector />
    </div>
  );
}
