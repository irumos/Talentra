import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Code2,
  CornerDownLeft,
  Database,
  Download,
  GitBranch,
  Layers,
  LayoutGrid,
  MonitorPlay,
  Search,
  Sparkles,
  SunMoon,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { buildMetricsSnapshot } from '../data/governanceData';
import {
  searchSpotlight,
  type SpotlightGroupId,
  type SpotlightItem,
} from '../utils/spotlightSearch';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  presentationMode: boolean;
  onTogglePresentation: () => void;
  onToast: (message: string) => void;
}

const GROUP_ICON_MAP: Record<SpotlightGroupId, LucideIcon> = {
  actions: Sparkles,
  pages: LayoutGrid,
  modules: Layers,
  tables: Database,
  qa: CheckCircle2,
  sql: Code2,
};

const GROUP_BADGE_CLASS: Record<SpotlightGroupId, string> = {
  actions: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  pages: 'border-slate-400/50 bg-slate-100 text-slate-700 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300',
  modules: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  tables: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  qa: 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400',
  sql: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
};

function getActionIcon(actionId?: SpotlightItem['actionId']): LucideIcon {
  switch (actionId) {
    case 'toggle-theme':
      return SunMoon;
    case 'enable-beautify':
      return Sparkles;
    case 'toggle-presentation':
      return MonitorPlay;
    case 'download-json':
      return Download;
    default:
      return Sparkles;
  }
}

export function GlobalSearchModal({
  open,
  onClose,
  presentationMode,
  onTogglePresentation,
  onToast,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useTheme();

  const { groups, flatItems, totalMatched } = useMemo(
    () => searchSpotlight(query, presentationMode),
    [query, presentationMode],
  );

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  const executeItem = useCallback(
    (item: SpotlightItem, useSecondary = false) => {
      if (item.actionId) {
        switch (item.actionId) {
          case 'toggle-theme':
            toggleTheme();
            onToast(
              theme === 'dark'
                ? 'Switched to Crisp Light Mode.'
                : 'Switched to Obsidian Dark Mode.',
            );
            break;
          case 'enable-beautify':
            try {
              window.localStorage.setItem('talentra-relations-beautify', 'true');
            } catch {
              // Ignore storage errors
            }
            navigate('/relations?beautify=on');
            onToast('Beautify Layout enabled on /relations.');
            break;
          case 'toggle-presentation':
            onTogglePresentation();
            onToast(
              presentationMode
                ? 'Exited Presentation Mode.'
                : 'Entered Presentation Mode (press Esc or Exit to return).',
            );
            break;
          case 'download-json': {
            const snapshot = buildMetricsSnapshot();
            const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
              type: 'application/json',
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'talentra-pg18-metrics-snapshot.json';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            onToast('Downloaded talentra-pg18-metrics-snapshot.json.');
            break;
          }
        }
        onClose();
        return;
      }

      // If currently on /relations and user picks a Table, pan/zoom directly on the graph
      const targetRoute =
        useSecondary && item.secondaryRoute
          ? item.secondaryRoute
          : pathname === '/relations' && item.group === 'tables' && item.secondaryRoute
            ? item.secondaryRoute
            : item.route;

      if (targetRoute) {
        navigate(targetRoute);
      }
      onClose();
    },
    [navigate, onClose, onToast, onTogglePresentation, pathname, presentationMode, theme, toggleTheme],
  );

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (flatItems.length === 0 ? 0 : (prev + 1) % flatItems.length));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          flatItems.length === 0 ? 0 : (prev - 1 + flatItems.length) % flatItems.length,
        );
        return;
      }
      if (event.key === 'Enter' && flatItems[activeIndex]) {
        event.preventDefault();
        executeItem(flatItems[activeIndex], event.shiftKey);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, flatItems, activeIndex, executeItem, onClose]);

  if (!open) return null;

  let runningIndex = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight command palette"
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh]"
    >
      <button
        type="button"
        aria-label="Dismiss command palette"
        onClick={onClose}
        className="backdrop-fade-in fixed inset-0 bg-black/55 backdrop-blur-[2px]"
      />

      <div className="drawer-slide-in relative z-10 w-full max-w-2xl border border-[#e2e8f0] bg-white shadow-2xl dark:border-[#27272a] dark:bg-[#111114]">
        {/* Input bar */}
        <div className="flex items-center gap-3 border-b border-[#e2e8f0] px-4 py-3.5 dark:border-[#27272a]">
          <Search className="h-4 w-4 shrink-0 text-slate-400 dark:text-zinc-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Fuzzy-search 281 tables, 10 modules, 8 pages, 130 QA tests, SQL, actions…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear query"
              className="font-mono text-[10px] text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100"
            >
              CLEAR
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close palette"
            className="flex h-6 w-6 shrink-0 items-center justify-center border border-[#e2e8f0] text-slate-500 hover:text-slate-900 dark:border-[#27272a] dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Grouped Results */}
        <div className="max-h-[58vh] overflow-y-auto">
          {groups.length === 0 ? (
            <div className="px-4 py-12 text-center font-mono text-xs text-slate-500 dark:text-zinc-500">
              No matching tables, modules, tests, snippets, or commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groups.map((section) => {
              const SectionIcon = GROUP_ICON_MAP[section.group.id];
              return (
                <div key={section.group.id}>
                  {/* Sticky Crisp Monospace Group Header */}
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc]/95 px-4 py-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase backdrop-blur-sm dark:border-[#27272a] dark:bg-[#09090b]/95 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <SectionIcon className="h-3 w-3" />
                      {section.group.header}
                    </span>
                    <span className="tabular-nums opacity-70">
                      {section.items.length < section.totalMatched
                        ? `${section.items.length} / ${section.totalMatched}`
                        : section.totalMatched}
                    </span>
                  </div>

                  <div className="divide-y divide-[#e2e8f0]/70 dark:divide-[#27272a]/70">
                    {section.items.map((item) => {
                      runningIndex += 1;
                      const itemIndex = runningIndex;
                      const isSelected = itemIndex === activeIndex;
                      const ItemIcon =
                        item.group === 'actions'
                          ? getActionIcon(item.actionId)
                          : GROUP_ICON_MAP[item.group];

                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[itemIndex] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(itemIndex)}
                          onClick={() => executeItem(item, false)}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-[#f1f5f9] dark:bg-zinc-900'
                              : 'bg-transparent hover:bg-[#f8fafc] dark:hover:bg-zinc-900/50'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center border ${GROUP_BADGE_CLASS[item.group]}`}
                            >
                              <ItemIcon className="h-3 w-3" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-mono text-xs font-medium text-slate-900 dark:text-zinc-100">
                                {item.title}
                              </div>
                              <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                                {item.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {item.secondaryRoute && (
                              <span
                                role="link"
                                tabIndex={-1}
                                title="Open & pan/zoom in /relations ER graph (Shift+Enter)"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  executeItem(item, true);
                                }}
                                className="inline-flex items-center gap-1 border border-[#e2e8f0] bg-white px-1.5 py-0.5 font-mono text-[9px] font-medium text-slate-600 hover:border-emerald-500 hover:text-emerald-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-emerald-400 dark:hover:text-emerald-400"
                              >
                                <GitBranch className="h-2.5 w-2.5" />
                                <span className="hidden sm:inline">Graph</span>
                              </span>
                            )}
                            {item.metric && (
                              <span className="hidden font-mono text-[10px] tabular-nums text-slate-500 sm:inline dark:text-zinc-400">
                                {item.metric}
                              </span>
                            )}
                            {isSelected && (
                              <CornerDownLeft className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-2 font-mono text-[10px] text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>↑↓ Move</span>
            <span>↵ Open</span>
            <span>⇧↵ Graph</span>
            <span>ESC Close</span>
          </div>
          <span className="tabular-nums">{totalMatched} indexed matches</span>
        </div>
      </div>
    </div>
  );
}
