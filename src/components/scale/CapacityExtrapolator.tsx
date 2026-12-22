import { useMemo, useState } from 'react';
import { Cpu, Layers, Server, SlidersHorizontal } from 'lucide-react';
import {
  SCALE_STEPS,
  computeCapacityProjection,
  formatRowsCompact,
  formatStorage,
} from '../../data/scaleData';

const PRESETS = [
  { multiplier: 1, label: '1× Baseline', sub: '1M candidates' },
  { multiplier: 10, label: '10× Scale', sub: '10M candidates' },
  { multiplier: 100, label: '100× Hyperscale', sub: '100M candidates' },
] as const;

export function CapacityExtrapolator() {
  const [stepIndex, setStepIndex] = useState<number>(0); // 0 -> 1x
  const multiplier = SCALE_STEPS[stepIndex] ?? 1;

  const projection = useMemo(
    () => computeCapacityProjection(multiplier),
    [multiplier],
  );

  const selectMultiplier = (target: number) => {
    const idx = SCALE_STEPS.indexOf(target);
    if (idx !== -1) setStepIndex(idx);
  };

  return (
    <section className="bento-card p-5 md:p-6">
      {/* Header + Presets */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>Interactive Capacity Model · Linear Transactional + B-Tree Factor</span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
            1M → 10M → 100M Capacity Extrapolator
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => {
            const active = multiplier === preset.multiplier;
            return (
              <button
                key={preset.multiplier}
                type="button"
                onClick={() => selectMultiplier(preset.multiplier)}
                className={`border px-3 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-700 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-zinc-600'
                }`}
              >
                <div className="font-mono text-[11px] font-semibold">{preset.label}</div>
                <div
                  className={`font-mono text-[9px] ${
                    active ? 'text-slate-300 dark:text-zinc-600' : 'text-slate-500 dark:text-zinc-500'
                  }`}
                >
                  {preset.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Discrete Log-Step Slider */}
      <div className="mb-5 border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
          <span className="text-slate-500 uppercase dark:text-zinc-500">
            Scale Multiplier
          </span>
          <span className="font-semibold text-sky-700 dark:text-sky-400">
            {projection.tierLabel} ({multiplier}×)
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={SCALE_STEPS.length - 1}
          step={1}
          value={stepIndex}
          onChange={(e) => setStepIndex(Number(e.target.value))}
          aria-label="Scale multiplier slider"
          className="h-1.5 w-full cursor-pointer appearance-none bg-slate-300 accent-slate-900 dark:bg-zinc-700 dark:accent-zinc-100"
        />
        <div className="mt-2 flex justify-between font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
          {SCALE_STEPS.map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={
                idx === stepIndex
                  ? 'font-bold text-slate-900 dark:text-zinc-100'
                  : 'hover:text-slate-900 dark:hover:text-zinc-200'
              }
            >
              {s}×
            </button>
          ))}
        </div>
      </div>

      {/* 4 Headline Projection KPIs */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]">
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            Projected Total Rows
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
            {formatRowsCompact(projection.totalRows)}
          </div>
          <div className="mt-1 font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
            {projection.totalRows.toLocaleString('en-US')} exact
          </div>
        </div>

        <div className="border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]">
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            Total DB Storage
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-sky-700 dark:text-sky-400">
            {formatStorage(projection.totalStorageGb)}
          </div>
          <div className="mt-1 font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
            Heap/TOAST: {formatStorage(projection.heapToastGb)}
          </div>
        </div>

        <div className="border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]">
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            Index Footprint
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-violet-700 dark:text-violet-400">
            {formatStorage(projection.indexGb)}
          </div>
          <div className="mt-1 font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-500">
            {((projection.indexGb / projection.totalStorageGb) * 100).toFixed(1)}% of total DB
          </div>
        </div>

        <div className="border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]">
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            Neon Compute Tier
          </div>
          <div className="mt-2 font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400">
            {projection.neonCompute}
          </div>
          <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-zinc-500">
            {projection.neonRam}
          </div>
        </div>
      </div>

      {/* Bottom 2-column detail grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Table-by-table projections */}
        <div className="border border-[#e2e8f0] dark:border-[#27272a]">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 dark:border-[#27272a] dark:bg-[#09090b]">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
              <Server className="h-3.5 w-3.5" />
              Projected Core Table Footprint
            </span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              {multiplier}×
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="border-b border-[#e2e8f0] text-[9px] text-slate-500 uppercase dark:border-[#27272a] dark:text-zinc-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Table</th>
                  <th className="px-4 py-2 text-right font-medium">Baseline</th>
                  <th className="px-4 py-2 text-right font-medium">Projected</th>
                  <th className="px-4 py-2 text-right font-medium">Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] tabular-nums dark:divide-[#27272a]">
                {projection.tableProjections.map((row) => (
                  <tr key={row.tableName}>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-zinc-100">
                      {row.tableName}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-500 dark:text-zinc-500">
                      {formatRowsCompact(row.baselineRows)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-zinc-100">
                      {formatRowsCompact(row.projectedRows)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-sky-700 dark:text-sky-400">
                      {formatStorage(row.projectedStorageGb)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Partitioning & Neon Sizing */}
        <div className="flex flex-col gap-3">
          {/* Partitioning Strategy */}
          <div className="border border-[#e2e8f0] dark:border-[#27272a]">
            <div className="flex items-center gap-1.5 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              <Layers className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Recommended Partitioning Strategy</span>
            </div>
            <div className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
              {projection.partitioning.map((part) => (
                <div key={part.tableName} className="px-4 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {part.tableName}
                    </span>
                    <span className="border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-700 dark:text-amber-400">
                      {part.strategy}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-zinc-400">
                    {part.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Neon Infrastructure Sizing */}
          <div className="border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]">
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
              <Cpu className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Neon Compute &amp; Storage Sizing</span>
            </div>
            <div className="grid grid-cols-1 gap-2 font-mono text-[11px] sm:grid-cols-2">
              <div>
                <span className="text-slate-500 dark:text-zinc-500">Storage Alloc:</span>{' '}
                <strong className="text-slate-900 dark:text-zinc-100">
                  {projection.neonStorageAlloc}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 dark:text-zinc-500">Read Replicas:</span>{' '}
                <strong className="text-slate-900 dark:text-zinc-100">
                  {projection.replicas}
                </strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 dark:text-zinc-500">Pooling:</span>{' '}
                <strong className="text-slate-900 dark:text-zinc-100">
                  {projection.pooling}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
