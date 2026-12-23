import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Database, Layers } from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ModuleDrawer } from '../components/overview/ModuleDrawer';
import { OverviewCharts } from '../components/overview/OverviewCharts';
import {
  BASE_PRODUCTION_READINESS_SCORE,
  STRUCTURAL_VALIDATION_SCORE,
} from '../data/scorecardQaData';
import {
  ARCHITECTURE_MODULES,
  CONSTRAINT_METRICS,
  INDEX_METRICS,
  INVENTORY_METRICS,
  SCALE_METRICS,
  SECURITY_QA_METRICS,
  type ArchitectureModule,
  type RoadmapPhase,
} from '../data/talentraMetrics';

type PhaseFilter = 'All' | RoadmapPhase;

const PHASE_FILTERS: readonly PhaseFilter[] = ['All', 'Phase 1', 'Phase 2', 'Phase 3', 'Phase 4'];

export function OverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('All');
  const [selectedModule, setSelectedModule] = useState<ArchitectureModule | null>(() => {
    const modParam = searchParams.get('module');
    return modParam
      ? ARCHITECTURE_MODULES.find((m) => m.id === modParam) ?? null
      : null;
  });

  const modParam = searchParams.get('module');
  const urlModule = modParam
    ? ARCHITECTURE_MODULES.find((m) => m.id === modParam) ?? null
    : null;
  const effectiveSelectedModule = selectedModule ?? urlModule;

  const handleCloseModule = () => {
    setSelectedModule(null);
    if (searchParams.has('module')) {
      const next = new URLSearchParams(searchParams);
      next.delete('module');
      setSearchParams(next, { replace: true });
    }
  };

  const filteredModules = useMemo(() => {
    if (phaseFilter === 'All') return ARCHITECTURE_MODULES;
    return ARCHITECTURE_MODULES.filter((mod) => mod.phases.includes(phaseFilter));
  }, [phaseFilter]);

  const kpiCards = [
    {
      label: 'Live Base Tables',
      renderValue: () => (
        <AnimatedNumber
          value={INVENTORY_METRICS.totalBaseTables}
          formatter={(v) => Math.round(v).toLocaleString('en-US')}
        />
      ),
      sublabel: `+ ${INVENTORY_METRICS.views.length} views · ${INVENTORY_METRICS.logicalBaseTables} logical + ${INVENTORY_METRICS.monthlyPartitions} partitions`,
      accent: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Seeded Rows',
      renderValue: () => (
        <AnimatedNumber
          value={22.05}
          formatter={(v) => `${v.toFixed(2)}M`}
        />
      ),
      sublabel: `${SCALE_METRICS.totalSeededRows.toLocaleString('en-US')} exact · ${SCALE_METRICS.emptyTables} empty tables`,
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Database Size',
      renderValue: () => (
        <AnimatedNumber
          value={SCALE_METRICS.dbSizeMb}
          formatter={(v) => `${Math.round(v).toLocaleString('en-US')} MB`}
        />
      ),
      sublabel: `${SCALE_METRICS.top5SizeMb.toLocaleString('en-US')} MB in top 5 tables · ${SCALE_METRICS.top5SharePct}%`,
      accent: 'text-violet-600 dark:text-violet-400',
    },
    {
      label: 'Constraints',
      renderValue: () => (
        <AnimatedNumber
          value={CONSTRAINT_METRICS.total}
          formatter={(v) => Math.round(v).toLocaleString('en-US')}
        />
      ),
      sublabel: `${CONSTRAINT_METRICS.foreignKeys} FK · ${CONSTRAINT_METRICS.checkConstraints} CHK · ${CONSTRAINT_METRICS.uniqueConstraints} UQ · ${CONSTRAINT_METRICS.btreeGistExclusions} GiST`,
      accent: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Active Indexes',
      renderValue: () => (
        <AnimatedNumber
          value={INDEX_METRICS.total}
          formatter={(v) => Math.round(v).toLocaleString('en-US')}
        />
      ),
      sublabel: `${INDEX_METRICS.btree} B-Tree · ${INDEX_METRICS.gist} GiST · ${INDEX_METRICS.brin} BRIN · ${INDEX_METRICS.ginTrgm} GIN`,
      accent: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      label: 'RLS Coverage',
      renderValue: () => (
        <span className="font-mono tabular-nums">
          <AnimatedNumber value={SECURITY_QA_METRICS.rlsTables} />
          <span className="mx-1 text-slate-400 dark:text-zinc-600">/</span>
          <AnimatedNumber value={SECURITY_QA_METRICS.rlsPolicies} />
        </span>
      ),
      sublabel: `${SECURITY_QA_METRICS.rlsTables} tables · ${SECURITY_QA_METRICS.rlsPolicies} active policies`,
      accent: 'text-rose-600 dark:text-rose-400',
    },
    {
      label: 'Automation',
      renderValue: () => (
        <span className="font-mono tabular-nums">
          <AnimatedNumber value={SECURITY_QA_METRICS.functions} />
          <span className="mx-1 text-slate-400 dark:text-zinc-600">/</span>
          <AnimatedNumber value={SECURITY_QA_METRICS.triggers} />
        </span>
      ),
      sublabel: `${SECURITY_QA_METRICS.functions} functions · ${SECURITY_QA_METRICS.triggers} triggers · ${SECURITY_QA_METRICS.disabledTriggers} disabled`,
      accent: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Dual-Score Evaluation',
      href: '/scorecard',
      renderValue: () => (
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400">
            {STRUCTURAL_VALIDATION_SCORE.toFixed(1)}
            <span className="text-sm font-normal text-slate-400 dark:text-zinc-500">/100</span>
          </span>
          <span className="text-slate-300 dark:text-zinc-700">·</span>
          <span className="text-amber-600 dark:text-amber-400">
            {BASE_PRODUCTION_READINESS_SCORE.toFixed(1)}
            <span className="text-sm font-normal text-slate-400 dark:text-zinc-500">/10</span>
          </span>
        </span>
      ),
      sublabel: 'Structural 98.7/100 · Prod Readiness 7.2/10 · Honest rubric →',
      accent: 'text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card p-6 md:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-3 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
              <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
                SECTION 01 / 08
              </span>
              <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
                POSTGRESQL 18.7 · TALENTRA_V2 · ENTERPRISE L5
              </span>
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
                11/11 MODULES FINALIZED · B1–B59
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
              Executive Overview
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              Production-ready 3NF OLTP + Kimball Star OLAP architecture across 281 live base
              tables, 22,049,045 verified rows, 4,334 enforced constraints, and 100% RESTRICT
              referential integrity.
            </p>
          </div>

          <div className="flex items-center gap-2 border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 font-mono text-[11px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
            <Database className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>LIVE CATALOG SYNCED</span>
          </div>
        </div>
      </section>

      {/* 8 Animated KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const inner = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                  {card.label}
                </span>
                <span className={`inline-block h-1.5 w-1.5 bg-current ${card.accent}`} />
              </div>

              <div className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 md:text-[28px] dark:text-zinc-100">
                {card.renderValue()}
              </div>

              <div className="mt-2 font-mono text-[11px] leading-snug text-slate-500 dark:text-zinc-400">
                {card.sublabel}
              </div>
            </>
          );

          return card.href ? (
            <Link
              key={card.label}
              to={card.href}
              className="bento-card flex flex-col justify-between p-5 transition-colors hover:border-amber-500/60 dark:hover:border-amber-400/60"
            >
              {inner}
            </Link>
          ) : (
            <div
              key={card.label}
              className="bento-card flex flex-col justify-between p-5 transition-colors hover:border-slate-400 dark:hover:border-zinc-600"
            >
              {inner}
            </div>
          );
        })}
      </section>

      {/* 2 Theme-Reactive Recharts Charts */}
      <OverviewCharts />

      {/* Phase 1-4 Module Roadmap Matrix (B1-B59) */}
      <section className="bento-card p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <Layers className="h-3.5 w-3.5" />
              <span>Phase 1–4 Delivery Matrix · B1–B59</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Module Roadmap Matrix
            </h3>
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PHASE_FILTERS.map((phase) => {
              const count =
                phase === 'All'
                  ? ARCHITECTURE_MODULES.length
                  : ARCHITECTURE_MODULES.filter((m) => m.phases.includes(phase)).length;
              const isActive = phaseFilter === phase;

              return (
                <button
                  key={phase}
                  type="button"
                  onClick={() => setPhaseFilter(phase)}
                  className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100'
                  }`}
                >
                  <span>{phase}</span>
                  <span
                    className={`tabular-nums ${
                      isActive
                        ? 'text-slate-300 dark:text-zinc-600'
                        : 'text-slate-400 dark:text-zinc-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Module Bento Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => setSelectedModule(mod)}
              className="group flex flex-col justify-between border border-[#e2e8f0] bg-[#f8fafc] p-4 text-left transition-colors hover:border-slate-900 hover:bg-white dark:border-[#27272a] dark:bg-[#09090b] dark:hover:border-zinc-300 dark:hover:bg-[#111114]"
            >
              <div>
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="border border-[#e2e8f0] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-100">
                      M{String(mod.moduleNumber).padStart(2, '0')}
                    </span>
                    <span className="border border-[#e2e8f0] bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400">
                      {mod.phase}
                    </span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900 dark:text-zinc-500 dark:group-hover:text-zinc-100" />
                </div>

                <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {mod.name}
                </h4>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                  {mod.summary}
                </p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-[#e2e8f0] pt-3 dark:border-[#27272a]">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-slate-500 dark:text-zinc-400">
                    {mod.owner}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="mr-1 inline h-3 w-3" />
                    {mod.liveStatus}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-semibold text-sky-700 dark:text-sky-400">
                    {mod.backlogRange}
                  </span>
                  <span className="tabular-nums text-slate-600 dark:text-zinc-400">
                    {mod.tableCount} tbl · {mod.relationshipCount} rel
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Module Details Drawer */}
      <ModuleDrawer
        module={effectiveSelectedModule}
        onClose={handleCloseModule}
      />
    </div>
  );
}
