import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Play,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useLiveQa } from '../../context/LiveQaContext';
import {
  LIVE_QA_CATEGORIES,
  type LiveQaCategory,
  type LiveQaStatus,
} from '../../data/liveQaTypes';

type CategoryFilter = 'All' | LiveQaCategory;
type StatusFilter = 'All' | LiveQaStatus;
type PageSizeOption = 25 | 50 | 100 | 0;

const CATEGORY_BADGE_CLASS: Record<LiveQaCategory, string> = {
  'Data Quality': 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  Relationships: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
  Constraints: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  'Security & RLS': 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  Performance: 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-400',
  Reconciliation: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
};

const STATUS_BADGE_CLASS: Record<LiveQaStatus, string> = {
  PASS: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  WARN: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  FAIL: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

export function QaTestMatrix() {
  const { snapshot, sourceMode, hasLiveApi, isRefreshing, runFreshCheck } = useLiveQa();
  const [searchParams] = useSearchParams();

  const [category, setCategory] = useState<CategoryFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [pageSize, setPageSize] = useState<PageSizeOption>(50);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const categoryTotals = useMemo(() => {
    const map: Record<LiveQaCategory, number> = {
      'Data Quality': 0,
      Relationships: 0,
      Constraints: 0,
      'Security & RLS': 0,
      Performance: 0,
      Reconciliation: 0,
    };
    for (const tc of snapshot.testCases) {
      map[tc.category] = (map[tc.category] ?? 0) + 1;
    }
    return map;
  }, [snapshot.testCases]);

  const statusTotals = useMemo(() => {
    const map: Record<LiveQaStatus, number> = { PASS: 0, WARN: 0, FAIL: 0 };
    for (const tc of snapshot.testCases) {
      map[tc.status] += 1;
    }
    return map;
  }, [snapshot.testCases]);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return snapshot.testCases.filter((tc) => {
      if (category !== 'All' && tc.category !== category) return false;
      if (statusFilter !== 'All' && tc.status !== statusFilter) return false;
      if (!trimmed) return true;
      const target = `${tc.target_schema ?? ''}.${tc.target_table ?? ''}`.toLowerCase();
      return (
        tc.test_code.toLowerCase().includes(trimmed) ||
        tc.test_name.toLowerCase().includes(trimmed) ||
        tc.category.toLowerCase().includes(trimmed) ||
        target.includes(trimmed) ||
        tc.expected_value.toLowerCase().includes(trimmed) ||
        tc.actual_value.toLowerCase().includes(trimmed) ||
        tc.details.toLowerCase().includes(trimmed)
      );
    });
  }, [snapshot.testCases, category, statusFilter, query]);

  const effectiveSize = pageSize === 0 ? Math.max(1, filtered.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(filtered.length / effectiveSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    if (pageSize === 0) return filtered;
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handleRunFresh = async () => {
    const result = await runFreshCheck();
    setToast({ ok: result.ok, message: result.message });
  };

  const renderStatusIcon = (status: LiveQaStatus) => {
    if (status === 'PASS') return <CheckCircle2 className="h-3 w-3" />;
    if (status === 'WARN') return <AlertTriangle className="h-3 w-3" />;
    return <XCircle className="h-3 w-3" />;
  };

  const filteredPass = filtered.filter((t) => t.status === 'PASS').length;
  const filteredFail = filtered.filter((t) => t.status === 'FAIL').length;
  const filteredWarn = filtered.filter((t) => t.status === 'WARN').length;

  return (
    <section className="bento-card overflow-hidden">
      <div className="space-y-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              qa.test_case_result · Append-Only Run #{snapshot.runId ?? '—'}
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              {snapshot.passedTests} / {snapshot.totalTests} Automated Test Checklist
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search code, table, expected…"
                className="h-8 w-52 border border-[#e2e8f0] bg-[#f8fafc] pr-7 pl-8 font-mono text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:w-64 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear test filter"
                  onClick={() => {
                    setQuery('');
                    setPage(1);
                  }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isRefreshing}
              onClick={() => void handleRunFresh()}
              className="inline-flex h-8 items-center gap-1.5 border border-slate-900 bg-slate-900 px-3 font-mono text-[10px] font-semibold tracking-wider text-white uppercase transition-colors hover:bg-slate-800 disabled:opacity-60 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
              title={
                sourceMode === 'live' && hasLiveApi
                  ? 'POST VITE_QA_API_URL/run'
                  : 'Copy npm run qa:refresh to clipboard'
              }
            >
              {isRefreshing ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : sourceMode === 'live' && hasLiveApi ? (
                <Play className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {isRefreshing ? 'Running…' : 'Run Fresh Check'}
            </button>
          </div>
        </div>

        {toast && (
          <div
            className={`border px-3 py-2 font-mono text-[11px] ${
              toast.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* Category + Status Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setPage(1);
              }}
              className={`border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                category === 'All'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
              }`}
            >
              All <span className="opacity-65 tabular-nums">{snapshot.testCases.length}</span>
            </button>
            {LIVE_QA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                  category === cat
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {cat} <span className="opacity-65 tabular-nums">{categoryTotals[cat]}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { key: 'All', count: snapshot.testCases.length },
              { key: 'PASS', count: statusTotals.PASS },
              { key: 'WARN', count: statusTotals.WARN },
              { key: 'FAIL', count: statusTotals.FAIL },
            ] as const).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => {
                  setStatusFilter(btn.key);
                  setPage(1);
                }}
                className={`border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  statusFilter === btn.key
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {btn.key} <span className="opacity-65 tabular-nums">{btn.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] text-left text-xs">
          <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Target</th>
              <th className="px-4 py-3 font-medium">Test &amp; Details</th>
              <th className="px-4 py-3 font-medium">Expected vs. Actual</th>
              <th className="px-4 py-3 text-right font-medium">Duration</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center font-mono text-xs text-slate-500 dark:text-zinc-500"
                >
                  No test cases match your search, category, or status filter.
                </td>
              </tr>
            ) : (
              paginated.map((tc) => {
                const target =
                  tc.target_schema && tc.target_table
                    ? `${tc.target_schema}.${tc.target_table}`
                    : tc.target_schema ?? tc.target_table ?? 'database';
                return (
                  <tr
                    key={tc.test_code}
                    className="transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/60"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-slate-900 dark:text-zinc-100">
                      {tc.test_code}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${CATEGORY_BADGE_CLASS[tc.category]}`}
                      >
                        {tc.category}
                      </span>
                    </td>
                    <td className="max-w-[190px] truncate px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                      {target}
                    </td>
                    <td className="max-w-[300px] px-4 py-3">
                      <div className="text-xs font-medium text-slate-900 dark:text-zinc-100">
                        {tc.test_name}
                      </div>
                      {tc.details && (
                        <div className="mt-0.5 truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                          {tc.details}
                        </div>
                      )}
                    </td>
                    <td className="max-w-[230px] px-4 py-3 font-mono text-[10px]">
                      <div className="truncate text-slate-500 dark:text-zinc-400">
                        EXP: <span className="text-slate-700 dark:text-zinc-300">{tc.expected_value}</span>
                      </div>
                      <div className="mt-0.5 truncate text-slate-500 dark:text-zinc-400">
                        ACT:{' '}
                        <span
                          className={
                            tc.status === 'FAIL'
                              ? 'font-semibold text-rose-700 dark:text-rose-400'
                              : tc.status === 'WARN'
                                ? 'font-semibold text-amber-700 dark:text-amber-400'
                                : 'font-semibold text-emerald-700 dark:text-emerald-400'
                          }
                        >
                          {tc.actual_value}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[11px] tabular-nums whitespace-nowrap text-slate-600 dark:text-zinc-300">
                      {tc.duration_ms.toFixed(2)} ms
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[10px] font-semibold ${STATUS_BADGE_CLASS[tc.status]}`}
                      >
                        {renderStatusIcon(tc.status)}
                        {tc.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer & Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3 font-mono text-[11px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span>
            FILTERED:{' '}
            <strong className="text-slate-900 dark:text-zinc-100">{filtered.length}</strong> (
            {filteredPass} PASS · {filteredWarn} WARN · {filteredFail} FAIL)
          </span>
          <div className="flex items-center gap-1">
            {([25, 50, 100, 0] as PageSizeOption[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPage(1);
                }}
                className={`border px-1.5 py-0.5 text-[10px] transition-colors ${
                  pageSize === sz
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-white text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400'
                }`}
              >
                {sz === 0 ? 'All' : sz}
              </button>
            ))}
          </div>
        </div>

        {pageSize !== 0 && filtered.length > 0 && (
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-[10px] tabular-nums">
              Page {safePage}/{totalPages}
            </span>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-7 items-center gap-1 border border-[#e2e8f0] bg-white px-2 text-[10px] font-medium text-slate-700 hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-7 items-center gap-1 border border-[#e2e8f0] bg-white px-2 text-[10px] font-medium text-slate-700 hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
