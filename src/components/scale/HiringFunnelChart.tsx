import { useMemo, useState } from 'react';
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
import { useTheme } from '../../context/ThemeContext';
import {
  HIRING_FUNNEL_STAGES,
  type FunnelStageDetail,
} from '../../data/scaleData';

type FunnelSort = 'volume' | 'pipeline';

interface FunnelTooltipProps {
  active?: boolean;
  payload?: { payload?: FunnelStageDetail }[];
}

function FunnelTooltip({ active, payload }: FunnelTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const stage = payload[0].payload;

  return (
    <div className="border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {stage.status}
      </div>
      <div className="mt-1 font-mono text-xs tabular-nums text-slate-700 dark:text-zinc-300">
        {stage.count.toLocaleString('en-US')} ({stage.sharePct.toFixed(2)}%)
      </div>
      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
        {stage.note}
      </div>
    </div>
  );
}

export function HiringFunnelChart() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [sortMode, setSortMode] = useState<FunnelSort>('volume');

  const stageColors: Record<FunnelStageDetail['status'], string> = isDark
    ? {
        APPLIED: '#38bdf8',
        REJECTED: '#f43f5e',
        SHORTLISTED: '#a78bfa',
        INTERVIEWED: '#fbbf24',
        OFFERED: '#2dd4bf',
        HIRED: '#34d399',
      }
    : {
        APPLIED: '#0284c7',
        REJECTED: '#e11d48',
        SHORTLISTED: '#7c3aed',
        INTERVIEWED: '#d97706',
        OFFERED: '#0d9488',
        HIRED: '#059669',
      };

  const chartData = useMemo(() => {
    const copy = [...HIRING_FUNNEL_STAGES];
    copy.sort((a, b) =>
      sortMode === 'volume'
        ? a.volumeOrder - b.volumeOrder
        : a.pipelineOrder - b.pipelineOrder,
    );
    return copy.map((s) => ({
      ...s,
      pctLabel: `${s.sharePct.toFixed(2)}%`,
    }));
  }, [sortMode]);

  return (
    <section className="bento-card p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
        <div>
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            Chart 02 · Conversion Pipeline
          </div>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
            5M Hiring Funnel Visualization
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { key: 'volume', label: 'Volume Order' },
              { key: 'pipeline', label: 'Pipeline Order' },
            ] as const
          ).map((btn) => {
            const active = sortMode === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => setSortMode(btn.key)}
                className={`border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-[290px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 64, left: 10, bottom: 4 }}
          >
            <CartesianGrid
              stroke={isDark ? '#27272a' : '#e2e8f0'}
              strokeDasharray="3 3"
              horizontal={false}
            />
            <XAxis
              type="number"
              domain={[0, 2_500_000]}
              tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(1)}M`}
              tick={{
                fill: isDark ? '#a1a1aa' : '#475569',
                fontSize: 10,
                fontFamily: 'JetBrains Mono, monospace',
              }}
              axisLine={{ stroke: isDark ? '#27272a' : '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="status"
              width={110}
              tick={{
                fill: isDark ? '#e4e4e7' : '#0f172a',
                fontSize: 11,
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 600,
              }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
              content={<FunnelTooltip />}
            />
            <Bar dataKey="count" radius={[0, 0, 0, 0]} maxBarSize={30}>
              {chartData.map((entry) => (
                <Cell key={entry.status} fill={stageColors[entry.status]} />
              ))}
              <LabelList
                dataKey="pctLabel"
                position="right"
                style={{
                  fill: isDark ? '#f4f4f5' : '#0f172a',
                  fontSize: 11,
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 600,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 6-Stage Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#e2e8f0] pt-4 sm:grid-cols-3 lg:grid-cols-6 dark:border-[#27272a]">
        {chartData.map((stage) => (
          <div
            key={stage.status}
            className="border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#27272a] dark:bg-[#09090b]"
          >
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 shrink-0"
                style={{ backgroundColor: stageColors[stage.status] }}
              />
              <span className="truncate font-mono text-[10px] font-semibold text-slate-600 dark:text-zinc-400">
                {stage.status}
              </span>
            </div>
            <div className="mt-1.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
              {stage.sharePct.toFixed(2)}%
            </div>
            <div className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
              {stage.count.toLocaleString('en-US')}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
        <span>
          OFFER → HIRE CONVERSION:{' '}
          <strong className="text-emerald-700 dark:text-emerald-400">79.8%</strong>{' '}
          (199,932 / 250,571)
        </span>
        <span>
          BACKED BY:{' '}
          <strong className="text-slate-900 dark:text-zinc-100">9,950,226</strong>{' '}
          application_status_history rows
        </span>
      </div>
    </section>
  );
}
