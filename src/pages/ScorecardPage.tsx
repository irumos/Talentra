import { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Search, X } from 'lucide-react';
import { LiveQaSourceBar } from '../components/LiveQaSourceBar';
import { EntityScoreDivisionMatrix } from '../components/scorecard/EntityScoreDivisionMatrix';
import { ScorecardRadarChart } from '../components/scorecard/ScorecardRadarChart';
import { useLiveQa } from '../context/LiveQaContext';
import { getScoreTone } from '../data/liveQaTypes';
import {
  COMPLIANCE_CHECKLIST,
  HEALTH_DIAGNOSTICS,
} from '../data/scorecardQaData';

type StatusFilter = 'All' | 'Passed' | 'Pending';

export function ScorecardPage() {
  const { snapshot } = useLiveQa();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [query, setQuery] = useState('');

  const liveKpis = useMemo(
    () => [
      {
        label: 'Overall Score',
        score: snapshot.scores.overall,
        sub: `${snapshot.passedTests}/${snapshot.totalTests} PASS`,
      },
      {
        label: 'Entity Data Quality',
        score: snapshot.scores.dataQuality,
        sub: 'DQ-001..DQ-120 · 120 checks',
      },
      {
        label: 'Relationship Integrity',
        score: snapshot.scores.relationships,
        sub: 'RI-001..RI-110 · 110 checks',
      },
      {
        label: 'Security & RLS',
        score: snapshot.scores.security,
        sub: 'SEC-001..SEC-075 · 75 checks',
      },
      {
        label: 'Performance',
        score: snapshot.scores.performance,
        sub: 'PERF-001..PERF-065 · 65 checks',
      },
      {
        label: 'Reconciliation',
        score: snapshot.scores.reconciliation,
        sub: 'REC-001..REC-060 · 60 checks',
      },
    ],
    [snapshot],
  );

  const overallTone = getScoreTone(snapshot.scores.overall);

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
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              LIVE QA SCORECARD · qa.test_run
            </span>
            <span className={`border px-2 py-0.5 font-semibold ${overallTone.badge}`}>
              {snapshot.scores.overall.toFixed(2)} / 100 · {overallTone.label.toUpperCase()}
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
            Architecture Score Check
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            Automated <span className="font-mono">qa.test_run</span> scores across{' '}
            {snapshot.totalTests} live database checks, entity-level DQ vs. relationship division
            matrix, health diagnostics, and standards compliance checklist.
          </p>
        </div>

        <LiveQaSourceBar />
      </section>

      {/* 6-Card Live KPI Header from qa.test_run */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {liveKpis.map((kpi) => {
          const tone = getScoreTone(kpi.score);
          return (
            <article key={kpi.label} className="bento-card flex flex-col justify-between p-4">
              <div className="font-mono text-[9px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                {kpi.label}
              </div>
              <div
                className={`mt-2.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${tone.text}`}
              >
                {kpi.score.toFixed(2)}
                <span className="ml-0.5 text-xs font-normal text-slate-400 dark:text-zinc-500">
                  %
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                <div
                  className={`h-full ${tone.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, kpi.score))}%` }}
                />
              </div>
              <div className="mt-1.5 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                {kpi.sub}
              </div>
            </article>
          );
        })}
      </section>

      {/* Overall Live Score Card + 6-Axis Radar Chart */}
      <ScorecardRadarChart />

      {/* Entity Score Division Matrix (New Bento Table) */}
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
