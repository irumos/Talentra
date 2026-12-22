import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  TOP_JOB_HIGHLIGHT,
  ZIPF_PERCENTILES,
  type ZipfPercentilePoint,
} from '../../data/scaleData';

interface ZipfTooltipProps {
  active?: boolean;
  payload?: { payload?: ZipfPercentilePoint }[];
}

function ZipfTooltip({ active, payload }: ZipfTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const pt = payload[0].payload;

  return (
    <div className="border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {pt.label}: {pt.value.toLocaleString('en-US')} applications
      </div>
      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
        {pt.description}
      </div>
    </div>
  );
}

export function ZipfPopularityChart() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const colors = isDark
    ? {
        default: '#52525b',
        median: '#34d399',
        avg: '#38bdf8',
        p95: '#a78bfa',
        max: '#fbbf24',
        grid: '#27272a',
        axis: '#a1a1aa',
        label: '#f4f4f5',
      }
    : {
        default: '#94a3b8',
        median: '#059669',
        avg: '#0284c7',
        p95: '#7c3aed',
        max: '#d97706',
        grid: '#e2e8f0',
        axis: '#475569',
        label: '#0f172a',
      };

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Left: Log-Scale Zipf Distribution Chart */}
      <article className="bento-card flex min-w-0 flex-col p-5 md:p-6 lg:col-span-2">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Chart 03 · Heavy-Tail Demand Spread
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Zipf Job Popularity Distribution ({TOP_JOB_HIGHLIGHT.totalJobs.toLocaleString('en-US')} Jobs)
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            LOG₁₀ Y-AXIS
          </span>
        </div>

        <div className="h-[300px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={[...ZIPF_PERCENTILES]}
              margin={{ top: 22, right: 16, left: -6, bottom: 8 }}
            >
              <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: colors.axis, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: colors.grid }}
                tickLine={false}
              />
              <YAxis
                scale="log"
                domain={[1, 25_000]}
                ticks={[1, 10, 100, 1_000, 10_000]}
                tickFormatter={(v: number) =>
                  v >= 1_000 ? `${v / 1_000}K` : String(v)
                }
                tick={{ fill: colors.axis, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={false}
                tickLine={false}
                allowDataOverflow
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                content={<ZipfTooltip />}
              />
              <Bar dataKey="value" radius={[0, 0, 0, 0]} maxBarSize={44}>
                {ZIPF_PERCENTILES.map((entry) => (
                  <Cell key={entry.label} fill={colors[entry.highlight]} />
                ))}
                <LabelList
                  dataKey="value"
                  position="top"
                  formatter={(v: unknown) => {
                    const num = Number(v);
                    return Number.isInteger(num)
                      ? num.toLocaleString('en-US')
                      : num.toFixed(1);
                  }}
                  style={{
                    fill: colors.label,
                    fontSize: 9,
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 600,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Key Quantiles Strip */}
        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#e2e8f0] pt-3 font-mono text-[10px] dark:border-[#27272a]">
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-1 text-slate-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
            min: <strong>{TOP_JOB_HIGHLIGHT.minApps}</strong>
          </span>
          <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-700 dark:text-emerald-400">
            median p50: <strong>{TOP_JOB_HIGHLIGHT.medianApps}</strong>
          </span>
          <span className="border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-sky-700 dark:text-sky-400">
            avg: <strong>{TOP_JOB_HIGHLIGHT.avgApps}</strong>
          </span>
          <span className="border border-violet-500/40 bg-violet-500/10 px-2 py-1 text-violet-700 dark:text-violet-400">
            p95: <strong>{TOP_JOB_HIGHLIGHT.p95Apps}</strong>
          </span>
          <span className="border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-400">
            max: <strong>{TOP_JOB_HIGHLIGHT.maxApps.toLocaleString('en-US')}</strong>
          </span>
        </div>
      </article>

      {/* Right: #1 Job Highlight Card */}
      <aside className="bento-card flex flex-col justify-between p-5 md:p-6">
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-amber-700 uppercase dark:text-amber-400">
              <Award className="h-3 w-3" />
              #1 Most Applied Job
            </span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              LIVE DB
            </span>
          </div>

          <h4 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            {TOP_JOB_HIGHLIGHT.title}
          </h4>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-zinc-400">
            {TOP_JOB_HIGHLIGHT.company}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3.5 dark:border-[#27272a] dark:bg-[#09090b]">
              <div className="font-mono text-[9px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Applications
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {TOP_JOB_HIGHLIGHT.applications.toLocaleString('en-US')}
              </div>
            </div>

            <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3.5 dark:border-[#27272a] dark:bg-[#09090b]">
              <div className="font-mono text-[9px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Hires
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {TOP_JOB_HIGHLIGHT.hires}
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-2 border-t border-[#e2e8f0] pt-3 font-mono text-[11px] dark:border-[#27272a]">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-zinc-500">Hire Conversion</span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                {TOP_JOB_HIGHLIGHT.hireRatePct.toFixed(2)}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-zinc-500">Demand vs Mean (39.35)</span>
              <span className="font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                {TOP_JOB_HIGHLIGHT.skewVsAvg}×
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-zinc-500">Demand vs Median (18)</span>
              <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {TOP_JOB_HIGHLIGHT.skewVsMedian}×
              </span>
            </div>
          </div>
        </div>

        <p className="mt-4 border-t border-[#e2e8f0] pt-3 text-[11px] leading-relaxed text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
          Composite B-Tree indexing (<span className="font-mono">job_requirement_id, status_code, applied_at</span>)
          prevents hot-job skew from degrading recruiter pipeline pagination.
        </p>
      </aside>
    </section>
  );
}
