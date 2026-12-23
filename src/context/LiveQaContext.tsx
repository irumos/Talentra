import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import liveQaSnapshotJson from '../data/liveQaSnapshot.json';
import type { LiveQaEntityKpi, LiveQaSnapshot } from '../data/liveQaTypes';

export type QaSourceMode = 'snapshot' | 'live';

export interface RunFreshResult {
  ok: boolean;
  mode: 'live-api' | 'clipboard';
  message: string;
}

interface LiveQaContextValue {
  snapshot: LiveQaSnapshot;
  sourceMode: QaSourceMode;
  hasLiveApi: boolean;
  apiUrl: string;
  isRefreshing: boolean;
  error: string | null;
  entityKpiByKey: Map<string, LiveQaEntityKpi>;
  toggleSourceMode: () => Promise<void>;
  refreshLiveSnapshot: () => Promise<void>;
  runFreshCheck: () => Promise<RunFreshResult>;
}

const DEFAULT_SNAPSHOT = liveQaSnapshotJson as LiveQaSnapshot;
const CONFIGURED_API_URL = (import.meta.env.VITE_QA_API_URL ?? '').trim().replace(/\/+$/, '');

const LiveQaContext = createContext<LiveQaContextValue | null>(null);

export function LiveQaProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<LiveQaSnapshot>(DEFAULT_SNAPSHOT);
  const [sourceMode, setSourceMode] = useState<QaSourceMode>('snapshot');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasLiveApi = CONFIGURED_API_URL.length > 0;

  const entityKpiByKey = useMemo(() => {
    const map = new Map<string, LiveQaEntityKpi>();
    for (const entity of snapshot.entities) {
      map.set(`${entity.schema_name}.${entity.table_name}`, entity);
      if (!map.has(entity.table_name)) {
        map.set(entity.table_name, entity);
      }
    }
    return map;
  }, [snapshot.entities]);

  const fetchLatestFromApi = useCallback(async (): Promise<LiveQaSnapshot> => {
    const res = await fetch(`${CONFIGURED_API_URL}/latest`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Live QA API returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as LiveQaSnapshot;
    if (!data || typeof data.totalTests !== 'number' || !Array.isArray(data.testCases)) {
      throw new Error('Invalid payload returned from Live QA API /latest');
    }
    return data;
  }, []);

  const refreshLiveSnapshot = useCallback(async () => {
    if (!hasLiveApi) return;
    setIsRefreshing(true);
    setError(null);
    try {
      const latest = await fetchLatestFromApi();
      setSnapshot(latest);
      setSourceMode('live');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach Live QA API';
      setError(message);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchLatestFromApi, hasLiveApi]);

  const toggleSourceMode = useCallback(async () => {
    if (!hasLiveApi) return;
    if (sourceMode === 'live') {
      setSourceMode('snapshot');
      setSnapshot(DEFAULT_SNAPSHOT);
      setError(null);
      return;
    }
    await refreshLiveSnapshot();
  }, [hasLiveApi, refreshLiveSnapshot, sourceMode]);

  const runFreshCheck = useCallback(async (): Promise<RunFreshResult> => {
    if (sourceMode === 'live' && hasLiveApi) {
      setIsRefreshing(true);
      setError(null);
      try {
        const res = await fetch(`${CONFIGURED_API_URL}/run`, {
          method: 'POST',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          throw new Error(`Live QA API /run returned HTTP ${res.status}`);
        }
        const payload = (await res.json()) as Partial<LiveQaSnapshot>;
        if (typeof payload.totalTests === 'number' && Array.isArray(payload.testCases)) {
          setSnapshot(payload as LiveQaSnapshot);
        } else {
          const latest = await fetchLatestFromApi();
          setSnapshot(latest);
        }
        return {
          ok: true,
          mode: 'live-api',
          message: 'Fresh 515+ QA run completed and synced from Live Neon API.',
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Live QA run failed';
        setError(message);
        return { ok: false, mode: 'live-api', message };
      } finally {
        setIsRefreshing(false);
      }
    }

    const command = 'npm run qa:refresh';
    try {
      await navigator.clipboard.writeText(command);
      return {
        ok: true,
        mode: 'clipboard',
        message: `Copied "${command}" — run it with DATABASE_URL set to refresh snapshot.`,
      };
    } catch {
      return {
        ok: true,
        mode: 'clipboard',
        message: `Local snapshot mode — run "${command}" with DATABASE_URL set to refresh.`,
      };
    }
  }, [fetchLatestFromApi, hasLiveApi, sourceMode]);

  const value = useMemo<LiveQaContextValue>(
    () => ({
      snapshot,
      sourceMode,
      hasLiveApi,
      apiUrl: CONFIGURED_API_URL,
      isRefreshing,
      error,
      entityKpiByKey,
      toggleSourceMode,
      refreshLiveSnapshot,
      runFreshCheck,
    }),
    [
      snapshot,
      sourceMode,
      hasLiveApi,
      isRefreshing,
      error,
      entityKpiByKey,
      toggleSourceMode,
      refreshLiveSnapshot,
      runFreshCheck,
    ],
  );

  return <LiveQaContext.Provider value={value}>{children}</LiveQaContext.Provider>;
}

export function useLiveQa(): LiveQaContextValue {
  const ctx = useContext(LiveQaContext);
  if (!ctx) {
    throw new Error('useLiveQa must be used inside <LiveQaProvider>');
  }
  return ctx;
}
