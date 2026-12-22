import { Menu, MonitorPlay, Moon, Search, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import type { NavRouteItem } from '../data/talentraMetrics';

interface TopBarProps {
  activeRoute: NavRouteItem;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  onStartPresentation: () => void;
}

export function TopBar({
  activeRoute,
  onOpenSearch,
  onOpenMobileMenu,
  onStartPresentation,
}: TopBarProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#e2e8f0] bg-[#f8fafc]/90 px-4 backdrop-blur-md md:px-6 dark:border-[#27272a] dark:bg-[#09090b]/90">
      {/* Left: mobile toggle + active route identifier */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-8 w-8 items-center justify-center border border-[#e2e8f0] bg-white text-slate-700 hover:border-slate-400 lg:hidden dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-600"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <span className="border border-[#e2e8f0] bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-100">
            {activeRoute.code}
          </span>
          <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base dark:text-zinc-100">
            {activeRoute.label}
          </h1>
          <span className="hidden border-l border-[#e2e8f0] pl-2.5 font-mono text-[11px] tracking-wider text-slate-500 uppercase sm:inline dark:border-[#27272a] dark:text-zinc-500">
            {activeRoute.accentTag}
          </span>
        </div>
      </div>

      {/* Right: status chip + global search + theme toggle */}
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-1.5 border border-[#e2e8f0] bg-white px-2.5 py-1.5 font-mono text-[10px] font-medium tracking-wider text-slate-600 xl:flex dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400">
          <span className="inline-block h-1.5 w-1.5 bg-emerald-500 dark:bg-emerald-400" />
          <span>PG 18.7 · TALENTRA_V2</span>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-8 items-center gap-2 border border-[#e2e8f0] bg-white px-2.5 text-xs text-slate-500 transition-colors hover:border-slate-400 hover:text-slate-900 sm:w-64 md:w-72 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
          aria-label="Open Spotlight command palette (Cmd+K, Ctrl+K, or /)"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden flex-1 truncate text-left sm:inline">Spotlight search…</span>
          <span className="flex items-center gap-1">
            <kbd className="border border-[#e2e8f0] bg-[#f8fafc] px-1 py-0.5 font-mono text-[9px] font-medium text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              ⌘K
            </kbd>
            <kbd className="border border-[#e2e8f0] bg-[#f8fafc] px-1 py-0.5 font-mono text-[9px] font-medium text-slate-500 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              /
            </kbd>
          </span>
        </button>

        <button
          type="button"
          onClick={onStartPresentation}
          title="Start Guided 5-Step Presentation Mode (shortcut P)"
          aria-label="Start presentation mode (shortcut P)"
          className="flex h-8 items-center gap-1.5 border border-[#e2e8f0] bg-white px-2.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-700 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-sky-400 dark:hover:text-sky-400"
        >
          <MonitorPlay className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Present</span>
          <kbd className="hidden border border-[#e2e8f0] bg-[#f8fafc] px-1 py-0.5 font-mono text-[9px] font-medium text-slate-500 md:inline dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
            P
          </kbd>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to Crisp Light Mode' : 'Switch to Obsidian Dark Mode'}
          className="flex h-8 items-center gap-1.5 border border-[#e2e8f0] bg-white px-2.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:text-zinc-100"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">LIGHT</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">DARK</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
