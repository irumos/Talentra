import { useEffect, useState } from 'react';

const TICK_COUNT = 21;

export function ScrollRuler() {
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll <= 0) {
        setScrollPct(0);
        return;
      }
      const next = Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100)));
      setScrollPct(next);
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const paddedPct = `${String(scrollPct).padStart(2, '0')}%`;

  return (
    <aside
      aria-label="Vertical scroll measurement ruler"
      className="pointer-events-none fixed top-0 right-0 z-30 hidden h-screen w-9 flex-col items-center justify-between border-l border-[#e2e8f0] bg-[#f8fafc]/80 py-3 backdrop-blur-sm select-none md:flex dark:border-[#27272a] dark:bg-[#09090b]/80"
    >
      <span className="font-mono text-[9px] font-medium tracking-wider text-slate-500 dark:text-zinc-500">
        00
      </span>

      <div className="relative my-3 flex w-full flex-1 flex-col items-end justify-between pr-0">
        {/* Background vertical spine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-[1px] h-full w-[1px] bg-[#e2e8f0] dark:bg-[#27272a]"
        />
        {/* Active scroll fill bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-[2px] bg-slate-900 transition-[height] duration-100 ease-out dark:bg-zinc-100"
          style={{ height: `${scrollPct}%` }}
        />

        {/* Tick marks */}
        {Array.from({ length: TICK_COUNT }).map((_, idx) => {
          const isMajor = idx % 5 === 0;
          const isMid = idx % 5 !== 0 && idx % 2 === 0;
          const tickWidth = isMajor ? 'w-4' : isMid ? 'w-2.5' : 'w-1.5';
          const tickRatio = (idx / (TICK_COUNT - 1)) * 100;
          const isActive = tickRatio <= scrollPct;

          return (
            <div key={idx} className="relative flex w-full items-center justify-end">
              {isMajor && idx > 0 && idx < TICK_COUNT - 1 && (
                <span className="mr-1 font-mono text-[8px] tabular-nums text-slate-400 dark:text-zinc-600">
                  {Math.round(tickRatio)}
                </span>
              )}
              <span
                className={`block h-[1px] ${tickWidth} transition-colors ${
                  isActive
                    ? 'bg-slate-900 dark:bg-zinc-100'
                    : 'bg-slate-300 dark:bg-zinc-700'
                }`}
              />
            </div>
          );
        })}

        {/* Floating live marker */}
        <div
          className="absolute right-[1px] h-[2px] w-6 -translate-y-1/2 bg-emerald-600 transition-[top] duration-100 ease-out dark:bg-emerald-400"
          style={{ top: `${scrollPct}%` }}
        />
      </div>

      <div className="flex flex-col items-center gap-0.5 border-t border-[#e2e8f0] pt-2 dark:border-[#27272a]">
        <span className="font-mono text-[10px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
          {paddedPct}
        </span>
        <span className="font-mono text-[7px] tracking-widest text-slate-400 uppercase dark:text-zinc-500">
          SCR
        </span>
      </div>
    </aside>
  );
}
