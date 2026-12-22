import dagre from '@dagrejs/dagre';
import { Position, type Edge, type Node } from '@xyflow/react';

export type LayoutDirection = 'TB' | 'LR';

export interface LayoutEdgeInput {
  id: string;
  source: string;
  target: string;
  edgeKind?: 'fk' | 'composite_fk' | 'module_link' | 'etl_lineage' | 'partition';
}

export interface BeautifyLayoutOptions {
  defaultNodeWidth?: number;
  defaultNodeHeight?: number;
  nodesep?: number;
  ranksep?: number;
  marginx?: number;
  marginy?: number;
  gridCols?: number;
}

/**
 * Computes clean, non-overlapping layered coordinates using actual measured
 * node width/height and generous spacing (nodesep: 80, ranksep: 120).
 * Modules / parent tables are ranked on TOP (TB) or LEFT (LR); child tables
 * and partitions are ranked BELOW (TB) or RIGHT (LR).
 */
export function getBeautifiedLayout<T extends Node>(
  nodes: T[],
  edges: readonly LayoutEdgeInput[],
  direction: LayoutDirection = 'TB',
  options: BeautifyLayoutOptions = {},
): T[] {
  const {
    defaultNodeWidth = 232,
    defaultNodeHeight = 112,
    nodesep = 80,
    ranksep = 120,
    marginx = 48,
    marginy = 48,
    gridCols = 5,
  } = options;

  if (nodes.length === 0) return nodes;

  const isHorizontal = direction === 'LR';
  const sourcePosition = isHorizontal ? Position.Right : Position.Bottom;
  const targetPosition = isHorizontal ? Position.Left : Position.Top;

  const getSize = (node: T) => ({
    width: node.measured?.width ?? (typeof node.width === 'number' ? node.width : defaultNodeWidth),
    height:
      node.measured?.height ?? (typeof node.height === 'number' ? node.height : defaultNodeHeight),
  });

  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const degree = new Map<string, number>();
  for (const n of nodes) degree.set(n.id, 0);

  const validEdges = edges.filter(
    (e) => nodeIdSet.has(e.source) && nodeIdSet.has(e.target) && e.source !== e.target,
  );
  for (const e of validEdges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }

  const connectedNodes = nodes.filter((n) => (degree.get(n.id) ?? 0) > 0);
  const isolatedNodes = nodes.filter((n) => (degree.get(n.id) ?? 0) === 0);

  const positions = new Map<string, { x: number; y: number }>();
  let maxBottomY = marginy;
  let maxRightX = marginx;

  if (connectedNodes.length > 0) {
    const graph = new dagre.graphlib.Graph();
    graph.setDefaultEdgeLabel(() => ({}));
    graph.setGraph({
      rankdir: direction,
      nodesep,
      ranksep,
      marginx,
      marginy,
    });

    for (const node of connectedNodes) {
      const { width, height } = getSize(node);
      graph.setNode(node.id, { width, height });
    }

    // Orient hierarchy so Modules / Parents stay on Top (TB) or Left (LR)
    for (const edge of validEdges) {
      const invertForHierarchy =
        edge.edgeKind === 'fk' ||
        edge.edgeKind === 'composite_fk' ||
        edge.edgeKind === 'partition';
      if (invertForHierarchy) {
        graph.setEdge(edge.target, edge.source);
      } else {
        graph.setEdge(edge.source, edge.target);
      }
    }

    dagre.layout(graph);

    for (const node of connectedNodes) {
      const laidOut = graph.node(node.id);
      if (laidOut) {
        const { width, height } = getSize(node);
        const x = Math.round(laidOut.x - width / 2);
        const y = Math.round(laidOut.y - height / 2);
        positions.set(node.id, { x, y });
        if (y + height > maxBottomY) maxBottomY = y + height;
        if (x + width > maxRightX) maxRightX = x + width;
      }
    }
  }

  // Place disconnected 0-degree nodes neatly in a compact grid
  if (isolatedNodes.length > 0) {
    const colGap = defaultNodeWidth + 68;
    const rowGap = defaultNodeHeight + 68;
    const startX = isHorizontal && connectedNodes.length > 0 ? maxRightX + 120 : marginx;
    const startY = !isHorizontal && connectedNodes.length > 0 ? maxBottomY + 120 : marginy;

    isolatedNodes.forEach((node, idx) => {
      const col = idx % gridCols;
      const row = Math.floor(idx / gridCols);
      positions.set(node.id, {
        x: Math.round(startX + col * colGap),
        y: Math.round(startY + row * rowGap),
      });
    });
  }

  return nodes.map((node) => ({
    ...node,
    position: positions.get(node.id) ?? node.position,
    sourcePosition,
    targetPosition,
  }));
}

export function applyDagreLayout<T extends Node>(
  nodes: T[],
  edges: Edge[],
  options: {
    nodeWidth?: number;
    nodeHeight?: number;
    rankdir?: LayoutDirection;
    nodesep?: number;
    ranksep?: number;
    gridCols?: number;
  } = {},
): T[] {
  return getBeautifiedLayout(nodes, edges, options.rankdir ?? 'TB', {
    defaultNodeWidth: options.nodeWidth,
    defaultNodeHeight: options.nodeHeight,
    nodesep: options.nodesep ?? 80,
    ranksep: options.ranksep ?? 120,
    gridCols: options.gridCols,
  });
}
