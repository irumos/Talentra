import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { CONSTRAINT_METRICS, INVENTORY_METRICS } from '../../data/talentraMetrics';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: {
    name: string;
    value: number;
    share?: string;
    detail?: string;
    color?: string;
  };
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="border border-[#e2e8f0] bg-white px-3 py-2 shadow-lg dark:border-[#27272a] dark:bg-[#111114]">
      <div className="flex items-center gap-2">
        {item.color && (
          <span
            className="inline-block h-2 w-2 shrink-0"
            style={{ backgroundColor: item.color }}
          />
        )}
        <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-zinc-100">
          {item.name}
        </span>
      </div>
      <div className="mt-1 font-mono text-xs tabular-nums text-slate-700 dark:text-zinc-300">
        {item.value.toLocaleString('en-US')}
        {item.share ? ` (${item.share})` : ''}
      </div>
      {item.detail && (
        <div className="mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400">
          {item.detail}
        </div>
      )}
    </div>
  );
}

export function OverviewCharts() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const palette = isDark
    ? {
        grid: '#27272a',
        axis: '#71717a',
        label: '#e4e4e7',
        border: '#111114',
        oltp: '#38bdf8', // sky-400
        lookups: '#34d399', // emerald-400
        analytics: '#a78bfa', // violet-400
        partitions: '#fbbf24', // amber-400
        fk: '#38bdf8',
        check: '#34d399',
        unique: '#a78bfa',
        gist: '#fbbf24',
      }
    : {
        grid: '#e2e8f0',
        axis: '#475569',
        label: '#0f172a',
        border: '#ffffff',
        oltp: '#0284c7', // sky-600
        lookups: '#059669', // emerald-600
        analytics: '#7c3aed', // violet-600
        partitions: '#d97706', // amber-600
        fk: '#0284c7',
        check: '#059669',
        unique: '#7c3aed',
        gist: '#d97706',
      };

  const inventoryData = [
    {
      name: 'Core OLTP',
      value: INVENTORY_METRICS.coreOltpTables,
      share: '43.8%',
      detail: 'public business tables',
      color: palette.oltp,
    },
    {
      name: 'Lookups',
      value: INVENTORY_METRICS.masterDataLookups,
      share: '42.3%',
      detail: 'Master Data reference tables',
      color: palette.lookups,
    },
    {
      name: 'Analytics',
      value: INVENTORY_METRICS.analyticsOlapTables,
      share: '11.0%',
      detail: 'OLAP dims, facts & marts',
      color: palette.analytics,
    },
    {
      name: 'Partitions',
      value: INVENTORY_METRICS.monthlyPartitions,
      share: '2.8%',
      detail: 'Monthly RANGE child partitions',
      color: palette.partitions,
    },
  ];

  const constraintsData = [
    {
      name: 'Foreign Keys',
      value: CONSTRAINT_METRICS.foreignKeys,
      detail: '100% ON UPDATE/DELETE RESTRICT',
      color: palette.fk,
    },
    {
      name: 'CHECK',
      value: CONSTRAINT_METRICS.checkConstraints,
      detail: 'Domain, XOR & state bounds',
      color: palette.check,
    },
    {
      name: 'UNIQUE',
      value: CONSTRAINT_METRICS.uniqueConstraints,
      detail: 'Natural & composite keys',
      color: palette.unique,
    },
    {
      name: 'GiST Excl.',
      value: CONSTRAINT_METRICS.btreeGistExclusions,
      detail: 'Non-overlapping btree_gist ranges',
      color: palette.gist,
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Chart 1: Schema Inventory Doughnut */}
      <article className="bento-card flex min-w-0 flex-col p-5">
        <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Chart 01 · Composition
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Schema Inventory Doughnut
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            281 TABLES
          </span>
        </div>

        <div className="relative h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={inventoryData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={68}
                outerRadius={104}
                paddingAngle={2}
                stroke={palette.border}
                strokeWidth={2}
              >
                {inventoryData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Centered total */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-zinc-100">
              {INVENTORY_METRICS.totalBaseTables}
            </span>
            <span className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              BASE TABLES
            </span>
          </div>
        </div>

        {/* Breakdown legend */}
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#e2e8f0] pt-3 sm:grid-cols-4 dark:border-[#27272a]">
          {inventoryData.map((item) => (
            <div
              key={item.name}
              className="border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2 dark:border-[#27272a] dark:bg-[#09090b]"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2 w-2 shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-400">
                  {item.name}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-1 font-mono tabular-nums">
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

      {/* Chart 2: Constraints Breakdown Bar */}
      <article className="bento-card flex min-w-0 flex-col p-5">
        <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#e2e8f0] pb-3 dark:border-[#27272a]">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Chart 02 · Enforcement
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Constraints Breakdown Bar
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            100% RESTRICT
          </span>
        </div>

        <div className="h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={constraintsData}
              margin={{ top: 24, right: 16, left: -8, bottom: 8 }}
            >
              <CartesianGrid stroke={palette.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={{ stroke: palette.grid }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                axisLine={false}
                tickLine={false}
                domain={[0, 1000]}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                content={<ChartTooltip />}
              />
              <Bar dataKey="value" radius={[0, 0, 0, 0]} maxBarSize={68}>
                {constraintsData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
                <LabelList
                  dataKey="value"
                  position="top"
                  style={{
                    fill: palette.label,
                    fontSize: 11,
                    fontFamily: 'JetBrains Mono, monospace',
                    fontWeight: 600,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3 font-mono text-[11px] text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
          <span>
            SHOWN: <strong className="text-slate-900 dark:text-zinc-100">1,653</strong> structural rules
          </span>
          <span className="tabular-nums">
            + {CONSTRAINT_METRICS.primaryKeys} PK + {CONSTRAINT_METRICS.notNullConstraints.toLocaleString('en-US')} NOT NULL ={' '}
            <strong className="text-slate-900 dark:text-zinc-100">
              {CONSTRAINT_METRICS.total.toLocaleString('en-US')}
            </strong>
          </span>
        </div>
      </article>
    </section>
  );
}
