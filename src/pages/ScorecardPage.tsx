import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, Search, ShieldCheck, X } from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { LiveQaSourceBar } from '../components/LiveQaSourceBar';
import { EntityScoreDivisionMatrix } from '../components/scorecard/EntityScoreDivisionMatrix';
import { ProductionReadinessBreakdown } from '../components/scorecard/ProductionReadinessBreakdown';
import { ScorecardRadarChart } from '../components/scorecard/ScorecardRadarChart';
import {
  BASE_PRODUCTION_READINESS_SCORE,
  COMPLIANCE_CHECKLIST,
  HEALTH_DIAGNOSTICS,
  PRODUCTION_ROADMAP_MILESTONES,
  STRUCTURAL_VALIDATION_SCORE,
} from '../data/scorecardQaData';

type StatusFilter = 'All' | 'Passed' | 'Pending';

export function ScorecardPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [query, setQuery] = useState('');
  const [checkedMilestoneIds, setCheckedMilestoneIds] = useState<Set<string>>(() => new Set());

  const productionScore = useMemo(() => {
    let bonus = 0;
    for (const ms of PRODUCTION_ROADMAP_MILESTONES) {
      if (checkedMilestoneIds.has(ms.id)) bonus += ms.delta;
    }
    return Math.min(10, Number((BASE_PRODUCTION_READINESS_SCORE + bonus).toFixed(1)));
  }, [checkedMilestoneIds]);

  const simulatedBonus = Math.max(
    0,
    Number((productionScore - BASE_PRODUCTION_READINESS_SCORE).toFixed(1)),
  );

  const toggleMilestone = (id: string) => {
    setCheckedMilestoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetMilestones = () => {
    setCheckedMilestoneIds(new Set());
  };

  const passedCount = useMemo(
    () => COMPLIANCE_CHECKLIST.filter((i) => i.status === 'Passed').length,
    [],
  );
  const pendingCount = COMPLIANCE_CHECKLIST.length - passedCount;

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return COMPLIANCE_CHECKLIST.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!trimmed) return true;
      return (
        item.requirement.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed) ||
        item.evidence.toLowerCase().includes(trimmed)
      );
    });
  }, [statusFilter, query]);

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card space-y-4 p-6">
        <div className="max-w-3xl">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
            <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
              SECTION 04 / 08
            </span>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
              {STRUCTURAL_VALIDATION_SCORE.toFixed(1)} / 100 STRUCTURAL
            </span>
            <span
              className={`border px-2 py-0.5 font-semibold ${
                productionScore >= 9.5
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }`}
            >
              {productionScore.toFixed(1)} / 10 PROD READINESS
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
            Architecture Score Check
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            Dual-score engineering evaluation separating verified schema &amp; constraint design
            from real-world production readiness — no inflated 100/100 scores.
          </p>
        </div>

        <LiveQaSourceBar />
      </section>

      {/* 1. Top Dual-Score Hero Split (Two Side-by-Side Cards) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card A — Structural & Design Validation */}
        <article className="bento-card flex flex-col justify-between p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Card A · Structural &amp; Design Validation
              </span>
              <span className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                Verified
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono text-5xl font-semibold tracking-tight tabular-nums text-emerald-700 md:text-6xl dark:text-emerald-400">
                <AnimatedNumber
                  value={STRUCTURAL_VALIDATION_SCORE}
                  formatter={(v) => v.toFixed(1)}
                />
              </span>
              <span className="font-mono text-lg text-slate-400 dark:text-zinc-500">/ 100</span>
            </div>

            <p className="mt-2 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              Design &amp; constraint rules verified on PostgreSQL 18.7 (Neon).
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              130/130 live checks passed across 281 tables, 897 RESTRICT FKs, 578 CHECKs, 15{' '}
              <span className="font-mono">btree_gist</span> exclusions, 77 RLS tables / 159
              policies, 0 invalid indexes, 0 disabled triggers.
            </p>
          </div>

          <div className="mt-5">
            <div className="h-2 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-400"
                style={{ width: `${STRUCTURAL_VALIDATION_SCORE}%` }}
              />
            </div>
          </div>
        </article>

        {/* Card B — Production Readiness Score */}
        <article className="bento-card flex flex-col justify-between p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Card B · Production Readiness Score
              </span>
              <span
                className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${
                  productionScore >= 9.5
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                }`}
              >
                <AlertTriangle className="h-3 w-3" />
                {simulatedBonus > 0
                  ? `Simulated +${simulatedBonus.toFixed(1)}`
                  : 'Honest Rubric'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span
                className={`font-mono text-5xl font-semibold tracking-tight tabular-nums md:text-6xl ${
                  productionScore >= 9.5
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {productionScore.toFixed(1)}
              </span>
              <span className="font-mono text-lg text-slate-400 dark:text-zinc-500">/ 10</span>
            </div>

            <p className="mt-2 font-mono text-[11px] font-medium text-amber-700 dark:text-amber-400">
              Honest rubric — deducts points for unexecuted production drills, synthetic tail
              data, and load-test gaps.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              Baseline <span className="font-mono font-semibold">7.2 / 10</span> reflecting real
              engineering gaps before full production sign-off. Toggle pending milestones below to
              simulate the path to <span className="font-mono font-semibold">9.5 / 10</span>.
            </p>
          </div>

          <div className="mt-5">
            <div className="h-2 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
              <div
                className={`h-full transition-all duration-300 ${
                  productionScore >= 9.5
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-amber-500 dark:bg-amber-400'
                }`}
                style={{ width: `${productionScore * 10}%` }}
              />
            </div>
          </div>
        </article>
      </section>

      {/* 2 & 3. 5-Dimension Breakdown Table + Interactive Path to 9.5 / 10 Checkboxes */}
      <ProductionReadinessBreakdown
        checkedIds={checkedMilestoneIds}
        onToggleMilestone={toggleMilestone}
        onResetMilestones={resetMilestones}
        productionScore={productionScore}
      />

      {/* 4. Dual-Polygon Radar Chart */}
      <ScorecardRadarChart
        checkedIds={checkedMilestoneIds}
        productionScore={productionScore}
      />

      {/* Entity Score Division Matrix */}
      <EntityScoreDivisionMatrix />

      {/* Live Health Diagnostics Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {HEALTH_DIAGNOSTICS.map((diag) => (
          <article key={diag.id} className="bento-card flex flex-col justify-between p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                {diag.label}
              </span>
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
              {diag.metric}
            </div>
            <div className="mt-1.5 font-mono text-[10px] leading-snug text-slate-500 dark:text-zinc-400">
              {diag.detail}
            </div>
          </article>
        ))}
      </section>

      {/* Interactive Compliance Checklist */}
      <section className="bento-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Standards Enforcement
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Interactive Compliance Checklist
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter checklist…"
                className="h-8 w-44 border border-[#e2e8f0] bg-[#f8fafc] pr-7 pl-8 font-mono text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:w-52 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {(
              [
                { key: 'All', count: COMPLIANCE_CHECKLIST.length },
                { key: 'Passed', count: passedCount },
                { key: 'Pending', count: pendingCount },
              ] as const
            ).map((btn) => {
              const active = statusFilter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setStatusFilter(btn.key)}
                  className={`border px-2.5 py-1.5 font-mono text-[10px] font-medium transition-colors ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  {btn.key} <span className="opacity-65 tabular-nums">{btn.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
          {filteredItems.length === 0 ? (
            <div className="px-5 py-10 text-center font-mono text-xs text-slate-500 dark:text-zinc-500">
              No compliance items match your current filter.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isPassed = item.status === 'Passed';
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/50"
                >
                  <div className="min-w-[240px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-[#e2e8f0] bg-[#f8fafc] px-1.5 py-0.5 font-mono text-[9px] font-medium text-slate-600 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
                        {item.category}
                      </span>
                      <span className="text-xs font-medium text-slate-900 dark:text-zinc-100">
                        {item.requirement}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                      {item.evidence}
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      isPassed
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {isPassed ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock3 className="h-3 w-3" />
                    )}
                    {item.status}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
