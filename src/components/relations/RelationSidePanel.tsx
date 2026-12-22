import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Expand,
  ExternalLink,
  GitFork,
  ShieldAlert,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ENTITY_BY_NAME } from '../../data/entitiesCatalog';
import type { RelationEdgeDef, RelationNodeDef } from '../../data/relationsData';
import {
  generateJoinSql,
  type BlastRadiusResult,
  type JoinPathResult,
  type JoinSqlMode,
} from '../../utils/graphTools';

interface RelationSidePanelProps {
  node: RelationNodeDef | null;
  nodeMap: ReadonlyMap<string, RelationNodeDef>;
  incomingEdges: readonly RelationEdgeDef[];
  outgoingEdges: readonly RelationEdgeDef[];
  isOverviewMode: boolean;
  blastRadiusMode: boolean;
  blastRadius: BlastRadiusResult | null;
  joinPath: JoinPathResult | null;
  joinSqlMode: JoinSqlMode;
  onChangeJoinSqlMode: (mode: JoinSqlMode) => void;
  onClearJoinPath: () => void;
  onCopySuccess: (message: string) => void;
  onSelectNode: (nodeId: string) => void;
  onExpandModule: (moduleId: string) => void;
  onClose: () => void;
}

function EdgeListSection({
  title,
  direction,
  edges,
  nodeMap,
  onSelectNode,
}: {
  title: string;
  direction: 'in' | 'out';
  edges: readonly RelationEdgeDef[];
  nodeMap: ReadonlyMap<string, RelationNodeDef>;
  onSelectNode: (nodeId: string) => void;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          {direction === 'out' ? (
            <ArrowUpRight className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
          ) : (
            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          )}
          {title}
        </span>
        <span className="tabular-nums">{edges.length}</span>
      </div>

      {edges.length === 0 ? (
        <div className="border border-[#e2e8f0] bg-[#f8fafc] px-3 py-3 font-mono text-[11px] text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-500">
          None in active graph scope.
        </div>
      ) : (
        <div className="space-y-2">
          {edges.map((edge) => {
            const peerId = direction === 'out' ? edge.target : edge.source;
            const peer = nodeMap.get(peerId);
            const isComposite = edge.edgeKind === 'composite_fk';
            const isEtl = edge.edgeKind === 'etl_lineage';
            const isPartition = edge.edgeKind === 'partition';

            return (
              <div
                key={edge.id}
                className="border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#27272a] dark:bg-[#09090b]"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectNode(peerId)}
                    className="truncate font-mono text-[11px] font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    {direction === 'out' ? '→ ' : '← '}
                    {peer?.label ?? peerId}
                  </button>
                  <div className="flex items-center gap-1">
                    {isComposite && (
                      <span className="border border-amber-500/40 bg-amber-500/10 px-1 py-0.5 font-mono text-[9px] font-semibold text-amber-700 dark:text-amber-400">
                        COMPOSITE
                      </span>
                    )}
                    {isEtl && (
                      <span className="border border-violet-500/40 bg-violet-500/10 px-1 py-0.5 font-mono text-[9px] font-semibold text-violet-700 dark:text-violet-400">
                        ETL
                      </span>
                    )}
                    {isPartition && (
                      <span className="border border-cyan-500/40 bg-cyan-500/10 px-1 py-0.5 font-mono text-[9px] font-semibold text-cyan-700 dark:text-cyan-400">
                        PART
                      </span>
                    )}
                    <span className="border border-[#e2e8f0] bg-white px-1 py-0.5 font-mono text-[9px] font-semibold text-slate-700 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300">
                      {edge.cardinality}
                    </span>
                  </div>
                </div>

                <div className="mt-1.5 font-mono text-[10px] font-medium break-all text-slate-900 dark:text-zinc-100">
                  {edge.constraintName}
                </div>
                <code className="mt-1 block overflow-x-auto bg-white px-2 py-1 font-mono text-[10px] text-slate-600 dark:bg-[#111114] dark:text-zinc-400">
                  {edge.fkColumns}
                </code>
                <div className="mt-1.5 text-[10px] leading-snug text-slate-500 dark:text-zinc-400">
                  {edge.description}
                </div>
                <div className="mt-2 inline-block border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {edge.policy}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function RelationSidePanel({
  node,
  nodeMap,
  incomingEdges,
  outgoingEdges,
  isOverviewMode,
  blastRadiusMode,
  blastRadius,
  joinPath,
  joinSqlMode,
  onChangeJoinSqlMode,
  onClearJoinPath,
  onCopySuccess,
  onSelectNode,
  onExpandModule,
  onClose,
}: RelationSidePanelProps) {
  const [copiedSql, setCopiedSql] = useState(false);

  const canDrillIntoModule =
    Boolean(node?.moduleId) &&
    (isOverviewMode
      ? node?.kind === 'module'
      : node?.kind === 'external' || node?.kind === 'lookup');

  const isInCatalog = node?.tableName ? ENTITY_BY_NAME.has(node.tableName) : false;

  const joinSql = joinPath ? generateJoinSql(joinPath, joinSqlMode) : '';

  const handleCopySql = async () => {
    if (!joinSql) return;
    try {
      await navigator.clipboard.writeText(joinSql);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = joinSql;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedSql(true);
    onCopySuccess('Shortest-path JOIN SQL copied to clipboard.');
    window.setTimeout(() => setCopiedSql(false), 1800);
  };

  return (
    <aside className="flex h-full w-full flex-col border-t border-[#e2e8f0] bg-white xl:w-[400px] xl:shrink-0 xl:border-t-0 xl:border-l dark:border-[#27272a] dark:bg-[#111114]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#e2e8f0] p-4 dark:border-[#27272a]">
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            {node
              ? `${node.badge} · ${node.schema.toUpperCase()}`
              : 'SHORTEST-PATH JOIN FINDER'}
          </div>
          <h4 className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100">
            {node ? node.label : `${joinPath?.tables[0]} → ${joinPath?.tables[joinPath.tables.length - 1]}`}
          </h4>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
            {node
              ? `${node.subtitle} · ${node.meta}`
              : `${joinPath?.hops.length ?? 0} FK hops via BFS traversal`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close relation inspector"
          className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#e2e8f0] text-slate-500 hover:border-slate-900 hover:text-slate-900 dark:border-[#27272a] dark:text-zinc-400 dark:hover:border-zinc-200 dark:hover:text-zinc-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Action links */}
      {node && (canDrillIntoModule || isInCatalog) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 dark:border-[#27272a] dark:bg-[#09090b]">
          {canDrillIntoModule && node.moduleId && (
            <button
              type="button"
              onClick={() => onExpandModule(node.moduleId!)}
              className="inline-flex items-center gap-1.5 border border-slate-900 bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-semibold text-white transition-opacity hover:opacity-90 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
            >
              <Expand className="h-3 w-3" />
              <span>
                {node.kind === 'module'
                  ? 'Expand Module Tables'
                  : `Open ${node.moduleId} Module`}
              </span>
            </button>
          )}

          {isInCatalog && node.tableName && (
            <Link
              to={`/entities?table=${encodeURIComponent(node.tableName)}`}
              className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-sky-700 hover:underline dark:text-sky-400"
            >
              <span>Inspect in Entities</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* Shortest-Path Join SQL Panel */}
        {joinPath && (
          <section className="space-y-2.5 border border-emerald-500/40 bg-emerald-50/40 p-3.5 dark:border-emerald-400/35 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
                <GitFork className="h-3.5 w-3.5" />
                <span>
                  Shortest Join Path ({joinPath.hops.length}{' '}
                  {joinPath.hops.length === 1 ? 'hop' : 'hops'})
                </span>
              </div>
              <button
                type="button"
                onClick={onClearJoinPath}
                className="font-mono text-[9px] text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Clear
              </button>
            </div>

            <div className="font-mono text-[10px] text-slate-700 dark:text-zinc-300">
              {joinPath.tables.join(' → ')}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['auto', 'INNER JOIN', 'LEFT JOIN'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeJoinSqlMode(mode)}
                    className={`border px-1.5 py-0.5 font-mono text-[9px] font-semibold transition-colors ${
                      joinSqlMode === mode
                        ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                        : 'border-[#e2e8f0] bg-white text-slate-600 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400'
                    }`}
                  >
                    {mode === 'auto' ? 'Auto' : mode.replace(' JOIN', '')}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 border border-[#e2e8f0] bg-white px-2 py-0.5 font-mono text-[9px] font-semibold text-slate-800 hover:border-emerald-500 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-200 dark:hover:border-emerald-400"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>

            <pre className="max-h-56 overflow-auto border border-[#e2e8f0] bg-white p-2.5 font-mono text-[10px] leading-relaxed text-slate-800 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-200">
              {joinSql}
            </pre>
          </section>
        )}

        {/* Blast-Radius Protection Panel */}
        {blastRadiusMode && node && blastRadius && (
          <section className="space-y-3 border border-amber-500/45 bg-amber-50/40 p-3.5 dark:border-amber-400/35 dark:bg-amber-950/20">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-amber-800 uppercase dark:text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                ON DELETE RESTRICT Blast Radius
              </span>
              <span className="border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tabular-nums text-rose-700 dark:text-rose-300">
                {blastRadius.totalProtected} PROTECTED
              </span>
            </div>

            <div className="font-mono text-[10px] text-slate-700 dark:text-zinc-300">
              <strong className="text-amber-700 dark:text-amber-400">
                {blastRadius.directTables.length}
              </strong>{' '}
              direct (1°) +{' '}
              <strong className="text-rose-700 dark:text-rose-400">
                {blastRadius.indirectTables.length}
              </strong>{' '}
              indirect (2°) ={' '}
              <strong>{blastRadius.totalProtected}</strong>{' '}
              {blastRadius.scope === 'catalog'
                ? 'tables across full 273-table schema'
                : 'nodes on active canvas'}
            </div>

            {blastRadius.directTables.length > 0 && (
              <div>
                <div className="mb-1 font-mono text-[9px] font-semibold text-amber-700 uppercase dark:text-amber-400">
                  1° Direct Dependents ({blastRadius.directTables.length})
                </div>
                <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
                  {blastRadius.directTables.map((t) => (
                    <span
                      key={t}
                      className="border border-amber-500/40 bg-white px-1.5 py-0.5 font-mono text-[9px] text-amber-800 dark:bg-[#09090b] dark:text-amber-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {blastRadius.indirectTables.length > 0 && (
              <div>
                <div className="mb-1 font-mono text-[9px] font-semibold text-rose-700 uppercase dark:text-rose-400">
                  2° Indirect Dependents ({blastRadius.indirectTables.length})
                </div>
                <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
                  {blastRadius.indirectTables.map((t) => (
                    <span
                      key={t}
                      className="border border-rose-500/40 bg-white px-1.5 py-0.5 font-mono text-[9px] text-rose-800 dark:bg-[#09090b] dark:text-rose-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Standard Incoming / Outgoing Edges when a node is selected */}
        {node && (
          <>
            <EdgeListSection
              title="Outgoing Foreign Keys"
              direction="out"
              edges={outgoingEdges}
              nodeMap={nodeMap}
              onSelectNode={onSelectNode}
            />
            <EdgeListSection
              title="Incoming Foreign Keys"
              direction="in"
              edges={incomingEdges}
              nodeMap={nodeMap}
              onSelectNode={onSelectNode}
            />
          </>
        )}
      </div>
    </aside>
  );
}
