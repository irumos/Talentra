import { useMemo } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ShieldCheck } from 'lucide-react';
import { useLiveQa } from '../../context/LiveQaContext';
import { useTheme } from '../../context/ThemeContext';
import { formatRunTimestamp, getScoreTone } from '../../data/liveQaTypes';
import { AnimatedNumber } from '../AnimatedNumber';

interface LiveRadarAxis {
  axis: string;
  shortLabel: string;
  score: number;
  detail: string;
}

interface RadarTooltipProps {
  active?: boolean;
  payload?: { payload?: LiveRadarAxis }[];
}

function RadarTooltip({ active, payload }: RadarTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="max-w-xs border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {item.axis}: {item.score.toFixed(2)} / 100
      </div>
      <div className="mt-1 text-[10px] leading-snug text-slate-500 dark:text-zinc-400">
        {item.detail}
      </div>
    </div>
  );
}

export function ScorecardRadarChart() {
  const { theme } = useTheme();
  const { snapshot } = useLiveQa();
  const isDark = theme === 'dark';

  const axes = useMemo<LiveRadarAxis[]>(() => {
    const byCat = new Map(snapshot.categorySummary.map((c) => [c.category, c]));
    const detailFor = (cat: string, fallback: string) => {
      const s = byCat.get(cat as never);
      if (!s) return fallback;
      return `${s.passed}/${s.total} PASS · ${s.warned} WARN · ${s.failed} FAIL (${s.durationMs.toFixed(1)} ms)`;
    };
    return [
      {
        axis: 'Entity Data Quality',
        shortLabel: 'Data Quality',
        score: snapshot.scores.dataQuality,
        detail: detailFor('Data Quality', 'Row counts, NULL rates, blanks, UTC timestamps, currency pairing.'),
      },
      {
        axis: 'Relationship Integrity',
        shortLabel: 'Relationships',
        score: snapshot.scores.relationships,
        detail: detailFor('Relationships', 'RESTRICT FKs, composite FKs, orphan checks, hierarchy cycles.'),
      },
      {
        axis: 'Constraints & GiST',
        shortLabel: 'Constraints',
        score: snapshot.scores.constraints,
        detail: detailFor('Constraints', 'Validated CHECKs, unique/partial indexes, 15 btree_gist exclusions.'),
      },
      {
        axis: 'Security & RLS',
        shortLabel: 'Security/RLS',
        score: snapshot.scores.security,
        detail: detailFor('Security & RLS', 'Non-superuser roles, RLS policies, append-only enforcement.'),
      },
      {
        axis: 'Performance',
        shortLabel: 'Performance',
        score: snapshot.scores.performance,
        detail: detailFor('Performance', '0 invalid indexes, cache ratio, partitions, EXPLAIN timings.'),
      },
      {
        axis: 'Reconciliation',
        shortLabel: 'Reconcile',
        score: snapshot.scores.reconciliation,
        detail: detailFor('Reconciliation', '5M funnel, 2.0x history, invoice math, analytics parity.'),
      },
    ];
  }, [snapshot]);

  const overallTone = getScoreTone(snapshot.scores.overall);

  const colors = isDark
    ? {
        grid: '#27272a',
        tick: '#a1a1aa',
        stroke: '#34d399',
        fill: '#34d399',
      }
    : {
        grid: '#cbd5e1',
        tick: '#475569',
        stroke: '#059669',
        fill: '#059669',
      };

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      {/* Left: Live Overall Score Card */}
      <article className="bento-card flex flex-col justify-between p-6 lg:col-span-2">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${overallTone.badge}`}
            >
              <ShieldCheck className="h-3 w-3" />
              RUN #{snapshot.runId ?? '—'} · {overallTone.label}
            </span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              {snapshot.totalTests} LIVE TESTS
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-5xl font-semibold tracking-tight text-slate-900 md:text-6xl dark:text-zinc-100">
              <AnimatedNumber
                value={snapshot.scores.overall}
                formatter={(v) => v.toFixed(2)}
              />
            </span>
            <span className="font-mono text-lg text-slate-400 dark:text-zinc-500">
              / 100
            </span>
          </div>

          <p className="mt-2 font-mono text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
            {snapshot.passedTests} PASS · {snapshot.failedTests} FAIL · {snapshot.warnedTests}{' '}
            WARN across {snapshot.entityCount} scored entities ({formatRunTimestamp(snapshot.completedAt)}).
          </p>
        </div>

        {/* 6 Live Pillar Progress Bars */}
        <div className="mt-6 space-y-2.5 border-t border-[#e2e8f0] pt-4 dark:border-[#27272a]">
          {axes.map((item) => {
            const tone = getScoreTone(item.score);
            return (
              <div key={item.axis}>
                <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-slate-600 dark:text-zinc-300">{item.axis}</span>
                  <span className={`font-semibold tabular-nums ${tone.text}`}>
                    {item.score.toFixed(2)}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                  <div
                    className={`h-full transition-all ${tone.bar}`}
                    style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </article>

      {/* Right: 6-Axis Radar Chart */}
      <article className="bento-card flex min-w-0 flex-col p-6 lg:col-span-3">
        <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Chart 01 · Live qa.test_run Profile
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
              6-Axis Automated QA Radar
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            SCALE 80–100
          </span>
        </div>

        <div className="h-[340px] w-full min-w-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={axes} cx="50%" cy="50%" outerRadius="72%">
              <PolarGrid stroke={colors.grid} />
              <PolarAngleAxis
                dataKey="shortLabel"
                tick={{
                  fill: colors.tick,
                  fontSize: 11,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[80, 100]}
                tick={{
                  fill: colors.tick,
                  fontSize: 9,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
                axisLine={false}
              />
              <Tooltip content={<RadarTooltip />} />
              <Radar
                name="Score"
                dataKey="score"
                stroke={colors.stroke}
                strokeWidth={2}
                fill={colors.fill}
                fillOpacity={isDark ? 0.22 : 0.16}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>
  );
}
