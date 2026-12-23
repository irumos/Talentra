import { AlertTriangle, CheckCircle2, CheckSquare, RotateCcw, Square } from 'lucide-react';
import {
  BASE_PRODUCTION_READINESS_SCORE,
  PRODUCTION_READINESS_DIMENSIONS,
  PRODUCTION_ROADMAP_MILESTONES,
} from '../../data/scorecardQaData';

interface ProductionReadinessBreakdownProps {
  checkedIds: Set<string>;
  onToggleMilestone: (id: string) => void;
  onResetMilestones: () => void;
  productionScore: number;
}

function getTenPointTone(score: number) {
  if (score >= 8.5) {
    return {
      text: 'text-emerald-700 dark:text-emerald-400',
      bar: 'bg-emerald-600 dark:bg-emerald-400',
      badge: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    };
  }
  if (score >= 6.5) {
    return {
      text: 'text-amber-700 dark:text-amber-400',
      bar: 'bg-amber-500 dark:bg-amber-400',
      badge: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    };
  }
  return {
    text: 'text-rose-700 dark:text-rose-400',
    bar: 'bg-rose-600 dark:bg-rose-400',
    badge: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  };
}

export function ProductionReadinessBreakdown({
  checkedIds,
  onToggleMilestone,
  onResetMilestones,
  productionScore,
}: ProductionReadinessBreakdownProps) {
  const simulatedBonus = Math.max(0, Number((productionScore - BASE_PRODUCTION_READINESS_SCORE).toFixed(1)));
  const maxPossibleBonus = PRODUCTION_ROADMAP_MILESTONES.reduce((sum, m) => sum + m.delta, 0);
  const progressToTarget = Math.min(100, Math.max(0, (productionScore / 9.5) * 100));

  return (
    <div className="space-y-4">
      {/* 5-Dimension Weighted Breakdown Table */}
      <section className="bento-card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Honest Production Readiness Rubric · 5 Weighted Dimensions
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Why Not 10 / 10 — Breakdown &amp; Open Deductions
            </h3>
          </div>

          <span className="border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-amber-700 dark:text-amber-400">
            Baseline {BASE_PRODUCTION_READINESS_SCORE.toFixed(1)} / 10 · Weight Sum 100%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Dimension</th>
                <th className="px-4 py-3 font-medium">Score / Weight</th>
                <th className="px-4 py-3 font-medium">Passed Strengths</th>
                <th className="px-4 py-3 font-medium">Open Deductions (Why Not 10/10)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
              {PRODUCTION_READINESS_DIMENSIONS.map((row) => {
                const tone = getTenPointTone(row.score);
                return (
                  <tr
                    key={row.id}
                    className="align-top transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/50"
                  >
                    <td className="w-[210px] px-4 py-3.5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        {row.dimension}
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                        Weight: {row.weightPct}%
                      </div>
                    </td>
                    <td className="w-[175px] px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${tone.badge}`}
                        >
                          {row.score.toFixed(1)} / 10
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-zinc-500">
                          {row.weightPct}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                        <div
                          className={`h-full ${tone.bar}`}
                          style={{ width: `${row.score * 10}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{row.passedStrengths}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>{row.deduction}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Path to 9.5 / 10 Roadmap Checkboxes */}
      <section className="bento-card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Interactive Simulator · Real-Time Recalculation
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Path to 9.5 / 10 Production Readiness
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
              Toggle pending engineering milestones to preview their impact on both the headline
              Production Readiness Score and the Radar Chart overlay below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span
              className={`border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                productionScore >= 9.5
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }`}
            >
              {productionScore.toFixed(1)} / 10
              {simulatedBonus > 0 && (
                <span className="ml-1.5 text-[10px] opacity-80">
                  (+{simulatedBonus.toFixed(1)})
                </span>
              )}
            </span>

            {checkedIds.size > 0 && (
              <button
                type="button"
                onClick={onResetMilestones}
                className="inline-flex items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 text-[10px] font-medium text-slate-700 hover:border-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-zinc-300"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Target progress bar toward 9.5 / 10 */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 dark:text-zinc-400">
            <span>
              PROGRESS TO 9.5 / 10 TARGET ({checkedIds.size} of{' '}
              {PRODUCTION_ROADMAP_MILESTONES.length} simulated)
            </span>
            <span className="tabular-nums">
              {progressToTarget.toFixed(0)}% · Max +{maxPossibleBonus.toFixed(1)} pts
            </span>
          </div>
          <div className="h-2 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
            <div
              className={`h-full transition-all duration-300 ${
                productionScore >= 9.5
                  ? 'bg-emerald-600 dark:bg-emerald-400'
                  : 'bg-amber-500 dark:bg-amber-400'
              }`}
              style={{ width: `${progressToTarget}%` }}
            />
          </div>
        </div>

        {/* Milestone Checkboxes */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {PRODUCTION_ROADMAP_MILESTONES.map((ms) => {
            const checked = checkedIds.has(ms.id);
            return (
              <button
                key={ms.id}
                type="button"
                aria-pressed={checked}
                onClick={() => onToggleMilestone(ms.id)}
                className={`flex items-start justify-between gap-3 border p-3.5 text-left transition-colors ${
                  checked
                    ? 'border-emerald-500/50 bg-emerald-500/10 dark:border-emerald-500/40 dark:bg-emerald-500/10'
                    : 'border-[#e2e8f0] bg-[#f8fafc] hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:hover:border-zinc-600'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
                  )}
                  <div>
                    <div
                      className={`text-xs font-medium ${
                        checked
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-slate-900 dark:text-zinc-100'
                      }`}
                    >
                      {ms.label}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                      {ms.detail}
                    </div>
                  </div>
                </div>

                <span
                  className={`shrink-0 border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  +{ms.delta.toFixed(1)}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
