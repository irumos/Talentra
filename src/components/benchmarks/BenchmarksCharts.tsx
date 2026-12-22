import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Gauge, Zap } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  BENCHMARK_CARDS,
  INDEX_DISTRIBUTION,
} from '../../data/scorecardQaData';
import { INDEX_METRICS } from '../../data/talentraMetrics';

interface GenericTooltipProps {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string; payload?: { detail?: string; share?: string } }[];
  label?: string;
}

function TimingTooltip({ active, payload, label }: GenericTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {label}
      </div>
      <div className="mt-1 space-y-1 font-mono text-[11px] tabular-nums">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
              <span
                className="inline-block h-2 w-2"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-slate-900 dark:text-zinc-100">
              {Number(entry.value).toFixed(3)} ms
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IndexTooltip({ active, payload }: GenericTooltipProps) {
  if (!active || !payload || !payload[0]) return null;
  const entry = payload[0];
  return (
    <div className="border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        <span
          className="inline-block h-2 w-2"
          style={{ backgroundColor: entry.color }}
        />
        {entry.name}
      </div>
      <div className="mt-1 font-mono text-xs tabular-nums text-slate-700 dark:text-zinc-300">
        {entry.value} indexes ({entry.payload?.share})
      </div>
      {entry.payload?.detail && (
        <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
          {entry.payload.detail}
        </div>
      )}
    </div>
  );
}

export function BenchmarksCharts() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const palette = isDark
    ? {
        grid: '#27272a',
        axis: '#a1a1aa',
        label: '#f4f4f5',
        border: '#111114',
        plan: '#a78bfa',
        exec: '#38bdf8',
        idx: ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa'],
      }
    : {
        grid: '#e2e8f0',
        axis: '#475569',
        label: '#0f172a',
        border: '#ffffff',
        plan: '#7c3aed',
        exec: '#0284c7',
        idx: ['#0284c7', '#059669', '#d97706', '#7c3aed'],
      };

  const timingChartData = BENCHMARK_CARDS.map((b) => ({
    name: `${b.code} (${b.code === 'Q6.1' ? 'GIN 1M' : 'B-Tree 5M'})`,
    Planning: b.planMs,
    Execution: b.execMs,
  }));

  return (
    <div className="space-y-4">
      {/* Live EXPLAIN (ANALYZE, BUFFERS) Cards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {BENCHMARK_CARDS.map((bench) => (
          <article key={bench.id} className="bento-card flex flex-col justify-between p-5">
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-400">
                  {bench.code === 'Q6.2' ? (
                    <Zap className="h-3 w-3" />
                  ) : (
                    <Gauge className="h-3 w-3" />
                  )}
                  {bench.code} · LIVE EXPLAIN ANALYZE
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
                  {bench.scanOperator}
                </span>
              </div>

              <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                {bench.title}
              </h3>
              <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                {bench.target}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#27272a] dark:bg-[#09090b]">
                  <div className="font-mono text-[9px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                    Planning Time
                  </div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-violet-700 dark:text-violet-400">
                    {bench.planMs.toFixed(3)} ms
                  </div>
                </div>
                <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#27272a] dark:bg-[#09090b]">
                  <div className="font-mono text-[9px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                    Execution Time
                  </div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                    {bench.execMs.toFixed(3)} ms
                  </div>
                </div>
                <div className="col-span-2 border border-[#e2e8f0] bg-[#f8fafc] p-3 sm:col-span-1 dark:border-[#27272a] dark:bg-[#09090b]">
                  <div className="font-mono text-[9px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                    {bench.warmHitMs !== undefined ? 'Warm Hit' : 'Client RTT'}
                  </div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {(bench.warmHitMs ?? bench.clientMs).toFixed(bench.warmHitMs !== undefined ? 2 : 3)} ms
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-[#e2e8f0] pt-3 dark:border-[#27272a]">
              <code className="block truncate font-mono text-[10px] text-slate-500 dark:text-zinc-500">
                INDEX: {bench.indexUsed}
              </code>
              <p className="mt-1 text-[11px] text-slate-600 dark:text-zinc-400">
                {bench.note}
              </p>
            </div>
          </article>
        ))}
      </section>

      {/* Grouped Bar Chart + Index Distribution Doughnut */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Grouped Bar Chart */}
        <article className="bento-card flex min-w-0 flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Chart 01 · Latency Comparison
              </div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Planning vs. Execution Time (ms)
              </h3>
            </div>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              LOWER IS BETTER
            </span>
          </div>

          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={timingChartData}
                margin={{ top: 24, right: 20, left: -6, bottom: 8 }}
              >
                <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: palette.grid }}
                  tickLine={false}
                />
                <YAxis
                  unit="ms"
                  domain={[0, 56]}
                  tick={{ fill: palette.axis, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                  content={<TimingTooltip />}
                />
                <Legend
                  wrapperStyle={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="Planning" fill={palette.plan} radius={[0, 0, 0, 0]} maxBarSize={54}>
                  <LabelList
                    dataKey="Planning"
                    position="top"
                    formatter={(v: unknown) => `${Number(v).toFixed(3)}`}
                    style={{
                      fill: palette.label,
                      fontSize: 10,
                      fontFamily: 'JetBrains Mono, monospace',
                    }}
                  />
                </Bar>
                <Bar dataKey="Execution" fill={palette.exec} radius={[0, 0, 0, 0]} maxBarSize={54}>
                  <LabelList
                    dataKey="Execution"
                    position="top"
                    formatter={(v: unknown) => `${Number(v).toFixed(3)}`}
                    style={{
                      fill: palette.label,
                      fontSize: 10,
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 600,
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Index Distribution Doughnut */}
        <article className="bento-card flex min-w-0 flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Chart 02 · Access Methods
              </div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Index Distribution Doughnut
              </h3>
            </div>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              {INDEX_METRICS.invalidIndexes} INVALID
            </span>
          </div>

          <div className="relative h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[...INDEX_DISTRIBUTION]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={96}
                  paddingAngle={2}
                  stroke={palette.border}
                  strokeWidth={2}
                >
                  {INDEX_DISTRIBUTION.map((entry, idx) => (
                    <Cell key={entry.name} fill={palette.idx[idx % palette.idx.length]} />
                  ))}
                </Pie>
                <Tooltip content={<IndexTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-zinc-100">
                {INDEX_METRICS.total}
              </span>
              <span className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                INDEXES
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#e2e8f0] pt-3 sm:grid-cols-4 dark:border-[#27272a]">
            {INDEX_DISTRIBUTION.map((item, idx) => (
              <div
                key={item.name}
                className="border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2 dark:border-[#27272a] dark:bg-[#09090b]"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 shrink-0"
                    style={{ backgroundColor: palette.idx[idx % palette.idx.length] }}
                  />
                  <span className="truncate font-mono text-[9px] text-slate-500 uppercase dark:text-zinc-400">
                    {item.name}
                  </span>
                </div>
                <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                    {item.value}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500">
                    {item.share}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
