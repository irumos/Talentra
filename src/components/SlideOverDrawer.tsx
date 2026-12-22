import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface SlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  headerBadges?: ReactNode;
  children: ReactNode;
}

export function SlideOverDrawer({
  open,
  onClose,
  eyebrow,
  title,
  subtitle,
  headerBadges,
  children,
}: SlideOverDrawerProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close drawer"
        onClick={onClose}
        className="backdrop-fade-in fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
      />

      {/* Right-anchored panel */}
      <aside className="drawer-slide-in relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#e2e8f0] bg-[#f8fafc] shadow-2xl dark:border-[#27272a] dark:bg-[#09090b]">
        {/* Sticky header */}
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e2e8f0] bg-white px-5 py-4 md:px-6 dark:border-[#27272a] dark:bg-[#111114]">
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <div className="mb-1.5 font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                {eyebrow}
              </div>
            )}
            <h2 className="break-words font-mono text-base font-semibold tracking-tight text-slate-900 md:text-lg dark:text-zinc-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                {subtitle}
              </p>
            )}
            {headerBadges && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">{headerBadges}</div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#e2e8f0] bg-[#f8fafc] text-slate-600 transition-colors hover:border-slate-900 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-100 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 md:px-6">{children}</div>
      </aside>
    </div>
  );
}
