import { CompositeFkMatrix } from '../components/relations/CompositeFkMatrix';
import { ConcurrencyExclusionPanel } from '../components/relations/ConcurrencyExclusionPanel';
import { RelationsGraph } from '../components/relations/RelationsGraph';
import {
  BTREE_GIST_EXCLUSIONS,
  LOCK_PROTOCOLS,
} from '../data/relationsData';
import { CONSTRAINT_METRICS } from '../data/talentraMetrics';

export function RelationsPage() {
  const kpis = [
    {
      label: 'Foreign Keys',
      value: String(CONSTRAINT_METRICS.foreignKeys),
      sublabel: '100% ON UPDATE / DELETE RESTRICT · 0 CASCADE',
    },
    {
      label: 'Composite FKs',
      value: '37',
      sublabel: '20 public + 17 analytics org↔account alignment',
    },
    {
      label: 'btree_gist Exclusions',
      value: String(BTREE_GIST_EXCLUSIONS.length),
      sublabel: '12 public + 3 analytics SCD Type 2 guards',
    },
    {
      label: 'Lock Protocols',
      value: String(LOCK_PROTOCOLS.length),
      sublabel: 'FOR UPDATE chains + SKIP LOCKED queue',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
              <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
                SECTION 03 / 08
              </span>
              <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
                TOPOLOGY · @XYFLOW/REACT
              </span>
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
                0 CASCADE · 15 GiST ACTIVE
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
              Table Mappings &amp; Relations
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              Interactive dependency graph across 10 Talentra modules and 8 core tables,
              cross-module composite ownership keys, 15 <span className="font-mono">btree_gist</span>{' '}
              exclusion constraints, and canonical deadlock-free lock protocols.
            </p>
          </div>
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bento-card flex flex-col justify-between p-5">
            <div className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              {kpi.label}
            </div>
            <div className="mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-zinc-100">
              {kpi.value}
            </div>
            <div className="mt-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
              {kpi.sublabel}
            </div>
          </div>
        ))}
      </section>

      {/* Interactive ER & Module Dependency Graph */}
      <RelationsGraph />

      {/* Composite Ownership FK Matrix */}
      <CompositeFkMatrix />

      {/* Concurrency & Exclusion Panel */}
      <ConcurrencyExclusionPanel />
    </div>
  );
}
