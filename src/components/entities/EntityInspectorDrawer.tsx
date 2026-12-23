import { Activity, ArrowRight, KeyRound, Lock, ShieldCheck, Table2 } from 'lucide-react';
import { useLiveQa } from '../../context/LiveQaContext';
import {
  ENTITY_BY_NAME,
  type EntityRecord,
  type LifecycleKind,
  type PiiTier,
} from '../../data/entitiesCatalog';
import { getScoreTone } from '../../data/liveQaTypes';
import { formatNumber } from '../../data/talentraMetrics';
import { SlideOverDrawer } from '../SlideOverDrawer';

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

interface EntityInspectorDrawerProps {
  entity: EntityRecord | null;
  onClose: () => void;
  onSelectTable: (tableName: string) => void;
}

export function EntityInspectorDrawer({
  entity,
  onClose,
  onSelectTable,
}: EntityInspectorDrawerProps) {
  const { entityKpiByKey, snapshot } = useLiveQa();
  const kpi = entity ? entityKpiByKey.get(`${entity.schema}.${entity.tableName}`) ?? null : null;

  return (
    <SlideOverDrawer
      open={Boolean(entity)}
      onClose={onClose}
      eyebrow={
        entity
          ? `ENTITY INSPECTOR · ${entity.moduleName.toUpperCase()}`
          : undefined
      }
      title={entity ? `${entity.schema}.${entity.tableName}` : ''}
      headerBadges={
        entity ? (
          <>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${LIFECYCLE_BADGE_CLASS[entity.lifecycle]}`}
            >
              {entity.lifecycle}
            </span>
            <span
              className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${PII_BADGE_CLASS[entity.piiTier]}`}
            >
              PII: {entity.piiTier}
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              {formatNumber(entity.rowCount)} ROWS
            </span>
            {entity.rlsEnabled ? (
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                <Lock className="mr-1 inline h-3 w-3" />
                RLS ({entity.rlsPolicyCount} policies)
              </span>
            ) : (
              <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-500">
                RLS OFF
              </span>
            )}
          </>
        ) : null
      }
    >
      {entity && (
        <div className="space-y-5">
          {/* Live QA Entity Scorecard */}
          {kpi && (() => {
            const dqTone = getScoreTone(kpi.dq_score);
            const relTone = getScoreTone(kpi.relationship_score);
            const overallTone = getScoreTone(kpi.overall_entity_score);
            return (
              <section className="bento-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                    <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Live QA Entity Scorecard · Run #{snapshot.runId ?? '—'}</span>
                  </div>
                  <span
                    className={`border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${overallTone.badge}`}
                  >
                    OVERALL {kpi.overall_entity_score.toFixed(1)} / 100
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Data Quality */}
                  <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#27272a] dark:bg-[#09090b]">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-semibold text-slate-700 uppercase dark:text-zinc-300">
                        Data Quality
                      </span>
                      <span className={`font-semibold tabular-nums ${dqTone.text}`}>
                        {kpi.dq_score.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                      <div
                        className={`h-full ${dqTone.bar}`}
                        style={{ width: `${Math.min(100, Math.max(0, kpi.dq_score))}%` }}
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1 font-mono text-[9px] text-slate-500 dark:text-zinc-400">
                      <div>
                        <div className="uppercase">Comp</div>
                        <div className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {kpi.completeness_pct.toFixed(0)}%
                        </div>
                      </div>
                      <div>
                        <div className="uppercase">Valid</div>
                        <div className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {kpi.validity_pct.toFixed(0)}%
                        </div>
                      </div>
                      <div>
                        <div className="uppercase">Unique</div>
                        <div className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {kpi.uniqueness_pct.toFixed(0)}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Relationships */}
                  <div className="border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#27272a] dark:bg-[#09090b]">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-semibold text-slate-700 uppercase dark:text-zinc-300">
                        Relationships
                      </span>
                      <span className={`font-semibold tabular-nums ${relTone.text}`}>
                        {kpi.relationship_score.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#e2e8f0] dark:bg-[#27272a]">
                      <div
                        className={`h-full ${relTone.bar}`}
                        style={{ width: `${Math.min(100, Math.max(0, kpi.relationship_score))}%` }}
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1 font-mono text-[9px] text-slate-500 dark:text-zinc-400">
                      <div>
                        <div className="uppercase">In</div>
                        <div className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {kpi.incoming_fks}
                        </div>
                      </div>
                      <div>
                        <div className="uppercase">Out</div>
                        <div className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {kpi.outgoing_fks}
                        </div>
                      </div>
                      <div>
                        <div className="uppercase">Orph</div>
                        <div
                          className={`font-semibold tabular-nums ${
                            kpi.orphan_count > 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-900 dark:text-zinc-100'
                          }`}
                        >
                          {kpi.orphan_count}
                        </div>
                      </div>
                      <div>
                        <div className="uppercase">Comp</div>
                        <div className="font-semibold text-slate-900 dark:text-zinc-100">
                          {kpi.composite_fk_status}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}

          {/* Primary Key */}
          <section className="bento-card p-4">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <KeyRound className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Primary Key</span>
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100">
              {entity.primaryKey}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
              <span>{entity.columnCount} columns</span>
              <span>·</span>
              <span>{entity.constraintCounts.fk} FKs</span>
              <span>·</span>
              <span>{entity.constraintCounts.check} CHECKs</span>
              <span>·</span>
              <span>{entity.constraintCounts.unique} UNIQUEs</span>
              <span>·</span>
              <span>{entity.constraintCounts.exclusion} EXCLUDEs</span>
            </div>
          </section>

          {/* Key Columns */}
          <section className="bento-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3 dark:border-[#27272a]">
              <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                <Table2 className="h-3.5 w-3.5" />
                <span>Key Columns</span>
              </div>
              <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-400">
                SHOWING {entity.keyColumns.length} OF {entity.columnCount}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Column</th>
                    <th className="px-4 py-2 font-medium">Type</th>
                    <th className="px-4 py-2 font-medium">Null</th>
                    <th className="px-4 py-2 font-medium">Tags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0] font-mono text-[11px] dark:divide-[#27272a]">
                  {entity.keyColumns.map((col) => (
                    <tr key={col.name}>
                      <td className="px-4 py-2 font-medium text-slate-900 dark:text-zinc-100">
                        {col.name}
                      </td>
                      <td className="px-4 py-2 text-slate-600 dark:text-zinc-400">
                        {col.dataType}
                      </td>
                      <td className="px-4 py-2 text-slate-500 dark:text-zinc-500">
                        {col.nullable ? 'NULL' : 'NOT NULL'}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex flex-wrap gap-1">
                          {col.tags.length === 0 ? (
                            <span className="text-slate-400 dark:text-zinc-600">—</span>
                          ) : (
                            col.tags.map((tag) => (
                              <span
                                key={tag}
                                className={`border px-1 py-0.5 text-[9px] font-semibold ${
                                  tag === 'PK'
                                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                    : tag === 'FK'
                                      ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400'
                                      : 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400'
                                }`}
                              >
                                {tag}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Foreign Keys */}
          <section className="bento-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3 dark:border-[#27272a]">
              <span className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Foreign Keys
              </span>
              <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-400">
                {entity.foreignKeys.length} TOTAL
              </span>
            </div>

            {entity.foreignKeys.length === 0 ? (
              <div className="px-4 py-5 font-mono text-xs text-slate-500 dark:text-zinc-500">
                No outgoing foreign keys declared on this table.
              </div>
            ) : (
              <div className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
                {entity.foreignKeys.map((fk) => {
                  const targetExists = ENTITY_BY_NAME.has(fk.targetTable);
                  return (
                    <div key={fk.name} className="px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-zinc-100">
                          {fk.name}
                        </span>
                        <span className="border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                          UPD {fk.onUpdate} / DEL {fk.onDelete}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                        <span>({fk.columns.join(', ')})</span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                        {targetExists ? (
                          <button
                            type="button"
                            onClick={() => onSelectTable(fk.targetTable)}
                            className="border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 font-medium text-sky-700 transition-colors hover:border-sky-500 hover:bg-sky-500/20 dark:text-sky-400"
                          >
                            {fk.targetSchema}.{fk.targetTable}
                          </button>
                        ) : (
                          <span className="text-slate-700 dark:text-zinc-300">
                            {fk.targetSchema}.{fk.targetTable}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Indexes */}
          <section className="bento-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3 dark:border-[#27272a]">
              <span className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Indexes
              </span>
              <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-400">
                {entity.indexes.length} VALID
              </span>
            </div>

            {entity.indexes.length === 0 ? (
              <div className="px-4 py-5 font-mono text-xs text-slate-500 dark:text-zinc-500">
                No indexes reported.
              </div>
            ) : (
              <div className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
                {entity.indexes.map((idx) => (
                  <div key={idx.name} className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-zinc-100">
                        {idx.name}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="border border-[#e2e8f0] bg-[#f8fafc] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
                          {idx.method}
                        </span>
                        {idx.isUnique && (
                          <span className="border border-violet-500/40 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-violet-700 dark:text-violet-400">
                            UNIQUE
                          </span>
                        )}
                        {idx.isPartial && (
                          <span className="border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-700 dark:text-amber-400">
                            PARTIAL
                          </span>
                        )}
                      </div>
                    </div>
                    <code className="mt-1.5 block overflow-x-auto bg-[#f8fafc] px-2.5 py-1.5 font-mono text-[10px] text-slate-600 dark:bg-[#09090b] dark:text-zinc-400">
                      {idx.definition}
                    </code>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Audit & Governance Rules */}
          <section className="bento-card p-4">
            <div className="mb-2.5 flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Audit &amp; Governance Rules</span>
            </div>
            <ul className="space-y-1.5">
              {entity.auditRules.map((rule) => (
                <li
                  key={rule}
                  className="border-l-2 border-slate-400/60 bg-[#f8fafc] px-3 py-2 font-mono text-[11px] text-slate-700 dark:border-zinc-600 dark:bg-[#09090b] dark:text-zinc-300"
                >
                  {rule}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </SlideOverDrawer>
  );
}
