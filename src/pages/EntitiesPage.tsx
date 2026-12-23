import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { LiveQaSourceBar } from '../components/LiveQaSourceBar';
import { EntityInspectorDrawer } from '../components/entities/EntityInspectorDrawer';
import { useLiveQa } from '../context/LiveQaContext';
import { getScoreTone } from '../data/liveQaTypes';
import {
  ENTITIES_CATALOG,
  ENTITY_BY_NAME,
  type EntitySchema,
  type LifecycleKind,
  type PiiTier,
} from '../data/entitiesCatalog';
import { formatNumber } from '../data/talentraMetrics';

type SortKey =
  | 'tableName'
  | 'moduleName'
  | 'rowCount'
  | 'qaScore'
  | 'lifecycle'
  | 'piiTier'
  | 'constraintCount';
type SortDir = 'asc' | 'desc';
type PageSizeOption = 25 | 50 | 100 | 0; // 0 = All

const SCHEMA_OPTIONS: readonly EntitySchema[] = ['public', 'analytics'];
const LIFECYCLE_OPTIONS: readonly LifecycleKind[] = ['AUD+SOFT', 'AUD-A', 'Lookup', 'OLAP'];
const PII_OPTIONS: readonly PiiTier[] = ['PUB', 'INT', 'PER', 'SEN'];

const PII_BADGE_CLASS: Record<PiiTier, string> = {
  PUB: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  INT: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  PER: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  SEN: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

const LIFECYCLE_BADGE_CLASS: Record<LifecycleKind, string> = {
  'AUD+SOFT': 'border-slate-300 bg-slate-100 text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
  'AUD-A': 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400',
  Lookup: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  OLAP: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
};

const PII_RANK: Record<PiiTier, number> = { PUB: 0, INT: 1, PER: 2, SEN: 3 };

function toggleSetValue<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) {
    next.delete(value);
  } else {
    next.add(value);
  }
  return next;
}

export function EntitiesPage() {
  const { entityKpiByKey } = useLiveQa();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [selectedSchemas, setSelectedSchemas] = useState<Set<EntitySchema>>(new Set());
  const [selectedLifecycles, setSelectedLifecycles] = useState<Set<LifecycleKind>>(new Set());
  const [selectedPii, setSelectedPii] = useState<Set<PiiTier>>(new Set());
  const [sortKey, setSortKey] = useState<SortKey>('rowCount');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [pageSize, setPageSize] = useState<PageSizeOption>(25);
  const [page, setPage] = useState(1);

  const selectedTableName = searchParams.get('table');
  const selectedEntity = selectedTableName ? ENTITY_BY_NAME.get(selectedTableName) ?? null : null;

  const openInspector = (tableName: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('table', tableName);
    setSearchParams(next, { replace: false });
  };

  const closeInspector = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('table');
    setSearchParams(next, { replace: true });
  };

  const schemaCounts = useMemo(() => {
    const map: Record<EntitySchema, number> = { public: 0, analytics: 0 };
    for (const e of ENTITIES_CATALOG) map[e.schema] += 1;
    return map;
  }, []);

  const lifecycleCounts = useMemo(() => {
    const map: Record<LifecycleKind, number> = {
      'AUD+SOFT': 0,
      'AUD-A': 0,
      Lookup: 0,
      OLAP: 0,
    };
    for (const e of ENTITIES_CATALOG) map[e.lifecycle] += 1;
    return map;
  }, []);

  const piiCounts = useMemo(() => {
    const map: Record<PiiTier, number> = { PUB: 0, INT: 0, PER: 0, SEN: 0 };
    for (const e of ENTITIES_CATALOG) map[e.piiTier] += 1;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return ENTITIES_CATALOG.filter((entity) => {
      if (selectedSchemas.size > 0 && !selectedSchemas.has(entity.schema)) return false;
      if (selectedLifecycles.size > 0 && !selectedLifecycles.has(entity.lifecycle)) return false;
      if (selectedPii.size > 0 && !selectedPii.has(entity.piiTier)) return false;
      if (!trimmed) return true;
      return (
        entity.tableName.toLowerCase().includes(trimmed) ||
        entity.moduleName.toLowerCase().includes(trimmed) ||
        `${entity.schema}.${entity.tableName}`.toLowerCase().includes(trimmed) ||
        entity.keyColumns.some((c) => c.name.toLowerCase().includes(trimmed)) ||
        entity.keyConstraints.some((k) => k.toLowerCase().includes(trimmed))
      );
    });
  }, [query, selectedSchemas, selectedLifecycles, selectedPii]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'tableName':
          cmp = a.tableName.localeCompare(b.tableName);
          break;
        case 'moduleName':
          cmp = a.moduleName.localeCompare(b.moduleName);
          break;
        case 'rowCount':
          cmp = a.rowCount - b.rowCount;
          break;
        case 'qaScore': {
          const sa = entityKpiByKey.get(`${a.schema}.${a.tableName}`)?.overall_entity_score ?? -1;
          const sb = entityKpiByKey.get(`${b.schema}.${b.tableName}`)?.overall_entity_score ?? -1;
          cmp = sa - sb;
          break;
        }
        case 'lifecycle':
          cmp = a.lifecycle.localeCompare(b.lifecycle);
          break;
        case 'piiTier':
          cmp = PII_RANK[a.piiTier] - PII_RANK[b.piiTier];
          break;
        case 'constraintCount':
          cmp = a.constraintCounts.total - b.constraintCounts.total;
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return a.tableName.localeCompare(b.tableName);
    });
    return list;
  }, [filtered, sortKey, sortDir, entityKpiByKey]);

  const totalFilteredRows = useMemo(
    () => filtered.reduce((sum, entity) => sum + entity.rowCount, 0),
    [filtered],
  );

  const effectivePageSize = pageSize === 0 ? Math.max(1, sorted.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(sorted.length / effectivePageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    if (pageSize === 0) return sorted;
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    selectedSchemas.size > 0 ||
    selectedLifecycles.size > 0 ||
    selectedPii.size > 0;

  const resetFilters = () => {
    setQuery('');
    setSelectedSchemas(new Set());
    setSelectedLifecycles(new Set());
    setSelectedPii(new Set());
    setPage(1);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(
        key === 'rowCount' || key === 'constraintCount' || key === 'qaScore' ? 'desc' : 'asc',
      );
    }
    setPage(1);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="bento-card space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
              <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
                SECTION 02 / 08
              </span>
              <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
                273 LOGICAL BASE TABLES · 8 PARTITIONS
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
              Entities &amp; Table Explorer
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              Inspect live PostgreSQL 18.7 catalog metadata, constraints, indexes, foreign keys,
              lifecycle classification, PII tiers, and live QA entity scores across every table.
              Click any row to open the Entity Inspector.
            </p>
          </div>
        </div>

        <LiveQaSourceBar />
      </section>

      {/* Search & Multi-Filter Pills */}
      <section className="bento-card space-y-4 p-5">
        {/* Search bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search table name, module, column, or constraint (e.g. candidate_profile, GiST, RLS)…"
              className="h-9 w-full border border-[#e2e8f0] bg-[#f8fafc] pr-9 pl-9 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1.5 border border-[#e2e8f0] bg-white px-3 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200 dark:hover:text-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Filter pill groups */}
        <div className="grid grid-cols-1 gap-3 border-t border-[#e2e8f0] pt-4 md:grid-cols-3 dark:border-[#27272a]">
          {/* Schema */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Schema
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedSchemas(new Set());
                  setPage(1);
                }}
                className={`border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                  selectedSchemas.size === 0
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                All
              </button>
              {SCHEMA_OPTIONS.map((schema) => {
                const active = selectedSchemas.has(schema);
                return (
                  <button
                    key={schema}
                    type="button"
                    onClick={() => {
                      setSelectedSchemas((prev) => toggleSetValue(prev, schema));
                      setPage(1);
                    }}
                    className={`border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    {schema}{' '}
                    <span className="opacity-65 tabular-nums">{schemaCounts[schema]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lifecycle */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              Lifecycle
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedLifecycles(new Set());
                  setPage(1);
                }}
                className={`border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                  selectedLifecycles.size === 0
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                All
              </button>
              {LIFECYCLE_OPTIONS.map((lc) => {
                const active = selectedLifecycles.has(lc);
                return (
                  <button
                    key={lc}
                    type="button"
                    onClick={() => {
                      setSelectedLifecycles((prev) => toggleSetValue(prev, lc));
                      setPage(1);
                    }}
                    className={`border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    {lc}{' '}
                    <span className="opacity-65 tabular-nums">{lifecycleCounts[lc]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PII Tier */}
          <div>
            <div className="mb-1.5 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              PII Tier
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedPii(new Set());
                  setPage(1);
                }}
                className={`border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                  selectedPii.size === 0
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                All
              </button>
              {PII_OPTIONS.map((pii) => {
                const active = selectedPii.has(pii);
                return (
                  <button
                    key={pii}
                    type="button"
                    onClick={() => {
                      setSelectedPii((prev) => toggleSetValue(prev, pii));
                      setPage(1);
                    }}
                    className={`border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    {pii}{' '}
                    <span className="opacity-65 tabular-nums">{piiCounts[pii]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3 font-mono text-[11px] text-slate-600 dark:border-[#27272a] dark:text-zinc-400">
          <span className="tabular-nums">
            Showing{' '}
            <strong className="text-slate-900 dark:text-zinc-100">{filtered.length}</strong> of{' '}
            <strong className="text-slate-900 dark:text-zinc-100">
              {ENTITIES_CATALOG.length}
            </strong>{' '}
            tables ·{' '}
            <strong className="text-slate-900 dark:text-zinc-100">
              {formatNumber(totalFilteredRows)}
            </strong>{' '}
            rows
          </span>

          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase text-slate-500 dark:text-zinc-500">
              Page size
            </span>
            {([25, 50, 100, 0] as PageSizeOption[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setPageSize(size);
                  setPage(1);
                }}
                className={`border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                  pageSize === size
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                }`}
              >
                {size === 0 ? 'All' : size}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Sortable Data Table */}
      <section className="bento-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('tableName')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>Table Name</span>
                    {renderSortIcon('tableName')}
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('moduleName')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>Module</span>
                    {renderSortIcon('moduleName')}
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('rowCount')}
                    className="inline-flex items-center justify-end gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>Row Count</span>
                    {renderSortIcon('rowCount')}
                  </button>
                </th>
                <th className="w-[150px] px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('qaScore')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>QA Score</span>
                    {renderSortIcon('qaScore')}
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('lifecycle')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>Lifecycle</span>
                    {renderSortIcon('lifecycle')}
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('piiTier')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>PII</span>
                    {renderSortIcon('piiTier')}
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('constraintCount')}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-slate-900 dark:hover:text-zinc-100"
                  >
                    <span>Key Constraints</span>
                    {renderSortIcon('constraintCount')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
              {paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center font-mono text-xs text-slate-500 dark:text-zinc-500"
                  >
                    No tables match the active search and filter criteria.
                  </td>
                </tr>
              ) : (
                paginated.map((entity) => {
                  const isActive = selectedEntity?.tableName === entity.tableName;
                  const kpi = entityKpiByKey.get(`${entity.schema}.${entity.tableName}`);
                  const qaTone = kpi ? getScoreTone(kpi.overall_entity_score) : null;
                  return (
                    <tr
                      key={`${entity.schema}.${entity.tableName}`}
                      onClick={() => openInspector(entity.tableName)}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-sky-500/10 dark:bg-sky-500/10'
                          : 'hover:bg-[#f8fafc] dark:hover:bg-zinc-900/70'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs">
                        <span className="text-slate-400 dark:text-zinc-500">
                          {entity.schema}.
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-zinc-100">
                          {entity.tableName}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-zinc-400">
                        {entity.moduleName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-zinc-100">
                        {formatNumber(entity.rowCount)}
                      </td>
                      <td className="px-4 py-3">
                        {kpi && qaTone ? (
                          <div className="min-w-[116px]">
                            <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                              <span className={`font-semibold ${qaTone.text}`}>
                                {kpi.overall_entity_score.toFixed(1)}
                              </span>
                              <span className="text-[9px] text-slate-500 dark:text-zinc-400">
                                DQ {kpi.dq_score.toFixed(0)} · RI {kpi.relationship_score.toFixed(0)}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                              <div
                                className={`h-full ${qaTone.bar}`}
                                style={{
                                  width: `${Math.min(100, Math.max(0, kpi.overall_entity_score))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${LIFECYCLE_BADGE_CLASS[entity.lifecycle]}`}
                        >
                          {entity.lifecycle}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${PII_BADGE_CLASS[entity.piiTier]}`}
                        >
                          {entity.piiTier}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {entity.constraintCounts.fk > 0 && (
                            <span className="border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-sky-700 dark:text-sky-400">
                              {entity.constraintCounts.fk} FK
                            </span>
                          )}
                          {entity.constraintCounts.check > 0 && (
                            <span className="border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-emerald-700 dark:text-emerald-400">
                              {entity.constraintCounts.check} CHK
                            </span>
                          )}
                          {entity.constraintCounts.unique > 0 && (
                            <span className="border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-violet-700 dark:text-violet-400">
                              {entity.constraintCounts.unique} UQ
                            </span>
                          )}
                          {entity.constraintCounts.exclusion > 0 && (
                            <span className="border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-amber-700 dark:text-amber-400">
                              {entity.constraintCounts.exclusion} GiST
                            </span>
                          )}
                          {entity.rlsEnabled && (
                            <span className="border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-rose-700 dark:text-rose-400">
                              RLS
                            </span>
                          )}
                          {entity.isPartitioned && (
                            <span className="border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-cyan-700 dark:text-cyan-400">
                              PART
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        {pageSize !== 0 && sorted.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 font-mono text-[11px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            <span className="tabular-nums">
              Page <strong className="text-slate-900 dark:text-zinc-100">{safePage}</strong> of{' '}
              <strong className="text-slate-900 dark:text-zinc-100">{totalPages}</strong> (
              {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, sorted.length)} of {sorted.length})
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-7 items-center gap-1 border border-[#e2e8f0] bg-white px-2 text-[10px] font-medium text-slate-700 transition-colors hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-7 items-center gap-1 border border-[#e2e8f0] bg-white px-2 text-[10px] font-medium text-slate-700 transition-colors hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Entity Inspector Slide-Over */}
      <EntityInspectorDrawer
        entity={selectedEntity}
        onClose={closeInspector}
        onSelectTable={openInspector}
      />
    </div>
  );
}
