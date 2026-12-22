import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Copy, TerminalSquare } from 'lucide-react';
import { SQL_INSPECTOR_TABS } from '../../data/scorecardQaData';

const SQL_KEYWORDS = new Set([
  'ALTER', 'TABLE', 'ADD', 'CONSTRAINT', 'FOREIGN', 'KEY', 'REFERENCES', 'ON', 'UPDATE',
  'DELETE', 'RESTRICT', 'EXCLUDE', 'USING', 'WITH', 'WHERE', 'AND', 'OR', 'NOT', 'CREATE',
  'REPLACE', 'FUNCTION', 'RETURNS', 'LANGUAGE', 'SET', 'AS', 'BEGIN', 'END', 'RAISE',
  'EXCEPTION', 'TRIGGER', 'BEFORE', 'FOR', 'EACH', 'ROW', 'EXECUTE', 'REVOKE', 'TRUNCATE',
  'FROM', 'SELECT', 'JOIN', 'ORDER', 'BY', 'ASC', 'DESC', 'LIMIT', 'SKIP', 'LOCKED', 'OF',
  'RETURNING', 'EXPLAIN', 'ANALYZE', 'BUFFERS', 'ILIKE', 'IS', 'TRUE',
]);

function highlightSqlLine(line: string, lineIndex: number): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('--')) {
    return (
      <span className="text-slate-400 italic dark:text-zinc-500">{line}</span>
    );
  }

  const tokens = line.split(/('[^']*'|\$\$|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b)/g);

  return tokens.map((token, idx) => {
    const key = `${lineIndex}-${idx}`;
    if (!token) return null;
    if (token.startsWith("'") && token.endsWith("'")) {
      return (
        <span key={key} className="text-emerald-700 dark:text-emerald-400">
          {token}
        </span>
      );
    }
    if (/^\d+(?:\.\d+)?$/.test(token)) {
      return (
        <span key={key} className="text-amber-700 dark:text-amber-400">
          {token}
        </span>
      );
    }
    if (SQL_KEYWORDS.has(token.toUpperCase())) {
      return (
        <span key={key} className="font-semibold text-sky-700 dark:text-sky-400">
          {token}
        </span>
      );
    }
    if (token.startsWith('fn_') || token.startsWith('tstzrange') || token === 'now') {
      return (
        <span key={key} className="text-violet-700 dark:text-violet-400">
          {token}
        </span>
      );
    }
    return <span key={key}>{token}</span>;
  });
}

export function SqlInspector() {
  const [searchParams] = useSearchParams();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    const param = searchParams.get('sql');
    return param && SQL_INSPECTOR_TABS.some((t) => t.id === param)
      ? param
      : SQL_INSPECTOR_TABS[0].id;
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const param = searchParams.get('sql');
    if (param && SQL_INSPECTOR_TABS.some((t) => t.id === param)) {
      setActiveTabId(param);
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [searchParams]);

  const activeTab =
    SQL_INSPECTOR_TABS.find((t) => t.id === activeTabId) ?? SQL_INSPECTOR_TABS[0];

  const lines = activeTab.sql.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeTab.sql);
      setCopiedId(activeTab.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === activeTab.id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <section ref={sectionRef} className="bento-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            <TerminalSquare className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>Production DDL &amp; Live Query Patterns</span>
          </div>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
            5-Tab Syntax-Highlighted SQL Inspector
          </h3>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-8 items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-3 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-zinc-100 dark:hover:text-zinc-100"
        >
          {copiedId === activeTab.id ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy SQL</span>
            </>
          )}
        </button>
      </div>

      {/* 5 Tabs */}
      <div className="flex overflow-x-auto border-b border-[#e2e8f0] bg-[#f8fafc] dark:border-[#27272a] dark:bg-[#09090b]">
        {SQL_INSPECTOR_TABS.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTabId(tab.id)}
              className={`shrink-0 border-r border-b-2 border-r-[#e2e8f0] px-4 py-2.5 font-mono text-[11px] font-medium transition-colors dark:border-r-[#27272a] ${
                isActive
                  ? 'border-b-sky-500 bg-white text-slate-900 dark:border-b-sky-400 dark:bg-[#111114] dark:text-zinc-100'
                  : 'border-b-transparent text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Metadata Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] bg-white px-5 py-2.5 font-mono text-[10px] dark:border-[#27272a] dark:bg-[#111114]">
        <span className="text-slate-600 dark:text-zinc-400">{activeTab.summary}</span>
        <code className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
          {activeTab.sourceFile}
        </code>
      </div>

      {/* Highlighted Code Block */}
      <div className="overflow-x-auto bg-[#f8fafc] p-4 dark:bg-[#09090b]">
        <pre className="font-mono text-xs leading-6 text-slate-800 dark:text-zinc-200">
          {lines.map((line, idx) => (
            <div key={`${activeTab.id}-${idx}`} className="flex">
              <span className="mr-4 w-7 shrink-0 text-right select-none tabular-nums text-slate-400 dark:text-zinc-600">
                {idx + 1}
              </span>
              <span className="flex-1 whitespace-pre">{highlightSqlLine(line, idx)}</span>
            </div>
          ))}
        </pre>
      </div>
    </section>
  );
}
