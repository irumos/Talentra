import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CheckSquare,
  Database,
  GitBranch,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  TerminalSquare,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  INVENTORY_METRICS,
  NAV_ROUTES,
  SCALE_METRICS,
  formatCompact,
  type NavRouteItem,
} from '../data/talentraMetrics';

const ICON_MAP: Record<NavRouteItem['iconKey'], LucideIcon> = {
  overview: LayoutGrid,
  entities: Database,
  relations: GitBranch,
  scorecard: CheckSquare,
  scale: BarChart3,
  verification: Activity,
  benchmarks: TerminalSquare,
  governance: ShieldCheck,
};

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const sidebarContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-[#f8fafc] dark:bg-[#09090b]">
      {/* Brand header */}
      <div
        className={`flex h-14 items-center border-b border-[#e2e8f0] dark:border-[#27272a] ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-slate-900 bg-slate-900 font-mono text-xs font-bold text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
            T
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
                TALENTRA
              </div>
              <div className="truncate font-mono text-[10px] tracking-wider text-slate-500 uppercase dark:text-zinc-500">
                PG 18.7 · PHASE 5
              </div>
            </div>
          )}
        </div>

        {/* Mobile close */}
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-7 w-7 items-center justify-center border border-[#e2e8f0] text-slate-600 hover:bg-slate-200/70 lg:hidden dark:border-[#27272a] dark:text-zinc-400 dark:hover:bg-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation section */}
      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 py-3">
        {!isCompact && (
          <div className="mb-2 flex items-center justify-between px-2 font-mono text-[10px] font-medium tracking-widest text-slate-400 uppercase dark:text-zinc-600">
            <span>Architecture Views</span>
            <span>08</span>
          </div>
        )}

        <ul className="space-y-1">
          {NAV_ROUTES.map((route) => {
            const Icon = ICON_MAP[route.iconKey];
            return (
              <li key={route.path}>
                <NavLink
                  to={route.path}
                  end={route.path === '/overview'}
                  onClick={onCloseMobile}
                  title={isCompact ? `${route.code} ${route.label}` : undefined}
                  className={({ isActive }) =>
                    [
                      'group flex items-center border transition-colors',
                      isCompact ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2',
                      isActive
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                        : 'border-transparent text-slate-600 hover:border-[#e2e8f0] hover:bg-white hover:text-slate-900 dark:text-zinc-400 dark:hover:border-[#27272a] dark:hover:bg-[#111114] dark:hover:text-zinc-100',
                    ].join(' ')
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      {!isCompact && (
                        <>
                          <span className="flex-1 truncate text-[13px] font-medium">
                            {route.label}
                          </span>
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              isActive
                                ? 'text-slate-300 dark:text-zinc-600'
                                : 'text-slate-400 dark:text-zinc-600'
                            }`}
                          >
                            {route.code}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer telemetry summary + collapse toggle */}
      <div className="border-t border-[#e2e8f0] p-2 dark:border-[#27272a]">
        {!isCompact && (
          <div className="mb-2 border border-[#e2e8f0] bg-white p-2.5 dark:border-[#27272a] dark:bg-[#111114]">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 dark:text-zinc-500">
              <span>LIVE SNAPSHOT</span>
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <span className="inline-block h-1.5 w-1.5 bg-current" />
                VERIFIED
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
              <div>
                <div className="text-[9px] text-slate-400 uppercase dark:text-zinc-600">
                  Tables
                </div>
                <div className="font-semibold text-slate-900 dark:text-zinc-100">
                  {INVENTORY_METRICS.totalBaseTables}
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-400 uppercase dark:text-zinc-600">
                  Rows
                </div>
                <div className="font-semibold text-slate-900 dark:text-zinc-100">
                  {formatCompact(SCALE_METRICS.totalSeededRows)}
                </div>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden w-full items-center border border-[#e2e8f0] bg-white px-2.5 py-2 font-mono text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 lg:flex dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100 ${
            isCompact ? 'justify-center' : 'justify-between'
          }`}
        >
          {!isCompact && <span>Collapse</span>}
          {isCompact ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`fixed top-0 left-0 z-30 hidden h-screen border-r border-[#e2e8f0] transition-[width] duration-200 lg:block dark:border-[#27272a] ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {sidebarContent(collapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#e2e8f0] dark:border-[#27272a]">
            {sidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
