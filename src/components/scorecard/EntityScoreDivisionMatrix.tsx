import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { useLiveQa } from '../../context/LiveQaContext';
import { getScoreTone, type CompositeFkStatus } from '../../data/liveQaTypes';
import { formatNumber } from '../../data/talentraMetrics';

type SortKey =
  | 'table_name'
  | 'row_count'
  | 'dq_score'
  | 'relationship_score'
  | 'orphan_count'
  | 'overall_entity_score';
type SortDir = 'asc' | 'desc';
type SchemaFilter = 'All' | 'public' | 'analytics';
type PageSizeOption = 25 | 50 | 100 | 0;

const COMPOSITE_BADGE: Record<CompositeFkStatus, string> = {
  PASS: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  WARN: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  FAIL: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  'N/A': 'border-[#e2e8f0] bg-[#f8fafc] text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-500',
};

export function EntityScoreDivisionMatrix() {
  const { snapshot } = useLiveQa();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [schemaFilter, setSchemaFilter] = useState<SchemaFilter>('All');
  const [sortKey, setSortKey] = useState<SortKey>('row_count');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [pageSize, setPageSize] = useState<PageSizeOption>(25);
  const [page, setPage] = useState(1);

  const schemaCounts = useMemo(() => {
    let pub = 0;
    let ana = 0;
    for (const e of snapshot.entities) {
      if (e.schema_name === 'public') pub += 1;
      else if (e.schema_name === 'analytics') ana += 1;
    }
    return { public: pub, analytics: ana };
  }, [snapshot.entities]);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return snapshot.entities.filter((e) => {
      if (schemaFilter !== 'All' && e.schema_name !== schemaFilter) return false;
      if (!trimmed) return true;
      return (
        e.table_name.toLowerCase().includes(trimmed) ||
        e.module_name.toLowerCase().includes(trimmed) ||
        `${e.schema_name}.${e.table_name}`.toLowerCase().includes(trimmed) ||
        e.composite_fk_status.toLowerCase().includes(trimmed)
      );
    });
  }, [snapshot.entities, query, schemaFilter]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'table_name') {
        cmp = a.table_name.localeCompare(b.table_name);
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      if (cmp !== 0) return cmp * dir;
      return a.table_name.localeCompare(b.table_name);
    });
    return list;
  }, [filtered, sortKey, sortDir]);

  const effectiveSize = pageSize === 0 ? Math.max(1, sorted.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(sorted.length / effectiveSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    if (pageSize === 0) return sorted;
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'table_name' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    );
  };

  return (
    <section className="bento-card overflow-hidden">
      <div className="space-y-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              qa.entity_kpi_score · {snapshot.entityCount} Entities
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Entity Score Division Matrix
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Side-by-side Data Quality (Completeness / Validity / Uniqueness) vs. Relationships
              (Incoming FKs / Outgoing FKs / Orphans / Composite Status). Click any row to inspect.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase">
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
              ≥ 95 Healthy
            </span>
            <span className="border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-400">
              85–94 Watch
            </span>
            <span className="border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-400">
              &lt; 85 Action
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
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
                placeholder="Search entity or module…"
                className="h-8 w-52 border border-[#e2e8f0] bg-[#f8fafc] pr-7 pl-8 font-mono text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:w-64 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear entity filter"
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

            {([
              { key: 'All', count: snapshot.entities.length },
              { key: 'public', count: schemaCounts.public },
              { key: 'analytics', count: schemaCounts.analytics },
            ] as const).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => {
                  setSchemaFilter(btn.key);
                  setPage(1);
                }}
                className={`border px-2.5 py-1.5 font-mono text-[10px] font-medium transition-colors ${
                  schemaFilter === btn.key
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {btn.key} <span className="opacity-65 tabular-nums">{btn.count}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px]">
            <span className="text-slate-500 uppercase dark:text-zinc-500">Rows</span>
            {([25, 50, 100, 0] as PageSizeOption[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPage(1);
                }}
                className={`border px-2 py-0.5 transition-colors ${
                  pageSize === sz
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {sz === 0 ? 'All' : sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left text-xs">
          <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('table_name')}
                  className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                >
                  Entity / Module {renderSortIcon('table_name')}
                </button>
              </th>
              <th className="px-4 py-3 text-right font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('row_count')}
                  className="inline-flex items-center justify-end gap-1 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                >
                  Rows {renderSortIcon('row_count')}
                </button>
              </th>
              <th className="w-[260px] px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('dq_score')}
                  className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                >
                  Data Quality (C / V / U) {renderSortIcon('dq_score')}
                </button>
              </th>
              <th className="w-[290px] px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('relationship_score')}
                  className="inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                >
                  Relationships (In / Out / Orph / Comp) {renderSortIcon('relationship_score')}
                </button>
              </th>
              <th className="px-4 py-3 text-right font-medium">
                <button
                  type="button"
                  onClick={() => handleSort('overall_entity_score')}
                  className="inline-flex items-center justify-end gap-1 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                >
                  Overall {renderSortIcon('overall_entity_score')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center font-mono text-xs text-slate-500 dark:text-zinc-500"
                >
                  No entities match the current filter.
                </td>
              </tr>
            ) : (
              paginated.map((e) => {
                const dqTone = getScoreTone(e.dq_score);
                const relTone = getScoreTone(e.relationship_score);
                const overallTone = getScoreTone(e.overall_entity_score);
                return (
                  <tr
                    key={`${e.schema_name}.${e.table_name}`}
                    onClick={() => navigate(`/entities?table=${encodeURIComponent(e.table_name)}`)}
                    className="cursor-pointer transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/60"
                  >
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs">
                        <span className="text-slate-400 dark:text-zinc-500">
                          {e.schema_name}.
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-zinc-100">
                          {e.table_name}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                        {e.module_name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-zinc-300">
                      {formatNumber(e.row_count)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={`font-semibold tabular-nums ${dqTone.text}`}>
                          {e.dq_score.toFixed(1)}%
                        </span>
                        <span className="tabular-nums text-slate-500 dark:text-zinc-400">
                          {e.completeness_pct.toFixed(0)} / {e.validity_pct.toFixed(0)} /{' '}
                          {e.uniqueness_pct.toFixed(0)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                        <div
                          className={`h-full ${dqTone.bar}`}
                          style={{ width: `${Math.min(100, Math.max(0, e.dq_score))}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={`font-semibold tabular-nums ${relTone.text}`}>
                          {e.relationship_score.toFixed(1)}%
                        </span>
                        <div className="flex items-center gap-1.5 tabular-nums text-slate-500 dark:text-zinc-400">
                          <span>{e.incoming_fks} in</span>
                          <span>·</span>
                          <span>{e.outgoing_fks} out</span>
                          <span>·</span>
                          <span
                            className={
                              e.orphan_count > 0
                                ? 'font-semibold text-rose-700 dark:text-rose-400'
                                : ''
                            }
                          >
                            {e.orphan_count} orph
                          </span>
                          <span
                            className={`border px-1 py-0.25 text-[9px] font-semibold ${COMPOSITE_BADGE[e.composite_fk_status]}`}
                          >
                            {e.composite_fk_status}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                        <div
                          className={`h-full ${relTone.bar}`}
                          style={{ width: `${Math.min(100, Math.max(0, e.relationship_score))}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-block border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${overallTone.badge}`}
                      >
                        {e.overall_entity_score.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pageSize !== 0 && sorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 font-mono text-[11px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
          <span className="tabular-nums">
            Page <strong className="text-slate-900 dark:text-zinc-100">{safePage}</strong> of{' '}
            <strong className="text-slate-900 dark:text-zinc-100">{totalPages}</strong> (
            {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sorted.length)} of{' '}
            {sorted.length})
          </span>
          <div className="flex items-center gap-1.5">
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
        </div>
      )}
    </section>
  );
}
