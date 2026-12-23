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
import { useTheme } from '../../context/ThemeContext';
import {
  DUAL_RADAR_AXES,
  PRODUCTION_ROADMAP_MILESTONES,
  STRUCTURAL_VALIDATION_SCORE,
} from '../../data/scorecardQaData';

interface ScorecardRadarChartProps {
  checkedIds: Set<string>;
  productionScore: number;
}

interface ComputedAxis {
  axisKey: string;
  axis: string;
  shortLabel: string;
  structuralScore: number;
  productionScore: number;
  baseProductionScore: number;
  boostApplied: number;
  structuralDetail: string;
  productionGap: string;
}

interface RadarTooltipProps {
  active?: boolean;
  payload?: { payload?: ComputedAxis }[];
}

function RadarTooltip({ active, payload }: RadarTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  const gap = item.structuralScore - item.productionScore;

  return (
    <div className="max-w-xs border border-[#e2e8f0] bg-white px-3 py-2.5 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {item.axis}
      </div>
      <div className="mt-1.5 space-y-1 font-mono text-[11px]">
        <div className="flex items-center justify-between gap-4 text-emerald-700 dark:text-emerald-400">
          <span>Structural Validation</span>
          <span className="font-semibold tabular-nums">
            {item.structuralScore.toFixed(1)} / 100
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-amber-700 dark:text-amber-400">
          <span>Production Readiness</span>
          <span className="font-semibold tabular-nums">
            {(item.productionScore / 10).toFixed(1)} / 10 ({item.productionScore.toFixed(0)})
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-[#e2e8f0] pt-1 text-[10px] text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
          <span>Design ↔ Prod Gap</span>
          <span className="font-semibold tabular-nums">-{gap.toFixed(1)} pts</span>
        </div>
      </div>
      <div className="mt-2 space-y-1 border-t border-[#e2e8f0] pt-1.5 text-[10px] leading-snug text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
        <div>{item.structuralDetail}</div>
        <div className="text-amber-700 dark:text-amber-400">
          {item.boostApplied > 0
            ? `Simulated +${item.boostApplied} pts from checked roadmap milestone(s).`
            : item.productionGap}
        </div>
      </div>
    </div>
  );
}

export function ScorecardRadarChart({
  checkedIds,
  productionScore,
}: ScorecardRadarChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const axes = useMemo<ComputedAxis[]>(() => {
    const boosts = new Map<string, number>();
    for (const ms of PRODUCTION_ROADMAP_MILESTONES) {
      if (checkedIds.has(ms.id)) {
        boosts.set(ms.axisKey, (boosts.get(ms.axisKey) ?? 0) + ms.axisBoost);
      }
    }

    return DUAL_RADAR_AXES.map((a) => {
      const boost = boosts.get(a.axisKey) ?? 0;
      const effectiveProd = Math.min(99, a.productionScore + boost);
      return {
        axisKey: a.axisKey,
        axis: a.axis,
        shortLabel: a.shortLabel,
        structuralScore: a.structuralScore,
        productionScore: effectiveProd,
        baseProductionScore: a.productionScore,
        boostApplied: effectiveProd - a.productionScore,
        structuralDetail: a.structuralDetail,
        productionGap: a.productionGap,
      };
    });
  }, [checkedIds]);

  const colors = isDark
    ? {
        grid: '#27272a',
        tick: '#a1a1aa',
        structural: '#34d399',
        production: '#fbbf24',
      }
    : {
        grid: '#cbd5e1',
        tick: '#475569',
        structural: '#059669',
        production: '#d97706',
      };

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      {/* Left: 6-Axis Side-by-Side Comparison Bars */}
      <article className="bento-card flex flex-col justify-between p-6 lg:col-span-2">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Dual-Score Gap Analysis
            </span>
            <span className="border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-amber-700 dark:text-amber-400">
              -{Math.max(0, STRUCTURAL_VALIDATION_SCORE - productionScore * 10).toFixed(1)} pts gap
            </span>
          </div>

          <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-zinc-100">
            Design Completeness vs. Prod Maturity
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            Solid emerald bars show verified schema design; dashed amber overlay on the radar
            exposes unexecuted drills, load tests, and synthetic tail gaps.
          </p>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-3 font-mono text-[10px]">
            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="inline-block h-0.5 w-4 bg-emerald-600 dark:bg-emerald-400" />
              <span>Structural ({STRUCTURAL_VALIDATION_SCORE.toFixed(1)}/100)</span>
            </div>
            <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <span className="inline-block h-0 w-4 border-t-2 border-dashed border-amber-600 dark:border-amber-400" />
              <span>Prod Readiness ({productionScore.toFixed(1)}/10)</span>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3 border-t border-[#e2e8f0] pt-4 dark:border-[#27272a]">
          {axes.map((item) => (
            <div key={item.axisKey}>
              <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="truncate text-slate-700 dark:text-zinc-300">{item.axis}</span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {item.structuralScore.toFixed(1)}
                  </span>
                  <span className="mx-1 text-slate-400 dark:text-zinc-600">/</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {item.productionScore.toFixed(0)}
                  </span>
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-400"
                    style={{ width: `${item.structuralScore}%` }}
                  />
                </div>
                <div className="h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300 dark:bg-amber-400"
                    style={{ width: `${item.productionScore}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </article>

      {/* Right: Dual-Polygon Radar Chart */}
      <article className="bento-card flex min-w-0 flex-col p-6 lg:col-span-3">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Chart 01 · Dual-Score Overlay
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
              6-Axis Structural vs. Production Radar
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            SCALE 40–100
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
                domain={[40, 100]}
                tick={{
                  fill: colors.tick,
                  fontSize: 9,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
                axisLine={false}
              />
              <Tooltip content={<RadarTooltip />} />
              <Radar
                name="Structural Validation"
                dataKey="structuralScore"
                stroke={colors.structural}
                strokeWidth={2}
                fill={colors.structural}
                fillOpacity={isDark ? 0.18 : 0.14}
              />
              <Radar
                name="Production Readiness"
                dataKey="productionScore"
                stroke={colors.production}
                strokeWidth={2}
                strokeDasharray="5 4"
                fill={colors.production}
                fillOpacity={isDark ? 0.2 : 0.16}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>
  );
}
