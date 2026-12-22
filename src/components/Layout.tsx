import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { PRESENTATION_STEPS } from '../data/presentationStory';
import { NAV_ROUTES } from '../data/talentraMetrics';
import { AmbientGlow } from './AmbientGlow';
import { GlobalSearchModal } from './GlobalSearchModal';
import { PresentationHud } from './PresentationHud';
import { ScrollRuler } from './ScrollRuler';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

const SIDEBAR_STORAGE_KEY = 'talentra-sidebar-collapsed';

function readSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(readSidebarCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [presentationStep, setPresentationStep] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeRouteIndex = Math.max(
    0,
    NAV_ROUTES.findIndex((route) => route.path === pathname),
  );
  const activeRoute = NAV_ROUTES[activeRouteIndex] ?? NAV_ROUTES[0];

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
    } catch {
      // Ignore storage failures
    }
  }, [sidebarCollapsed]);

  const goToPresentationStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(PRESENTATION_STEPS.length - 1, index));
      const target = PRESENTATION_STEPS[clamped];
      if (target.enableBeautifyOnEnter) {
        try {
          window.localStorage.setItem('talentra-relations-beautify', 'true');
        } catch {
          // Ignore storage errors
        }
      }
      setPresentationStep(clamped);
      navigate(target.route);
    },
    [navigate],
  );

  const startPresentation = useCallback(() => {
    setPresentationMode(true);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    goToPresentationStep(0);
  }, [goToPresentationStep]);

  const exitPresentation = useCallback(() => {
    setPresentationMode(false);
  }, []);

  const handleTogglePresentation = useCallback(() => {
    if (presentationMode) {
      exitPresentation();
    } else {
      startPresentation();
    }
  }, [presentationMode, exitPresentation, startPresentation]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (event.key === '/' && !isEditable && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setSearchOpen(true);
        return;
      }

      // Press P (without modifiers like Ctrl+P) to start Guided Presentation Mode
      if (
        event.key.toLowerCase() === 'p' &&
        !isEditable &&
        !searchOpen &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !presentationMode
      ) {
        event.preventDefault();
        startPresentation();
        return;
      }

      if (presentationMode && !searchOpen && !isEditable) {
        if (event.key === 'Escape') {
          event.preventDefault();
          exitPresentation();
          return;
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          if (presentationStep < PRESENTATION_STEPS.length - 1) {
            goToPresentationStep(presentationStep + 1);
          }
          return;
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          if (presentationStep > 0) {
            goToPresentationStep(presentationStep - 1);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    searchOpen,
    presentationMode,
    presentationStep,
    startPresentation,
    exitPresentation,
    goToPresentationStep,
  ]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="relative min-h-screen bg-[#f8fafc] text-slate-900 dark:bg-[#09090b] dark:text-zinc-100">
      <div className="no-print">
        <AmbientGlow />
      </div>

      {!presentationMode && (
        <div className="no-print">
          <Sidebar
            collapsed={sidebarCollapsed}
            mobileOpen={mobileMenuOpen}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      <div
        className={`relative z-10 flex min-h-screen flex-col transition-[padding] duration-200 print:pr-0 print:pl-0 ${
          presentationMode
            ? 'pl-0 pr-0'
            : `md:pr-9 ${sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'}`
        }`}
      >
        {!presentationMode && (
          <div className="no-print">
            <TopBar
              activeRoute={activeRoute}
              onOpenSearch={() => setSearchOpen(true)}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              onStartPresentation={startPresentation}
            />
          </div>
        )}

        <main
          className={`grid-backdrop flex-1 px-4 py-6 md:px-6 md:py-8 lg:px-8 print:px-0 print:py-0 ${
            presentationMode ? 'pb-48 md:pb-44' : ''
          }`}
        >
          <div key={pathname} className="page-enter mx-auto w-full max-w-[1440px]">
            {children}
          </div>
        </main>

        {!presentationMode && (
          <footer className="no-print border-t border-[#e2e8f0] bg-[#f8fafc]/90 px-4 py-3 font-mono text-[11px] text-slate-500 md:px-6 lg:px-8 dark:border-[#27272a] dark:bg-[#09090b]/90 dark:text-zinc-500">
            <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2">
              <span>TALENTRA_V2 · POSTGRESQL 18.7 · PHASE 5 ANALYTICS SHELL</span>
              <span>⌘K / &lsquo;/&rsquo; SPOTLIGHT · &lsquo;P&rsquo; PRESENT · 281 TABLES · 22,049,045 ROWS</span>
            </div>
          </footer>
        )}
      </div>

      {!presentationMode && (
        <div className="no-print">
          <ScrollRuler />
        </div>
      )}

      {/* Guided 5-Step Presentation Mode HUD */}
      {presentationMode && (
        <PresentationHud
          currentStepIndex={presentationStep}
          onSelectStep={goToPresentationStep}
          onPrev={() => goToPresentationStep(presentationStep - 1)}
          onNext={() => goToPresentationStep(presentationStep + 1)}
          onExit={exitPresentation}
        />
      )}

      {/* Global Spotlight Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print toast-enter fixed right-6 bottom-6 z-50 flex items-center gap-2 border border-emerald-500/50 bg-slate-900 px-4 py-2.5 font-mono text-xs text-white shadow-2xl md:right-14 dark:border-emerald-400/50 dark:bg-zinc-100 dark:text-zinc-950"
        >
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400 dark:text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        presentationMode={presentationMode}
        onTogglePresentation={handleTogglePresentation}
        onToast={showToast}
      />
    </div>
  );
}
