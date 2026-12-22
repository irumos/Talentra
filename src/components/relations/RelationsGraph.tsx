import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getNodesBounds,
  getViewportForBounds,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useUpdateNodeInternals,
  type Edge,
  type NodeMouseHandler,
  type OnNodeDrag,
  type XYPosition,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng } from 'html-to-image';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Download,
  Eye,
  EyeOff,
  GitFork,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { ENTITIES_CATALOG } from '../../data/entitiesCatalog';
import {
  ALL_281_SEARCH_TABLES,
  DRILLDOWN_MODULE_OPTIONS,
  RELATION_EDGES,
  RELATION_NODES,
  buildModuleSubgraph,
  tableNodeId,
  type EdgeKind,
  type RelationEdgeDef,
  type RelationNodeDef,
  type SearchableTableEntry,
} from '../../data/relationsData';
import { useAutoLayout } from '../../hooks/useAutoLayout';
import type { LayoutDirection, LayoutEdgeInput } from '../../utils/dagreLayout';
import {
  computeBlastRadius,
  findShortestJoinPath,
  generateMermaidErd,
  type JoinSqlMode,
} from '../../utils/graphTools';
import {
  RelationCustomNode,
  type RelationFlowNode,
} from './RelationCustomNode';
import { RelationSidePanel } from './RelationSidePanel';

type OverviewFilter = 'all' | 'table' | 'module';

const nodeTypes = {
  relationNode: RelationCustomNode,
};

const OVERVIEW_DEFAULT_POSITIONS: ReadonlyMap<string, XYPosition> = new Map(
  RELATION_NODES.map((n) => [n.id, { x: n.position.x, y: n.position.y }]),
);

const JOIN_CORE_TABLES = [
  'user_account',
  'organisation',
  'candidate_profile',
  'job_requirement',
  'job_application',
  'sourcing_request',
  'licence',
  'payment_order',
];

const ALL_JOIN_TABLE_NAMES: readonly string[] = [
  ...JOIN_CORE_TABLES,
  ...ENTITIES_CATALOG.map((e) => e.tableName)
    .filter((name) => !JOIN_CORE_TABLES.includes(name))
    .sort(),
];

interface ActiveVisualEdge {
  id: string;
  source: string;
  target: string;
  edgeKind: EdgeKind;
  label: string;
}

function resolveFacingHandles(
  sourcePos: XYPosition | undefined,
  targetPos: XYPosition | undefined,
  direction: LayoutDirection,
): { sourceHandle: string; targetHandle: string } {
  if (!sourcePos || !targetPos) {
    return direction === 'LR'
      ? { sourceHandle: 'r-out', targetHandle: 'l-in' }
      : { sourceHandle: 'b-out', targetHandle: 't-in' };
  }

  if (direction === 'LR') {
    if (sourcePos.x <= targetPos.x) {
      return { sourceHandle: 'r-out', targetHandle: 'l-in' };
    }
    return { sourceHandle: 'l-out', targetHandle: 'r-in' };
  }

  if (sourcePos.y <= targetPos.y) {
    return { sourceHandle: 'b-out', targetHandle: 't-in' };
  }
  return { sourceHandle: 't-out', targetHandle: 'b-in' };
}

function toFlowNode(
  def: RelationNodeDef,
  incomingCount: number,
  outgoingCount: number,
  direction: LayoutDirection,
  onExpandModule: (moduleId: string) => void,
): RelationFlowNode {
  return {
    id: def.id,
    type: 'relationNode',
    position: { ...def.position },
    sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
    targetPosition: direction === 'LR' ? Position.Left : Position.Top,
    data: {
      kind: def.kind,
      label: def.label,
      subtitle: def.subtitle,
      schema: def.schema,
      badge: def.badge,
      meta: def.meta,
      tableName: def.tableName,
      moduleId: def.moduleId,
      highlightState: 'default',
      incomingCount,
      outgoingCount,
      layoutDirection: direction,
      onExpandModule,
    },
  };
}

function RelationsGraphInner() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();
  const { fitView } = useReactFlow();
  const lastHandledParamsRef = useRef<string>('');
  const updateNodeInternals = useUpdateNodeInternals();

  const {
    autoBeautify,
    setAutoBeautify,
    direction,
    setDirection,
    captureManualPosition,
    captureSnapshot,
    computeLayout,
    restoreManualPositions,
  } = useAutoLayout();

  const [activeModuleId, setActiveModuleId] = useState<string>('overview');
  const [overviewFilter, setOverviewFilter] = useState<OverviewFilter>('all');
  const [showLookups, setShowLookups] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('tbl-sourcing_request');
  const [pendingFocusNodeId, setPendingFocusNodeId] = useState<string | null>(null);

  // New interactive architecture tools state
  const [blastRadiusMode, setBlastRadiusMode] = useState<boolean>(false);
  const [joinFrom, setJoinFrom] = useState<string>('');
  const [joinTo, setJoinTo] = useState<string>('');
  const [joinSqlMode, setJoinSqlMode] = useState<JoinSqlMode>('auto');
  const [toast, setToast] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState<boolean>(false);

  // 281-table search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const flowWrapperRef = useRef<HTMLDivElement | null>(null);

  const isOverviewMode = activeModuleId === 'overview';
  const viewKey = isOverviewMode ? 'overview' : activeModuleId;

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleExpandModule = useCallback((moduleId: string) => {
    setActiveModuleId(moduleId);
    setSelectedNodeId(null);
    if (moduleId === 'master-data') setShowLookups(true);
  }, []);

  // Honor deep-link query params from Spotlight (?module=, ?focus=, ?beautify=on)
  useEffect(() => {
    const focusParam = searchParams.get('focus');
    const moduleParam = searchParams.get('module');
    const beautifyParam = searchParams.get('beautify');
    if (!focusParam && !moduleParam && !beautifyParam) return;

    const signature = `${focusParam ?? ''}|${moduleParam ?? ''}|${beautifyParam ?? ''}`;
    if (lastHandledParamsRef.current === signature) return;
    lastHandledParamsRef.current = signature;

    if (beautifyParam === 'on') {
      setAutoBeautify(true);
    }

    if (focusParam) {
      const entry = ALL_281_SEARCH_TABLES.find((t) => t.tableName === focusParam);
      if (entry) {
        setSearchQuery(entry.tableName);
        if (entry.isLookup) setShowLookups(true);
        const coreId = `tbl-${entry.tableName}`;
        const physId = tableNodeId(entry.schema, entry.tableName);
        if (
          !entry.isPartition &&
          !entry.isLookup &&
          RELATION_NODES.some((n) => n.id === coreId)
        ) {
          setActiveModuleId('overview');
          setOverviewFilter('all');
          setSelectedNodeId(coreId);
          setPendingFocusNodeId(coreId);
        } else {
          setActiveModuleId(entry.moduleId);
          setSelectedNodeId(physId);
          setPendingFocusNodeId(physId);
        }
      }
    } else if (moduleParam && DRILLDOWN_MODULE_OPTIONS.some((m) => m.id === moduleParam)) {
      if (moduleParam === 'master-data') setShowLookups(true);
      setActiveModuleId(moduleParam);
      setSelectedNodeId(null);
    }

    const next = new URLSearchParams(searchParams);
    next.delete('focus');
    next.delete('module');
    next.delete('beautify');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, setAutoBeautify]);

  // Build active graph dataset
  const activeDataset = useMemo(() => {
    if (isOverviewMode) {
      const visualEdges: ActiveVisualEdge[] = RELATION_EDGES.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        edgeKind: e.edgeKind,
        label: e.cardinality,
      }));
      return {
        nodeDefs: RELATION_NODES,
        allEdges: RELATION_EDGES,
        visualEdges,
        hiddenLookupFkCount: 0,
        hiddenLookupTableCount: 0,
        moduleTableCount: 18,
        externalTableCount: 0,
      };
    }

    const subgraph = buildModuleSubgraph(activeModuleId, showLookups);
    return {
      nodeDefs: subgraph.nodes,
      allEdges: subgraph.allEdges,
      visualEdges: subgraph.visualEdges.map((ve) => ({
        id: ve.id,
        source: ve.source,
        target: ve.target,
        edgeKind: ve.edgeKind,
        label: ve.label,
      })),
      hiddenLookupFkCount: subgraph.hiddenLookupFkCount,
      hiddenLookupTableCount: subgraph.hiddenLookupTableCount,
      moduleTableCount: subgraph.moduleTableCount,
      externalTableCount: subgraph.externalTableCount,
    };
  }, [isOverviewMode, activeModuleId, showLookups]);

  const layoutEdgeInputs = useMemo<readonly LayoutEdgeInput[]>(
    () =>
      activeDataset.visualEdges.map((ve) => ({
        id: ve.id,
        source: ve.source,
        target: ve.target,
        edgeKind: ve.edgeKind,
      })),
    [activeDataset.visualEdges],
  );

  const nodeDefMap = useMemo<ReadonlyMap<string, RelationNodeDef>>(
    () => new Map(activeDataset.nodeDefs.map((n) => [n.id, n])),
    [activeDataset.nodeDefs],
  );

  const buildFreshNodes = useCallback(
    (dir: LayoutDirection, useBeautify: boolean) => {
      const incomingMap = new Map<string, number>();
      const outgoingMap = new Map<string, number>();
      for (const edge of activeDataset.allEdges) {
        outgoingMap.set(edge.source, (outgoingMap.get(edge.source) ?? 0) + 1);
        incomingMap.set(edge.target, (incomingMap.get(edge.target) ?? 0) + 1);
      }

      const rawNodes = activeDataset.nodeDefs.map((def) =>
        toFlowNode(
          def,
          incomingMap.get(def.id) ?? 0,
          outgoingMap.get(def.id) ?? 0,
          dir,
          handleExpandModule,
        ),
      );

      if (useBeautify) {
        return computeLayout(rawNodes, layoutEdgeInputs, dir);
      }

      const fallbackNodes = isOverviewMode
        ? rawNodes
        : computeLayout(rawNodes, layoutEdgeInputs, dir);
      const fallbackMap = isOverviewMode
        ? OVERVIEW_DEFAULT_POSITIONS
        : new Map(fallbackNodes.map((n) => [n.id, n.position]));
      return restoreManualPositions(viewKey, fallbackNodes, fallbackMap);
    },
    [
      activeDataset,
      layoutEdgeInputs,
      isOverviewMode,
      viewKey,
      handleExpandModule,
      computeLayout,
      restoreManualPositions,
    ],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<RelationFlowNode>(
    buildFreshNodes(direction, autoBeautify),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const smoothFit = useCallback(() => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        fitView({ padding: 0.15, duration: 400 });
      });
    });
  }, [fitView]);

  // Re-layout on module/lookup change
  useEffect(() => {
    const fresh = buildFreshNodes(direction, autoBeautify);
    setNodes(fresh);
    updateNodeInternals(fresh.map((n) => n.id));
    if (!pendingFocusNodeId) {
      smoothFit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDataset]);

  // Pan/zoom to searched node
  useEffect(() => {
    if (!pendingFocusNodeId) return;
    const exists = nodes.some((n) => n.id === pendingFocusNodeId);
    if (!exists) return;

    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        fitView({
          nodes: [{ id: pendingFocusNodeId }],
          duration: 480,
          maxZoom: 1.25,
          padding: 0.6,
        });
        setPendingFocusNodeId(null);
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pendingFocusNodeId, nodes, fitView]);

  // Toggle Auto-Beautify ON / OFF
  const handleToggleBeautify = useCallback(() => {
    if (autoBeautify) {
      setAutoBeautify(false);
      setNodes((current) => {
        const restored = restoreManualPositions(
          viewKey,
          current.map((n) => ({
            ...n,
            sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
            targetPosition: direction === 'LR' ? Position.Left : Position.Top,
            data: { ...n.data, layoutDirection: direction },
          })),
          isOverviewMode ? OVERVIEW_DEFAULT_POSITIONS : undefined,
        );
        updateNodeInternals(restored.map((n) => n.id));
        return restored;
      });
      smoothFit();
    } else {
      setAutoBeautify(true);
      setNodes((current) => {
        captureSnapshot(viewKey, current);
        const beautified = computeLayout(
          current.map((n) => ({
            ...n,
            data: { ...n.data, layoutDirection: direction },
          })),
          layoutEdgeInputs,
          direction,
        );
        updateNodeInternals(beautified.map((n) => n.id));
        return beautified;
      });
      smoothFit();
    }
  }, [
    autoBeautify,
    setAutoBeautify,
    direction,
    viewKey,
    isOverviewMode,
    layoutEdgeInputs,
    captureSnapshot,
    computeLayout,
    restoreManualPositions,
    setNodes,
    updateNodeInternals,
    smoothFit,
  ]);

  const handleDirectionChange = useCallback(
    (nextDir: LayoutDirection) => {
      if (nextDir === direction) return;
      setDirection(nextDir);
      setNodes((current) => {
        const withDir = current.map((n) => ({
          ...n,
          sourcePosition: nextDir === 'LR' ? Position.Right : Position.Bottom,
          targetPosition: nextDir === 'LR' ? Position.Left : Position.Top,
          data: { ...n.data, layoutDirection: nextDir },
        }));
        const laidOut = autoBeautify
          ? computeLayout(withDir, layoutEdgeInputs, nextDir)
          : withDir;
        updateNodeInternals(laidOut.map((n) => n.id));
        return laidOut;
      });
      smoothFit();
    },
    [direction, setDirection, autoBeautify, computeLayout, layoutEdgeInputs, setNodes, updateNodeInternals, smoothFit],
  );

  const handleReAlignNow = useCallback(() => {
    setNodes((current) => {
      if (!autoBeautify) captureSnapshot(viewKey, current);
      const aligned = computeLayout(
        current.map((n) => ({
          ...n,
          data: { ...n.data, layoutDirection: direction },
        })),
        layoutEdgeInputs,
        direction,
      );
      updateNodeInternals(aligned.map((n) => n.id));
      return aligned;
    });
    if (isOverviewMode) setOverviewFilter('all');
    smoothFit();
  }, [autoBeautify, viewKey, direction, layoutEdgeInputs, isOverviewMode, captureSnapshot, computeLayout, setNodes, updateNodeInternals, smoothFit]);

  const handleNodeDragStop: OnNodeDrag<RelationFlowNode> = useCallback(
    (_, node) => {
      if (!autoBeautify) {
        captureManualPosition(viewKey, node.id, node.position);
      }
    },
    [autoBeautify, viewKey, captureManualPosition],
  );

  // Diagram Export: PNG (html-to-image on React Flow viewport)
  const handleExportPng = useCallback(async () => {
    const viewportEl = flowWrapperRef.current?.querySelector(
      '.react-flow__viewport',
    ) as HTMLElement | null;
    if (!viewportEl) {
      showToast('Viewport not ready for PNG export.');
      return;
    }

    const visibleNodes = nodes.filter((n) => !n.hidden);
    if (visibleNodes.length === 0) return;

    setExportingPng(true);
    try {
      const bounds = getNodesBounds(visibleNodes);
      const width = Math.min(2400, Math.max(1200, Math.ceil(bounds.width + 220)));
      const height = Math.min(1800, Math.max(760, Math.ceil(bounds.height + 220)));
      const vp = getViewportForBounds(bounds, width, height, 0.2, 2, 0.12);
      const bg = isDark ? '#09090b' : '#f8fafc';
      const style = {
        width: `${width}px`,
        height: `${height}px`,
        transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`,
      };

      let dataUrl: string;
      try {
        dataUrl = await toPng(viewportEl, {
          backgroundColor: bg,
          width,
          height,
          pixelRatio: 2,
          style,
        });
      } catch {
        // Fallback when cross-origin Google Font stylesheets block canvas font embedding
        dataUrl = await toPng(viewportEl, {
          backgroundColor: bg,
          width,
          height,
          pixelRatio: 2,
          fontEmbedCSS: '',
          style,
        });
      }

      const link = document.createElement('a');
      link.download = `talentra-er-${viewKey}.png`;
      link.href = dataUrl;
      link.click();
      showToast(`Exported talentra-er-${viewKey}.png`);
    } catch {
      showToast('PNG export failed in this browser context.');
    } finally {
      setExportingPng(false);
    }
  }, [nodes, isDark, viewKey, showToast]);

  // Diagram Export: Copy Mermaid ERD
  const handleCopyMermaid = useCallback(async () => {
    const visibleNodeDefs = activeDataset.nodeDefs.filter((n) =>
      !isOverviewMode || overviewFilter === 'all' ? true : n.kind === overviewFilter,
    );
    const mermaid = generateMermaidErd(visibleNodeDefs, activeDataset.allEdges);
    try {
      await navigator.clipboard.writeText(mermaid);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = mermaid;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showToast(`Copied Mermaid ERD (${visibleNodeDefs.length} nodes).`);
  }, [activeDataset.nodeDefs, activeDataset.allEdges, isOverviewMode, overviewFilter, showToast]);

  const visibleNodeIds = useMemo(() => {
    if (!isOverviewMode || overviewFilter === 'all') {
      return new Set(activeDataset.nodeDefs.map((n) => n.id));
    }
    return new Set(
      activeDataset.nodeDefs
        .filter((n) => n.kind === overviewFilter)
        .map((n) => n.id),
    );
  }, [isOverviewMode, overviewFilter, activeDataset.nodeDefs]);

  const effectiveSelectedId =
    selectedNodeId && visibleNodeIds.has(selectedNodeId) ? selectedNodeId : null;
  const selectedNode = effectiveSelectedId ? nodeDefMap.get(effectiveSelectedId) ?? null : null;

  // Shortest-Path Join Finder (BFS)
  const joinPath = useMemo(
    () => (joinFrom && joinTo && joinFrom !== joinTo ? findShortestJoinPath(joinFrom, joinTo) : null),
    [joinFrom, joinTo],
  );

  const joinPathTableSet = useMemo(
    () => new Set(joinPath?.tables ?? []),
    [joinPath],
  );

  const joinPathPairs = useMemo(() => {
    const set = new Set<string>();
    if (!joinPath) return set;
    for (const hop of joinPath.hops) {
      set.add(`${hop.fromTable}|${hop.toTable}`);
      set.add(`${hop.toTable}|${hop.fromTable}`);
    }
    return set;
  }, [joinPath]);

  // Blast-Radius Mode Computation
  const blastRadius = useMemo(() => {
    if (!blastRadiusMode || !effectiveSelectedId) return null;
    return computeBlastRadius(
      effectiveSelectedId,
      selectedNode?.tableName,
      activeDataset.visualEdges,
    );
  }, [blastRadiusMode, effectiveSelectedId, selectedNode?.tableName, activeDataset.visualEdges]);

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!effectiveSelectedId) return set;
    set.add(effectiveSelectedId);
    for (const edge of activeDataset.visualEdges) {
      if (!visibleNodeIds.has(edge.source) || !visibleNodeIds.has(edge.target)) continue;
      if (edge.source === effectiveSelectedId) set.add(edge.target);
      if (edge.target === effectiveSelectedId) set.add(edge.source);
    }
    return set;
  }, [effectiveSelectedId, visibleNodeIds, activeDataset.visualEdges]);

  // Update node highlight state (priority: Shortest Path > Blast Radius > Standard Selection)
  useEffect(() => {
    setNodes((current) =>
      current.map((node) => {
        const isVisible = visibleNodeIds.has(node.id);
        let highlightState: RelationFlowNode['data']['highlightState'] = 'default';

        if (joinPath && joinPath.tables.length > 0) {
          const tblName = node.data.tableName;
          highlightState = tblName && joinPathTableSet.has(tblName) ? 'path' : 'dimmed';
        } else if (blastRadiusMode && effectiveSelectedId && blastRadius) {
          if (node.id === effectiveSelectedId) highlightState = 'selected';
          else if (blastRadius.firstDegreeCanvasIds.has(node.id)) highlightState = 'blast-1';
          else if (blastRadius.secondDegreeCanvasIds.has(node.id)) highlightState = 'blast-2';
          else highlightState = 'dimmed';
        } else if (effectiveSelectedId) {
          if (node.id === effectiveSelectedId) highlightState = 'selected';
          else if (connectedNodeIds.has(node.id)) highlightState = 'connected';
          else highlightState = 'dimmed';
        }

        if (
          Boolean(node.hidden) === !isVisible &&
          node.data.highlightState === highlightState
        ) {
          return node;
        }
        return {
          ...node,
          hidden: !isVisible,
          data: {
            ...node.data,
            highlightState,
          },
        };
      }),
    );
  }, [
    effectiveSelectedId,
    connectedNodeIds,
    visibleNodeIds,
    blastRadiusMode,
    blastRadius,
    joinPath,
    joinPathTableSet,
    setNodes,
  ]);

  const nodePosKey = useMemo(
    () =>
      nodes
        .map((n) => `${n.id}:${Math.round(n.position.x)},${Math.round(n.position.y)}`)
        .join('|'),
    [nodes],
  );

  // Style edges dynamically
  useEffect(() => {
    const posMap = new Map<string, XYPosition>(nodes.map((n) => [n.id, n.position]));
    const defaultColor = isDark ? '#52525b' : '#94a3b8';
    const outColor = isDark ? '#38bdf8' : '#0284c7';
    const inColor = isDark ? '#34d399' : '#059669';
    const compColor = isDark ? '#fbbf24' : '#d97706';
    const blast1Color = isDark ? '#fbbf24' : '#d97706';
    const blast2Color = isDark ? '#fb7185' : '#e11d48';
    const etlColor = isDark ? '#a78bfa' : '#7c3aed';
    const partColor = isDark ? '#22d3ee' : '#0891b2';

    const styledEdges: Edge[] = activeDataset.visualEdges
      .filter((e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target))
      .map((edge) => {
        const srcTable = nodeDefMap.get(edge.source)?.tableName;
        const tgtTable = nodeDefMap.get(edge.target)?.tableName;

        let isHighlighted = false;
        let isDimmed = false;
        let stroke = defaultColor;
        let edgeLabel: string | undefined;

        if (joinPath && joinPath.hops.length > 0) {
          const onPath = Boolean(
            srcTable && tgtTable && joinPathPairs.has(`${srcTable}|${tgtTable}`),
          );
          isHighlighted = onPath;
          isDimmed = !onPath;
          stroke = onPath ? inColor : defaultColor;
          edgeLabel = onPath ? 'JOIN' : undefined;
        } else if (blastRadiusMode && effectiveSelectedId && blastRadius) {
          const isFirst =
            edge.target === effectiveSelectedId &&
            blastRadius.firstDegreeCanvasIds.has(edge.source);
          const isSecond =
            blastRadius.firstDegreeCanvasIds.has(edge.target) &&
            blastRadius.secondDegreeCanvasIds.has(edge.source);

          if (isFirst) {
            isHighlighted = true;
            stroke = blast1Color;
            edgeLabel = '1° RESTRICT';
          } else if (isSecond) {
            isHighlighted = true;
            stroke = blast2Color;
            edgeLabel = '2° RESTRICT';
          } else {
            isDimmed = true;
          }
        } else {
          const isOutgoing = effectiveSelectedId === edge.source;
          const isIncoming = effectiveSelectedId === edge.target;
          isHighlighted = isOutgoing || isIncoming;
          isDimmed = Boolean(effectiveSelectedId) && !isHighlighted;
          edgeLabel = isHighlighted ? edge.label : undefined;

          if (isHighlighted) {
            if (edge.edgeKind === 'composite_fk') stroke = compColor;
            else if (edge.edgeKind === 'etl_lineage') stroke = etlColor;
            else if (edge.edgeKind === 'partition') stroke = partColor;
            else if (isOutgoing) stroke = outColor;
            else stroke = inColor;
          } else if (edge.edgeKind === 'composite_fk') {
            stroke = isDark ? 'rgba(251,191,36,0.48)' : 'rgba(217,119,6,0.48)';
          } else if (edge.edgeKind === 'etl_lineage') {
            stroke = isDark ? 'rgba(167,139,250,0.48)' : 'rgba(124,58,237,0.48)';
          } else if (edge.edgeKind === 'partition') {
            stroke = isDark ? 'rgba(34,211,238,0.48)' : 'rgba(8,145,178,0.48)';
          }
        }

        const strokeDasharray =
          edge.edgeKind === 'etl_lineage' || edge.edgeKind === 'partition'
            ? '6 4'
            : isHighlighted
              ? '5 3'
              : undefined;

        const { sourceHandle, targetHandle } = resolveFacingHandles(
          posMap.get(edge.source),
          posMap.get(edge.target),
          direction,
        );

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle,
          targetHandle,
          type: autoBeautify ? 'smoothstep' : 'default',
          ...(autoBeautify ? { pathOptions: { borderRadius: 12 } } : {}),
          animated: isHighlighted,
          label: edgeLabel,
          labelStyle: {
            fill: isDark ? '#f4f4f5' : '#0f172a',
            fontSize: 9,
            fontFamily: 'JetBrains Mono, monospace',
            fontWeight: 600,
          },
          labelBgStyle: {
            fill: isDark ? '#111114' : '#ffffff',
            fillOpacity: 0.95,
            stroke,
            strokeWidth: 1,
          },
          labelBgPadding: [4, 2],
          labelBgBorderRadius: 0,
          style: {
            stroke,
            strokeWidth: isHighlighted ? 2.5 : 1.35,
            strokeDasharray,
            opacity: isDimmed ? 0.1 : 1,
            transition: 'opacity 150ms ease, stroke 150ms ease',
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: 14,
            height: 14,
          },
        };
      });

    setEdges(styledEdges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isDark,
    effectiveSelectedId,
    visibleNodeIds,
    activeDataset.visualEdges,
    nodeDefMap,
    autoBeautify,
    direction,
    nodePosKey,
    blastRadiusMode,
    blastRadius,
    joinPath,
    joinPathPairs,
    setEdges,
  ]);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as globalThis.Node)
      ) {
        setSearchFocused(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedNodeId(null);
        setSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return ALL_281_SEARCH_TABLES.slice(0, 10);
    return ALL_281_SEARCH_TABLES.filter(
      (t) =>
        t.tableName.toLowerCase().includes(trimmed) ||
        t.moduleName.toLowerCase().includes(trimmed) ||
        `${t.schema}.${t.tableName}`.toLowerCase().includes(trimmed),
    ).slice(0, 12);
  }, [searchQuery]);

  const handleSelectSearchTable = useCallback(
    (entry: SearchableTableEntry) => {
      setSearchQuery(entry.tableName);
      setSearchFocused(false);

      const coreNodeId = `tbl-${entry.tableName}`;
      const physNodeId = tableNodeId(entry.schema, entry.tableName);

      if (isOverviewMode && nodeDefMap.has(coreNodeId)) {
        setOverviewFilter('all');
        setSelectedNodeId(coreNodeId);
        setPendingFocusNodeId(coreNodeId);
        return;
      }

      if (!isOverviewMode && nodeDefMap.has(physNodeId)) {
        setSelectedNodeId(physNodeId);
        setPendingFocusNodeId(physNodeId);
        return;
      }

      if (entry.isLookup) setShowLookups(true);
      setActiveModuleId(entry.moduleId);
      setSelectedNodeId(physNodeId);
      setPendingFocusNodeId(physNodeId);
    },
    [isOverviewMode, nodeDefMap],
  );

  const handleNodeClick: NodeMouseHandler<RelationFlowNode> = useCallback((_, node) => {
    setSelectedNodeId(node.id);
  }, []);

  const handleNodeDoubleClick: NodeMouseHandler<RelationFlowNode> = useCallback(
    (_, node) => {
      if (node.data.kind === 'module' && node.data.moduleId) {
        handleExpandModule(node.data.moduleId);
      }
    },
    [handleExpandModule],
  );

  const incomingEdges = useMemo<readonly RelationEdgeDef[]>(
    () =>
      effectiveSelectedId
        ? activeDataset.allEdges.filter((e) => e.target === effectiveSelectedId)
        : [],
    [effectiveSelectedId, activeDataset.allEdges],
  );
  const outgoingEdges = useMemo<readonly RelationEdgeDef[]>(
    () =>
      effectiveSelectedId
        ? activeDataset.allEdges.filter((e) => e.source === effectiveSelectedId)
        : [],
    [effectiveSelectedId, activeDataset.allEdges],
  );

  const activeModuleMeta = DRILLDOWN_MODULE_OPTIONS.find((m) => m.id === activeModuleId);
  const showSidePanel = Boolean(selectedNode || joinPath);

  return (
    <section className="bento-card overflow-hidden">
      {/* Toolbar Row 1: Module Navigation + Beautify + Blast Radius + Exports */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 dark:border-[#27272a] dark:bg-[#09090b]">
        <div className="flex flex-wrap items-center gap-2">
          {!isOverviewMode && (
            <button
              type="button"
              onClick={() => {
                setActiveModuleId('overview');
                setSelectedNodeId('tbl-sourcing_request');
              }}
              className="inline-flex h-8 items-center gap-1.5 border border-slate-900 bg-slate-900 px-2.5 font-mono text-[10px] font-semibold text-white transition-opacity hover:opacity-90 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Overview</span>
            </button>
          )}

          <select
            aria-label="Select module to inspect"
            value={activeModuleId}
            onChange={(e) => {
              const next = e.target.value;
              setActiveModuleId(next);
              setSelectedNodeId(next === 'overview' ? 'tbl-sourcing_request' : null);
              if (next === 'master-data') setShowLookups(true);
            }}
            className="h-8 border border-[#e2e8f0] bg-white px-2.5 font-mono text-[11px] font-medium text-slate-900 focus:border-slate-900 focus:outline-none dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-100 dark:focus:border-zinc-300"
          >
            <option value="overview">Overview (10 Modules + 8 Core Tables)</option>
            {DRILLDOWN_MODULE_OPTIONS.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.label} ({mod.tableCount}
                {mod.suffix ? ` ${mod.suffix}` : ''})
              </option>
            ))}
          </select>

          {isOverviewMode && (
            <div className="flex items-center gap-1">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'table', label: 'Core' },
                  { key: 'module', label: 'Modules' },
                ] as const
              ).map((item) => {
                const active = overviewFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setOverviewFilter(item.key)}
                    className={`h-8 border px-2 font-mono text-[10px] font-medium transition-colors ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-[#e2e8f0] bg-white text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Beautify, Blast Radius, Direction, Re-Align & Exports */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBlastRadiusMode((prev) => !prev)}
            className={`inline-flex h-8 items-center gap-1 border px-2.5 font-mono text-[10px] font-semibold transition-colors ${
              blastRadiusMode
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:border-amber-400 dark:text-amber-300'
                : 'border-[#e2e8f0] bg-white text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Blast Radius: {blastRadiusMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleBeautify}
            className={`inline-flex h-8 items-center gap-1 border px-2.5 font-mono text-[10px] font-semibold transition-colors ${
              autoBeautify
                ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:border-sky-400 dark:text-sky-400'
                : 'border-[#e2e8f0] bg-white text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Beautify: {autoBeautify ? 'ON' : 'OFF'}</span>
          </button>

          <div className="flex items-center border border-[#e2e8f0] bg-white dark:border-[#27272a] dark:bg-[#111114]">
            <button
              type="button"
              onClick={() => handleDirectionChange('TB')}
              className={`inline-flex h-8 items-center gap-0.5 px-2 font-mono text-[10px] font-medium transition-colors ${
                direction === 'TB'
                  ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              <ArrowDown className="h-3 w-3" />
              TB
            </button>
            <button
              type="button"
              onClick={() => handleDirectionChange('LR')}
              className={`inline-flex h-8 items-center gap-0.5 border-l border-[#e2e8f0] px-2 font-mono text-[10px] font-medium transition-colors dark:border-[#27272a] ${
                direction === 'LR'
                  ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              <ArrowRight className="h-3 w-3" />
              LR
            </button>
          </div>

          <button
            type="button"
            onClick={handleReAlignNow}
            title="Re-Align Now (Dagre)"
            className="inline-flex h-8 items-center gap-1 border border-[#e2e8f0] bg-white px-2 font-mono text-[10px] font-medium text-slate-700 hover:border-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Re-Align</span>
          </button>

          <button
            type="button"
            disabled={exportingPng}
            onClick={handleExportPng}
            className="inline-flex h-8 items-center gap-1 border border-[#e2e8f0] bg-white px-2 font-mono text-[10px] font-medium text-slate-700 hover:border-slate-900 disabled:opacity-50 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
          >
            <Download className="h-3 w-3" />
            <span>{exportingPng ? 'Exporting…' : 'Export PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyMermaid}
            className="inline-flex h-8 items-center gap-1 border border-[#e2e8f0] bg-white px-2 font-mono text-[10px] font-medium text-slate-700 hover:border-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-200"
          >
            <Code2 className="h-3 w-3" />
            <span>Copy Mermaid ERD</span>
          </button>
        </div>
      </div>

      {/* Toolbar Row 2: Search 281 Tables + Lookups Toggle + Shortest-Path Join Finder */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#e2e8f0] bg-white px-4 py-2.5 dark:border-[#27272a] dark:bg-[#111114]">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search 281 tables */}
          <div ref={searchContainerRef} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={`Search ${ALL_281_SEARCH_TABLES.length} tables…`}
              className="h-8 w-52 border border-[#e2e8f0] bg-[#f8fafc] pr-7 pl-8 font-mono text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear table search"
                onClick={() => {
                  setSearchQuery('');
                  setSearchFocused(false);
                }}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
            {searchFocused && (
              <div className="absolute top-9 left-0 z-40 max-h-72 w-80 overflow-y-auto border border-[#e2e8f0] bg-white shadow-xl sm:w-96 dark:border-[#27272a] dark:bg-[#111114]">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-4 font-mono text-[11px] text-slate-500 dark:text-zinc-500">
                    No tables match &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  searchResults.map((entry) => (
                    <button
                      key={`${entry.schema}.${entry.tableName}`}
                      type="button"
                      onClick={() => handleSelectSearchTable(entry)}
                      className="flex w-full items-center justify-between gap-2 border-b border-[#e2e8f0] px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-[#f1f5f9] dark:border-[#27272a] dark:hover:bg-zinc-900"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-mono text-[11px] font-semibold text-slate-900 dark:text-zinc-100">
                          {entry.schema}.{entry.tableName}
                        </div>
                        <div className="truncate text-[10px] text-slate-500 dark:text-zinc-400">
                          {entry.moduleName}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 border px-1 py-0.5 font-mono text-[8px] font-semibold uppercase ${
                          entry.isLookup
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : entry.isPartition
                              ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400'
                              : 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-400'
                        }`}
                      >
                        {entry.isLookup ? 'LOOKUP' : entry.isPartition ? 'PART' : 'TABLE'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Lookup Toggle */}
          <button
            type="button"
            onClick={() => setShowLookups((prev) => !prev)}
            className={`inline-flex h-8 items-center gap-1.5 border px-2.5 font-mono text-[10px] font-semibold transition-colors ${
              showLookups
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400 dark:text-emerald-400'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            {showLookups ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>Lookups: {showLookups ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Shortest-Path Join Finder Selector Pair */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-slate-500 uppercase dark:text-zinc-400">
            <GitFork className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            Join Path:
          </span>
          <select
            aria-label="Join path From Table"
            value={joinFrom}
            onChange={(e) => setJoinFrom(e.target.value)}
            className="h-8 max-w-[165px] border border-[#e2e8f0] bg-[#f8fafc] px-2 font-mono text-[10px] text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100"
          >
            <option value="">From Table…</option>
            {ALL_JOIN_TABLE_NAMES.map((name) => (
              <option key={`from-${name}`} value={name}>
                {name}
              </option>
            ))}
          </select>
          <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500">→</span>
          <select
            aria-label="Join path To Table"
            value={joinTo}
            onChange={(e) => setJoinTo(e.target.value)}
            className="h-8 max-w-[165px] border border-[#e2e8f0] bg-[#f8fafc] px-2 font-mono text-[10px] text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-100"
          >
            <option value="">To Table…</option>
            {ALL_JOIN_TABLE_NAMES.map((name) => (
              <option key={`to-${name}`} value={name}>
                {name}
              </option>
            ))}
          </select>
          {joinPath && (
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              {joinPath.hops.length} {joinPath.hops.length === 1 ? 'hop' : 'hops'}
            </span>
          )}
          {(joinFrom || joinTo) && (
            <button
              type="button"
              aria-label="Clear join path"
              onClick={() => {
                setJoinFrom('');
                setJoinTo('');
              }}
              className="flex h-8 w-8 items-center justify-center border border-[#e2e8f0] bg-[#f8fafc] text-slate-500 hover:border-slate-900 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-200 dark:hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Canvas + Docked Side Panel */}
      <div className="flex flex-col xl:h-[660px] xl:flex-row">
        <div
          ref={flowWrapperRef}
          className="relative h-[540px] min-w-0 flex-1 bg-[#f8fafc] xl:h-full dark:bg-[#09090b]"
        >
          {/* Floating status chip */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
            <div className="border border-[#e2e8f0] bg-white/90 px-2.5 py-1 font-mono text-[10px] text-slate-600 backdrop-blur-sm dark:border-[#27272a] dark:bg-[#111114]/90 dark:text-zinc-400">
              {blastRadiusMode && blastRadius
                ? `BLAST RADIUS: ${blastRadius.directTables.length} (1° amber) + ${blastRadius.indirectTables.length} (2° red) = ${blastRadius.totalProtected} protected`
                : joinPath
                  ? `JOIN PATH: ${joinPath.tables.join(' → ')}`
                  : autoBeautify
                    ? `BEAUTIFY ON (${direction === 'TB' ? 'Top → Bottom' : 'Left → Right'}) · smoothstep`
                    : 'MANUAL MODE'}
              {!isOverviewMode && ` · ${activeModuleMeta?.label ?? activeModuleId}`}
            </div>

            {toast && (
              <div className="inline-flex items-center gap-1.5 border border-emerald-500/45 bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-950">
                <Check className="h-3 w-3 text-emerald-400 dark:text-emerald-600" />
                <span>{toast}</span>
              </div>
            )}
          </div>

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            forceColorMode={theme}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            onNodeDoubleClick={handleNodeDoubleClick}
            onNodeDragStop={handleNodeDragStop}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.18}
            maxZoom={1.75}
            onlyRenderVisibleElements
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={20}
              size={1}
              color={isDark ? '#27272a' : '#cbd5e1'}
            />
            <Controls showInteractive={false} />
            <MiniMap
              zoomable
              pannable
              nodeColor={(n) => {
                const data = n.data as RelationFlowNode['data'];
                if (data?.highlightState === 'blast-1') return isDark ? '#fbbf24' : '#d97706';
                if (data?.highlightState === 'blast-2') return isDark ? '#fb7185' : '#e11d48';
                if (data?.highlightState === 'path') return isDark ? '#34d399' : '#059669';
                if (data?.kind === 'external') return isDark ? '#fbbf24' : '#d97706';
                if (data?.kind === 'lookup') return isDark ? '#34d399' : '#059669';
                if (data?.kind === 'partition') return isDark ? '#22d3ee' : '#0891b2';
                if (data?.schema === 'analytics') return isDark ? '#a78bfa' : '#7c3aed';
                if (data?.kind === 'module') return isDark ? '#52525b' : '#94a3b8';
                return isDark ? '#38bdf8' : '#0284c7';
              }}
              maskColor={isDark ? 'rgba(9,9,11,0.75)' : 'rgba(248,250,252,0.75)'}
            />
          </ReactFlow>
        </div>

        {showSidePanel ? (
          <RelationSidePanel
            node={selectedNode}
            nodeMap={nodeDefMap}
            incomingEdges={incomingEdges}
            outgoingEdges={outgoingEdges}
            isOverviewMode={isOverviewMode}
            blastRadiusMode={blastRadiusMode}
            blastRadius={blastRadius}
            joinPath={joinPath}
            joinSqlMode={joinSqlMode}
            onChangeJoinSqlMode={setJoinSqlMode}
            onClearJoinPath={() => {
              setJoinFrom('');
              setJoinTo('');
            }}
            onCopySuccess={showToast}
            onSelectNode={(nodeId) => {
              if (!visibleNodeIds.has(nodeId)) setOverviewFilter('all');
              setSelectedNodeId(nodeId);
              setPendingFocusNodeId(nodeId);
            }}
            onExpandModule={handleExpandModule}
            onClose={() => {
              setSelectedNodeId(null);
              if (!selectedNode) {
                setJoinFrom('');
                setJoinTo('');
              }
            }}
          />
        ) : (
          <aside className="flex items-center justify-center border-t border-[#e2e8f0] bg-white p-6 text-center xl:w-[320px] xl:shrink-0 xl:border-t-0 xl:border-l dark:border-[#27272a] dark:bg-[#111114]">
            <div>
              <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Edge Inspector Ready
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                Click any node to inspect FKs, enable <span className="font-mono">Blast Radius</span>{' '}
                to see <span className="font-mono">ON DELETE RESTRICT</span> dependents, or pick two
                tables in <span className="font-mono">Join Path</span>.
              </p>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}

export function RelationsGraph() {
  return (
    <ReactFlowProvider>
      <RelationsGraphInner />
    </ReactFlowProvider>
  );
}
