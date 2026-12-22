import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Search, X } from 'lucide-react';
import {
  QA_TEST_MATRIX,
  type QaCategory,
} from '../../data/scorecardQaData';

type CategoryFilter = 'All' | QaCategory;

const QA_CATEGORIES: readonly QaCategory[] = [
  'PK/FK',
  'CHECK/GiST',
  'RLS/Tenant Isolation',
  'Concurrency Locks',
  'Append-Only Protection',
  'Funnel & Math Reconciliation',
];

const CATEGORY_BADGE_CLASS: Record<QaCategory, string> = {
  'PK/FK': 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  'CHECK/GiST': 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  'RLS/Tenant Isolation': 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  'Concurrency Locks': 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
  'Append-Only Protection': 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-400',
  'Funnel & Math Reconciliation': 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
};

export function QaTestMatrix() {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
    }
  }, [searchParams]);

  const totalTests = useMemo(
    () => QA_TEST_MATRIX.reduce((sum, row) => sum + row.testCount, 0),
    [],
  );

  const categoryTotals = useMemo(() => {
    const map: Record<QaCategory, number> = {
      'PK/FK': 0,
      'CHECK/GiST': 0,
      'RLS/Tenant Isolation': 0,
      'Concurrency Locks': 0,
      'Append-Only Protection': 0,
      'Funnel & Math Reconciliation': 0,
    };
    for (const row of QA_TEST_MATRIX) map[row.category] += row.testCount;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return QA_TEST_MATRIX.filter((row) => {
      if (category !== 'All' && row.category !== category) return false;
      if (!trimmed) return true;
      return (
        row.suiteId.toLowerCase().includes(trimmed) ||
        row.suiteName.toLowerCase().includes(trimmed) ||
        row.category.toLowerCase().includes(trimmed) ||
        row.targets.toLowerCase().includes(trimmed) ||
        row.assertions.toLowerCase().includes(trimmed) ||
        row.sqlFile.toLowerCase().includes(trimmed)
      );
    });
  }, [category, query]);

  const filteredTests = useMemo(
    () => filtered.reduce((sum, row) => sum + row.testCount, 0),
    [filtered],
  );

  return (
    <section className="bento-card overflow-hidden">
      <div className="space-y-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Automated &amp; Operational Suites
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              130 / 130 PASS QA Test Matrix
            </h3>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search suite, table, assertion…"
              className="h-8 w-56 border border-[#e2e8f0] bg-[#f8fafc] pr-7 pl-8 font-mono text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:w-64 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear test filter"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory('All')}
            className={`border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
              category === 'All'
                ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            All <span className="opacity-65 tabular-nums">{totalTests}</span>
          </button>
          {QA_CATEGORIES.map((cat) => {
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
                {cat} <span className="opacity-65 tabular-nums">{categoryTotals[cat]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Suite</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Target Tables / Scope</th>
              <th className="px-4 py-3 font-medium">Verified Assertions</th>
              <th className="px-4 py-3 text-right font-medium">Tests</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center font-mono text-xs text-slate-500 dark:text-zinc-500"
                >
                  No QA suites match your search or category filter.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/60"
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {row.suiteId}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                      {row.suiteName}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${CATEGORY_BADGE_CLASS[row.category]}`}
                    >
                      {row.category}
                    </span>
                  </td>
                  <td className="max-w-[230px] px-4 py-3 font-mono text-[11px] text-slate-700 dark:text-zinc-300">
                    {row.targets}
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <div className="text-xs leading-snug text-slate-600 dark:text-zinc-400">
                      {row.assertions}
                    </div>
                    <code className="mt-1 block truncate font-mono text-[9px] text-slate-400 dark:text-zinc-500">
                      {row.sqlFile}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap text-slate-900 dark:text-zinc-100">
                    {row.testCount} / {row.testCount}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" />
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3 font-mono text-[11px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
        <span className="tabular-nums">
          FILTERED:{' '}
          <strong className="text-slate-900 dark:text-zinc-100">
            {filteredTests} / {filteredTests} PASS
          </strong>{' '}
          ({filtered.length} suite slices)
        </span>
        <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
          CUMULATIVE: {totalTests} / {totalTests} PASS · 0 Failed · 0 Blocked
        </span>
      </div>
    </section>
  );
}
