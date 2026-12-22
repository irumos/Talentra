import { useMemo, useState } from 'react';
import { ArrowRight, Clock, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BTREE_GIST_EXCLUSIONS,
  LOCK_PROTOCOLS,
} from '../../data/relationsData';

type SchemaScope = 'all' | 'public' | 'analytics';

export function ConcurrencyExclusionPanel() {
  const [schemaFilter, setSchemaFilter] = useState<SchemaScope>('all');

  const exclusions = useMemo(() => {
    if (schemaFilter === 'all') return BTREE_GIST_EXCLUSIONS;
    return BTREE_GIST_EXCLUSIONS.filter((item) => item.schema === schemaFilter);
  }, [schemaFilter]);

  return (
    <div className="space-y-4">
      {/* Deterministic Lock-Ordering Protocols */}
      <section className="bento-card p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <Lock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>Deadlock Prevention · Canonical Row Locking</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Deterministic Lock-Ordering Protocols
            </h3>
          </div>
          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            {LOCK_PROTOCOLS.length} PROTOCOLS
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {LOCK_PROTOCOLS.map((protocol) => (
            <article
              key={protocol.id}
              className="flex flex-col justify-between border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]"
            >
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-500">
                    {protocol.module}
                  </span>
                  <span className="border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sky-700 dark:text-sky-400">
                    {protocol.lockMode}
                  </span>
                </div>

                <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {protocol.title}
                </h4>

                {/* Step chain */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {protocol.chain.map((step, idx) => (
                    <span key={step} className="inline-flex items-center gap-1.5">
                      <code className="border border-[#e2e8f0] bg-white px-2 py-1 font-mono text-[10px] font-semibold text-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-100">
                        {step}
                      </code>
                      {idx < protocol.chain.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                      )}
                    </span>
                  ))}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                  {protocol.invariant}
                </p>
              </div>

              <div className="mt-3 border-t border-[#e2e8f0] pt-2.5 dark:border-[#27272a]">
                <code className="block truncate font-mono text-[10px] text-slate-500 dark:text-zinc-500">
                  {protocol.fnName}
                </code>
                <div className="mt-1 text-[10px] text-slate-500 dark:text-zinc-400">
                  {protocol.note}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 15 btree_gist Exclusion Constraints */}
      <section className="bento-card p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Temporal Non-Overlap · Half-Open [start, end)</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
              15 btree_gist Exclusion Constraints
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: 'All 15' },
                { key: 'public', label: 'public 12' },
                { key: 'analytics', label: 'analytics 3' },
              ] as const
            ).map((opt) => {
              const active = schemaFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSchemaFilter(opt.key)}
                  className={`border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {exclusions.map((ex) => (
            <article
              key={ex.id}
              className="flex flex-col justify-between border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/entities?table=${encodeURIComponent(ex.tableName)}`}
                    className="truncate font-mono text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    {ex.schema}.{ex.tableName}
                  </Link>
                  <span
                    className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                      ex.schema === 'analytics'
                        ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {ex.schema}
                  </span>
                </div>

                <div className="mt-1.5 truncate font-mono text-[10px] font-medium text-slate-800 dark:text-zinc-200">
                  {ex.constraintName}
                </div>

                <div className="mt-2.5 space-y-1 bg-white p-2.5 font-mono text-[10px] dark:bg-[#111114]">
                  <div className="text-slate-500 dark:text-zinc-500">
                    KEYS: <span className="text-slate-900 dark:text-zinc-200">{ex.scopeKeys}</span>
                  </div>
                  <div className="break-all text-slate-600 dark:text-zinc-300">
                    RANGE: {ex.rangeExpression}
                  </div>
                  {ex.whereClause && (
                    <div className="break-all text-amber-700 dark:text-amber-400">
                      WHERE {ex.whereClause}
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-2.5 text-[11px] leading-snug text-slate-600 dark:text-zinc-400">
                {ex.guarantee}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
