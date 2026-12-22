import { memo, type MouseEvent } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Database, Expand, ExternalLink, Layers, SplitSquareVertical } from 'lucide-react';
import type { RelationNodeKind } from '../../data/relationsData';
import type { LayoutDirection } from '../../utils/dagreLayout';

export interface RelationNodeData extends Record<string, unknown> {
  kind: RelationNodeKind;
  label: string;
  subtitle: string;
  schema: 'public' | 'analytics';
  badge: string;
  meta: string;
  tableName?: string;
  moduleId?: string;
  highlightState: 'default' | 'selected' | 'connected' | 'dimmed' | 'blast-1' | 'blast-2' | 'path';
  incomingCount: number;
  outgoingCount: number;
  layoutDirection?: LayoutDirection;
  onExpandModule?: (moduleId: string) => void;
}

export type RelationFlowNode = Node<RelationNodeData, 'relationNode'>;

function RelationCustomNodeInner({ data }: NodeProps<RelationFlowNode>) {
  const isModule = data.kind === 'module';
  const isExternal = data.kind === 'external';
  const isLookup = data.kind === 'lookup';
  const isPartition = data.kind === 'partition';
  const isAnalytics = data.schema === 'analytics';

  const borderClasses =
    data.highlightState === 'blast-1'
      ? 'border-amber-500 ring-2 ring-amber-500/35 dark:border-amber-400 dark:ring-amber-400/35'
      : data.highlightState === 'blast-2'
        ? 'border-rose-500 ring-2 ring-rose-500/35 dark:border-rose-400 dark:ring-rose-400/35'
        : data.highlightState === 'path'
          ? 'border-emerald-500 ring-2 ring-emerald-500/35 dark:border-emerald-400 dark:ring-emerald-400/35'
          : data.highlightState === 'selected'
            ? 'border-sky-500 ring-2 ring-sky-500/35 dark:border-sky-400 dark:ring-sky-400/35'
            : data.highlightState === 'connected'
              ? 'border-emerald-500 dark:border-emerald-400'
              : isModule
                ? isAnalytics
                  ? 'border-violet-500/55 dark:border-violet-400/50'
                  : 'border-slate-400 dark:border-zinc-600'
                : isExternal
                  ? 'border-dashed border-amber-500/60 dark:border-amber-400/50'
                  : isLookup
                    ? 'border-emerald-500/45 dark:border-emerald-400/40'
                    : isPartition
                      ? 'border-cyan-500/50 dark:border-cyan-400/45'
                      : 'border-[#e2e8f0] dark:border-[#27272a]';

  const bgClasses =
    data.highlightState === 'blast-1'
      ? 'bg-amber-50 dark:bg-amber-950/35'
      : data.highlightState === 'blast-2'
        ? 'bg-rose-50 dark:bg-rose-950/35'
        : data.highlightState === 'path'
          ? 'bg-emerald-50 dark:bg-emerald-950/35'
          : isModule
            ? isAnalytics
              ? 'bg-violet-50/90 dark:bg-violet-950/35'
              : 'bg-[#f1f5f9] dark:bg-[#18181b]'
            : isExternal
              ? 'bg-amber-50/60 dark:bg-amber-950/20'
              : isLookup
                ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                : isPartition
                  ? 'bg-cyan-50/50 dark:bg-cyan-950/20'
                  : 'bg-white dark:bg-[#111114]';

  const badgeClasses = isModule
    ? isAnalytics
      ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400'
      : 'border-slate-400/60 bg-white text-slate-700 dark:border-zinc-600 dark:bg-[#09090b] dark:text-zinc-300'
    : isExternal
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
      : isLookup
        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
        : isPartition
          ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400'
          : 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400';

  const opacityClasses =
    data.highlightState === 'dimmed' ? 'opacity-25' : 'opacity-100';

  const isHorizontal = data.layoutDirection === 'LR';
  const baseHandleClass =
    '!h-2 !w-2 !rounded-none !border !border-slate-400 !bg-white dark:!border-zinc-500 dark:!bg-[#09090b]';
  const hiddenHandleClass = '!h-1 !w-1 !border-0 !bg-transparent !opacity-0 !pointer-events-none';
  const tbHandleClass = isHorizontal ? hiddenHandleClass : baseHandleClass;
  const lrHandleClass = isHorizontal ? baseHandleClass : hiddenHandleClass;

  const handleExpandClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (data.moduleId && data.onExpandModule) {
      data.onExpandModule(data.moduleId);
    }
  };

  return (
    <div
      className={`group w-[232px] cursor-pointer border px-3 py-2.5 transition-opacity duration-150 ${borderClasses} ${bgClasses} ${opacityClasses}`}
    >
      {/* Bidirectional handles so orthogonal smoothstep edges always attach to facing sides */}
      <Handle type="target" position={Position.Top} id="t-in" className={tbHandleClass} />
      <Handle type="source" position={Position.Top} id="t-out" className={hiddenHandleClass} />
      <Handle type="source" position={Position.Bottom} id="b-out" className={tbHandleClass} />
      <Handle type="target" position={Position.Bottom} id="b-in" className={hiddenHandleClass} />
      <Handle type="target" position={Position.Left} id="l-in" className={lrHandleClass} />
      <Handle type="source" position={Position.Left} id="l-out" className={hiddenHandleClass} />
      <Handle type="source" position={Position.Right} id="r-out" className={lrHandleClass} />
      <Handle type="target" position={Position.Right} id="r-in" className={hiddenHandleClass} />

      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 border px-1 py-0.5 font-mono text-[9px] font-semibold tracking-wider uppercase ${badgeClasses}`}
        >
          {isModule ? (
            <Layers className="h-2.5 w-2.5" />
          ) : isExternal ? (
            <ExternalLink className="h-2.5 w-2.5" />
          ) : isPartition ? (
            <SplitSquareVertical className="h-2.5 w-2.5" />
          ) : (
            <Database className="h-2.5 w-2.5" />
          )}
          {data.badge}
        </span>
        <span className="font-mono text-[9px] tabular-nums text-slate-500 dark:text-zinc-500">
          {data.meta}
        </span>
      </div>

      <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {data.label}
      </div>
      <div className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-zinc-400">
        {data.subtitle}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#e2e8f0] pt-1.5 font-mono text-[9px] tabular-nums text-slate-500 dark:border-[#27272a] dark:text-zinc-500">
        <span>
          IN {data.incomingCount} · OUT {data.outgoingCount}
        </span>

        {data.highlightState === 'blast-1' && (
          <span className="border border-amber-500/50 bg-amber-500/15 px-1 py-0.5 text-[8px] font-bold text-amber-800 dark:text-amber-300">
            1° RESTRICT
          </span>
        )}
        {data.highlightState === 'blast-2' && (
          <span className="border border-rose-500/50 bg-rose-500/15 px-1 py-0.5 text-[8px] font-bold text-rose-800 dark:text-rose-300">
            2° RESTRICT
          </span>
        )}

        {isModule && data.moduleId && data.onExpandModule && (
          <button
            type="button"
            onClick={handleExpandClick}
            className="nodrag nopan inline-flex items-center gap-1 border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-800 transition-colors hover:border-sky-500 hover:text-sky-700 dark:border-zinc-600 dark:bg-[#09090b] dark:text-zinc-200 dark:hover:border-sky-400 dark:hover:text-sky-400"
          >
            <Expand className="h-2.5 w-2.5" />
            <span>Expand</span>
          </button>
        )}
      </div>
    </div>
  );
}

export const RelationCustomNode = memo(RelationCustomNodeInner);
