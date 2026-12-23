import { Clock3, Database, Radio, RefreshCw } from 'lucide-react';
import { useLiveQa } from '../context/LiveQaContext';
import { formatRunTimestamp } from '../data/liveQaTypes';

export function LiveQaSourceBar() {
  const {
    snapshot,
    sourceMode,
    hasLiveApi,
    isRefreshing,
    error,
    toggleSourceMode,
  } = useLiveQa();

  const isLive = sourceMode === 'live' && hasLiveApi;

  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
      <span className="inline-flex items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-2 py-1 text-slate-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
        <Database className="h-3 w-3 text-slate-500 dark:text-zinc-400" />
        RUN #{snapshot.runId ?? '—'}
      </span>

      <span className="inline-flex items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-2 py-1 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
        <Clock3 className="h-3 w-3" />
        {formatRunTimestamp(snapshot.completedAt)}
      </span>

      <span className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
        {snapshot.passedTests} PASS
        <span className="opacity-50">/</span>
        <span className={snapshot.failedTests > 0 ? 'text-rose-700 dark:text-rose-400' : ''}>
          {snapshot.failedTests} FAIL
        </span>
        <span className="opacity-50">/</span>
        <span className={snapshot.warnedTests > 0 ? 'text-amber-700 dark:text-amber-400' : ''}>
          {snapshot.warnedTests} WARN
        </span>
      </span>

      {hasLiveApi ? (
        <button
          type="button"
          onClick={() => void toggleSourceMode()}
          disabled={isRefreshing}
          className={`inline-flex items-center gap-1.5 border px-2 py-1 font-semibold uppercase transition-colors disabled:opacity-60 ${
            isLive
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300'
              : 'border-[#e2e8f0] bg-white text-slate-700 hover:border-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-300'
          }`}
          title="Switch between bundled liveQaSnapshot.json and live VITE_QA_API_URL"
        >
          {isRefreshing ? (
            <RefreshCw className="h-3 w-3 animate-spin" />
          ) : (
            <Radio className="h-3 w-3" />
          )}
          {isLive ? 'Live Neon API: ON' : 'Live Neon API: OFF'}
        </button>
      ) : (
        <span
          className="inline-flex items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-2 py-1 text-slate-500 uppercase dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-500"
          title="Set VITE_QA_API_URL in .env to enable live polling against a Neon QA API"
        >
          <Radio className="h-3 w-3 opacity-60" />
          Local Snapshot · Set VITE_QA_API_URL
        </span>
      )}

      {error && (
        <span className="border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-rose-700 dark:text-rose-400">
          {error}
        </span>
      )}
    </div>
  );
}
