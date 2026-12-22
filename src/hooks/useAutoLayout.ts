import { useCallback, useEffect, useRef, useState } from 'react';
import type { Node, XYPosition } from '@xyflow/react';
import {
  getBeautifiedLayout,
  type LayoutDirection,
  type LayoutEdgeInput,
} from '../utils/dagreLayout';

const BEAUTIFY_STORAGE_KEY = 'talentra-relations-beautify';
const DIRECTION_STORAGE_KEY = 'talentra-relations-direction';
const MANUAL_POS_STORAGE_KEY = 'talentra-relations-manual-pos';

type ManualPosMap = Record<string, Record<string, XYPosition>>;

function readBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

function readDirection(): LayoutDirection {
  if (typeof window === 'undefined') return 'TB';
  try {
    return window.localStorage.getItem(DIRECTION_STORAGE_KEY) === 'LR' ? 'LR' : 'TB';
  } catch {
    return 'TB';
  }
}

function readManualPositions(): ManualPosMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MANUAL_POS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as ManualPosMap) : {};
  } catch {
    return {};
  }
}

function persistManualPositions(map: ManualPosMap) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MANUAL_POS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota/storage errors
  }
}

export function useAutoLayout() {
  const [autoBeautify, setAutoBeautifyState] = useState<boolean>(() =>
    readBoolean(BEAUTIFY_STORAGE_KEY, true),
  );
  const [direction, setDirectionState] = useState<LayoutDirection>(readDirection);
  const manualPositionsRef = useRef<ManualPosMap>(readManualPositions());

  useEffect(() => {
    try {
      window.localStorage.setItem(BEAUTIFY_STORAGE_KEY, String(autoBeautify));
    } catch {
      // Ignore storage errors
    }
  }, [autoBeautify]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DIRECTION_STORAGE_KEY, direction);
    } catch {
      // Ignore storage errors
    }
  }, [direction]);

  const setAutoBeautify = useCallback((next: boolean) => {
    setAutoBeautifyState(next);
  }, []);

  const setDirection = useCallback((next: LayoutDirection) => {
    setDirectionState(next);
  }, []);

  const captureManualPosition = useCallback(
    (viewKey: string, nodeId: string, position: XYPosition) => {
      const currentView = manualPositionsRef.current[viewKey] ?? {};
      const updated: ManualPosMap = {
        ...manualPositionsRef.current,
        [viewKey]: {
          ...currentView,
          [nodeId]: { x: Math.round(position.x), y: Math.round(position.y) },
        },
      };
      manualPositionsRef.current = updated;
      persistManualPositions(updated);
    },
    [],
  );

  const captureSnapshot = useCallback((viewKey: string, nodes: readonly Node[]) => {
    const viewPositions: Record<string, XYPosition> = {};
    for (const node of nodes) {
      viewPositions[node.id] = {
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
      };
    }
    const updated: ManualPosMap = {
      ...manualPositionsRef.current,
      [viewKey]: viewPositions,
    };
    manualPositionsRef.current = updated;
    persistManualPositions(updated);
  }, []);

  const getSavedPosition = useCallback((viewKey: string, nodeId: string): XYPosition | undefined => {
    return manualPositionsRef.current[viewKey]?.[nodeId];
  }, []);

  const computeLayout = useCallback(
    <T extends Node>(
      nodes: T[],
      edges: readonly LayoutEdgeInput[],
      dir: LayoutDirection = direction,
    ): T[] => {
      return getBeautifiedLayout(nodes, edges, dir, {
        nodesep: 80,
        ranksep: 120,
      });
    },
    [direction],
  );

  const restoreManualPositions = useCallback(
    <T extends Node>(
      viewKey: string,
      nodes: T[],
      fallbackPositions?: ReadonlyMap<string, XYPosition>,
    ): T[] => {
      const savedView = manualPositionsRef.current[viewKey];
      return nodes.map((node) => {
        const restored = savedView?.[node.id] ?? fallbackPositions?.get(node.id);
        if (!restored) return node;
        return {
          ...node,
          position: { x: restored.x, y: restored.y },
        };
      });
    },
    [],
  );

  return {
    autoBeautify,
    setAutoBeautify,
    direction,
    setDirection,
    captureManualPosition,
    captureSnapshot,
    getSavedPosition,
    computeLayout,
    restoreManualPositions,
  };
}
