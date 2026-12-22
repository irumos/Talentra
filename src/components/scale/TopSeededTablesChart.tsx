import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HardDrive } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import {
  STORAGE_SUMMARY,
  TOP_18_SEEDED_TABLES,
  TOP_5_STORAGE_TABLES,
  type ScaleTableMetric,
} from '../../data/scaleData';

function formatAxisTick(value: number): string {
  if (value >= 1_000_000) return `${value / 1_000_000}M`;
  if (value >= 1_000) return `${value / 1_000}K`;
  return String(value);
}

interface TableTooltipProps {
  active?: boolean;
  payload?: { payload?: ScaleTableMetric }[];
}

function TableTooltip({ active, payload }: TableTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="border border-[#e2e8f0] bg-white px-3 py-2.5 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {item.schema}.{item.tableName}
      </div>
      <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
        {item.module}
      </div>
      <div className="mt-2 space-y-1 border-t border-[#e2e8f0] pt-2 font-mono text-[11px] tabular-nums dark:border-[#27272a]">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-zinc-500">Rows</span>
          <span className="font-semibold text-slate-900 dark:text-zinc-100">
            {item.rowCount.toLocaleString('en-US')}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-zinc-500">Total Size</span>
          <span className="text-slate-800 dark:text-zinc-200">
            {item.totalMb.toLocaleString('en-US', { minimumFractionDigits: 2 })} MB
          </span>
        </div>
        <div className="flex justify-between gap-4 text-[10px]">
          <span className="text-slate-500 dark:text-zinc-500">Heap / Index</span>
          <span className="text-slate-600 dark:text-zinc-400">
            {item.heapMb.toFixed(1)} / {item.indexMb.toFixed(1)} MB
          </span>
        </div>
      </div>
    </div>
  );
}

export function TopSeededTablesChart() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const palette = isDark
    ? {
        grid: '#27272a',
        axis: '#a1a1aa',
        top5: '#38bdf8',
        mid: '#34d399',
        lookup: '#71717a',
        hover: 'rgba(255,255,255,0.04)',
      }
    : {
        grid: '#e2e8f0',
        axis: '#475569',
        top5: '#0284c7',
        mid: '#059669',
        lookup: '#64748b',
        hover: 'rgba(15,23,42,0.04)',
      };

  return (
    <section className="bento-card p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
        <div>
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            Chart 01 · Logarithmic Distribution
          </div>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
            Top 18 Seeded Tables (Log Scale)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2" style={{ backgroundColor: palette.top5 }} />
            Top 5 by Size (82.6%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2" style={{ backgroundColor: palette.mid }} />
            OLTP / OLAP
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2" style={{ backgroundColor: palette.lookup }} />
            Master Lookups
          </span>
        </div>
      </div>

      {/* Horizontal Log-Scale Bar Chart */}
      <div className="h-[560px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={[...TOP_18_SEEDED_TABLES]}
            layout="vertical"
            margin={{ top: 4, right: 24, left: 10, bottom: 8 }}
          >
            <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              scale="log"
              domain={[10_000, 15_000_000]}
              ticks={[10_000, 100_000, 1_000_000, 10_000_000]}
              tickFormatter={formatAxisTick}
              tick={{ fill: palette.axis, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: palette.grid }}
              tickLine={false}
              allowDataOverflow
            />
            <YAxis
              type="category"
              dataKey="tableName"
              width={195}
              tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={{ fill: palette.hover }} content={<TableTooltip />} />
            <Bar dataKey="rowCount" radius={[0, 0, 0, 0]} maxBarSize={20}>
              {TOP_18_SEEDED_TABLES.map((entry) => {
                const fill = entry.isTop5Size
                  ? palette.top5
                  : entry.module === 'Master Data'
                    ? palette.lookup
                    : palette.mid;
                return <Cell key={entry.tableName} fill={fill} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top 5 Storage Callout Strip */}
      <div className="mt-5 border-t border-[#e2e8f0] pt-4 dark:border-[#27272a]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
            <HardDrive className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>
              Storage Concentration: {STORAGE_SUMMARY.top5TotalMb.toLocaleString('en-US')} MB in Top 5 Tables ={' '}
              <span className="text-sky-700 dark:text-sky-400">{STORAGE_SUMMARY.top5SharePct}%</span> of{' '}
              {STORAGE_SUMMARY.dbTotalMb.toLocaleString('en-US')} MB
            </span>
          </div>
          <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
            Remaining 268 tables: {STORAGE_SUMMARY.remainingMb} MB (17.4%)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {TOP_5_STORAGE_TABLES.map((tbl) => {
            const sharePct = ((tbl.totalMb / STORAGE_SUMMARY.dbTotalMb) * 100).toFixed(1);
            return (
              <Link
                key={tbl.tableName}
                to={`/entities?table=${encodeURIComponent(tbl.tableName)}`}
                className="group border border-[#e2e8f0] bg-[#f8fafc] p-3 transition-colors hover:border-sky-500 dark:border-[#27272a] dark:bg-[#09090b] dark:hover:border-sky-400"
              >
                <div className="truncate font-mono text-[11px] font-semibold text-slate-900 group-hover:text-sky-700 dark:text-zinc-100 dark:group-hover:text-sky-400">
                  {tbl.tableName}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                    {tbl.totalMb.toFixed(0)} MB
                  </span>
                  <span className="text-[10px] text-sky-700 dark:text-sky-400">
                    {sharePct}%
                  </span>
                </div>
                <div className="mt-1 font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
                  {tbl.heapMb.toFixed(0)} heap · {tbl.indexMb.toFixed(0)} idx
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
