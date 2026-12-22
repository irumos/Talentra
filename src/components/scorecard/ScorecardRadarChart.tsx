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
import { useTheme } from '../../context/ThemeContext';
import {
  OVERALL_SCORE,
  RADAR_AXES,
  type ScoreAxis,
} from '../../data/scorecardQaData';
import { AnimatedNumber } from '../AnimatedNumber';

interface RadarTooltipProps {
  active?: boolean;
  payload?: { payload?: ScoreAxis }[];
}

function RadarTooltip({ active, payload }: RadarTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="max-w-xs border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {item.axis}: {item.score.toFixed(1)} / 100
      </div>
      <div className="mt-1 text-[10px] leading-snug text-slate-500 dark:text-zinc-400">
        {item.detail}
      </div>
    </div>
  );
}

export function ScorecardRadarChart() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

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
      {/* Left: 98.7 / 100 Overall Score Card */}
      <article className="bento-card flex flex-col justify-between p-6 lg:col-span-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3" />
              Enterprise L5
            </span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              6-AXIS COMPOSITE
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-5xl font-semibold tracking-tight text-slate-900 md:text-6xl dark:text-zinc-100">
              <AnimatedNumber
                value={OVERALL_SCORE}
                formatter={(v) => v.toFixed(1)}
              />
            </span>
            <span className="font-mono text-lg text-slate-400 dark:text-zinc-500">
              / 100
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            Production-ready 3NF OLTP + Kimball Star OLAP architecture validated across
            281 live base tables, 4,334 constraints, and 130 automated assertions.
          </p>
        </div>

        {/* 6 Axis Progress Bars */}
        <div className="mt-6 space-y-2.5 border-t border-[#e2e8f0] pt-4 dark:border-[#27272a]">
          {RADAR_AXES.map((item) => (
            <div key={item.axis}>
              <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                <span className="text-slate-600 dark:text-zinc-300">{item.axis}</span>
                <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {item.score.toFixed(1)}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                <div
                  className="h-full bg-emerald-600 dark:bg-emerald-400"
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </article>

      {/* Right: 6-Axis Radar Chart */}
      <article className="bento-card flex min-w-0 flex-col p-6 lg:col-span-3">
        <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Chart 01 · Maturity Profile
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
              6-Axis Architecture Radar
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            SCALE 85–100
          </span>
        </div>

        <div className="h-[340px] w-full min-w-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={[...RADAR_AXES]} cx="50%" cy="50%" outerRadius="72%">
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
                domain={[85, 100]}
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
