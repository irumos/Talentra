import { useMemo, useState } from 'react';
import { ArrowRight, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  COMPOSITE_OWNERSHIP_FKS,
  type CompositeCategory,
} from '../../data/relationsData';

type FilterCategory = 'All' | CompositeCategory;

const CATEGORIES: readonly FilterCategory[] = [
  'All',
  'Tenant & Org',
  'Session & Actor',
  'Financial & FX',
  'Gig Marketplace',
  'Analytics Star',
];

export function CompositeFkMatrix() {
  const [category, setCategory] = useState<FilterCategory>('All');

  const items = useMemo(() => {
    if (category === 'All') return COMPOSITE_OWNERSHIP_FKS;
    return COMPOSITE_OWNERSHIP_FKS.filter((item) => item.category === category);
  }, [category]);

  return (
    <section className="bento-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            <Link2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Cross-Module Integrity · pg_constraint Verified</span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
            Composite Ownership FK Matrix
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? COMPOSITE_OWNERSHIP_FKS.length
                : COMPOSITE_OWNERSHIP_FKS.filter((i) => i.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {cat} <span className="opacity-65 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Source → Target</th>
              <th className="px-4 py-3 font-medium">Constraint &amp; Composite Columns</th>
              <th className="px-4 py-3 font-medium">Guarded Invariant</th>
              <th className="px-4 py-3 font-medium">Policy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
            {items.map((item) => (
              <tr
                key={item.id}
                className="transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/60"
              >
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                    {item.category}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    {item.linkableSource ? (
                      <Link
                        to={`/entities?table=${encodeURIComponent(item.sourceTable)}`}
                        className="font-semibold text-slate-900 hover:text-sky-700 hover:underline dark:text-zinc-100 dark:hover:text-sky-400"
                      >
                        {item.sourceTable}
                      </Link>
                    ) : (
                      <span className="font-semibold text-slate-900 dark:text-zinc-100">
                        {item.sourceTable}
                      </span>
                    )}
                    <ArrowRight className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
                    <Link
                      to={`/entities?table=${encodeURIComponent(item.targetTable)}`}
                      className="text-sky-700 hover:underline dark:text-sky-400"
                    >
                      {item.targetTable}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-[11px]">
                  <div className="font-medium text-slate-900 dark:text-zinc-100">
                    {item.constraintName}
                  </div>
                  <code className="mt-0.5 block text-[10px] text-slate-500 dark:text-zinc-400">
                    {item.columns}
                  </code>
                </td>
                <td className="max-w-xs px-4 py-3 text-xs leading-snug text-slate-600 dark:text-zinc-400">
                  {item.invariant}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                    RESTRICT / RESTRICT
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
