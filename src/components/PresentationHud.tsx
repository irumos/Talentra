import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
  X,
} from 'lucide-react';
import { PRESENTATION_STEPS } from '../data/presentationStory';

interface PresentationHudProps {
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

export function PresentationHud({
  currentStepIndex,
  onSelectStep,
  onPrev,
  onNext,
  onExit,
}: PresentationHudProps) {
  const [cueOpen, setCueOpen] = useState(true);
  const step = PRESENTATION_STEPS[currentStepIndex] ?? PRESENTATION_STEPS[0];
  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === PRESENTATION_STEPS.length - 1;

  return (
    <div
      role="region"
      aria-label="Guided presentation controls"
      className="no-print toast-enter fixed bottom-4 left-1/2 z-40 w-[min(94vw,860px)] -translate-x-1/2 border border-[#e2e8f0] bg-white/95 shadow-2xl backdrop-blur-md dark:border-[#27272a] dark:bg-[#111114]/95"
    >
      {/* Collapsible Speaker Cue Card */}
      {cueOpen && (
        <div className="border-b border-[#e2e8f0] bg-[#f8fafc]/95 px-4 py-3.5 md:px-5 dark:border-[#27272a] dark:bg-[#09090b]/95">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
              <span className="inline-flex items-center gap-1 border border-slate-900 bg-slate-900 px-1.5 py-0.5 font-semibold text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
                <MessageSquareQuote className="h-3 w-3" />
                STEP {step.code} / 05
              </span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100">
                {step.title}
              </span>
            </div>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              {step.metricBadge}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-700 md:text-[13px] dark:text-zinc-300">
            {step.speakerCue}
          </p>
        </div>
      )}

      {/* 5-Step Story Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 md:px-4">
        {/* Prev / Next */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isFirst}
            onClick={onPrev}
            className="inline-flex h-8 items-center gap-1 border border-[#e2e8f0] bg-[#f8fafc] px-2.5 font-mono text-[10px] font-semibold text-slate-800 transition-colors hover:border-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-200 dark:hover:border-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={onNext}
            className="inline-flex h-8 items-center gap-1 border border-slate-900 bg-slate-900 px-2.5 font-mono text-[10px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
          >
            <span>{isLast ? 'Final' : 'Next'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 5-Step Interactive Progress Indicator */}
        <div className="flex flex-1 items-center justify-center gap-1.5 px-2">
          {PRESENTATION_STEPS.map((item, idx) => {
            const isActive = idx === currentStepIndex;
            const isDone = idx < currentStepIndex;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => onSelectStep(idx)}
                title={`Step ${item.code}: ${item.title} (${item.metricBadge})`}
                aria-label={`Jump to Step ${item.stepNumber}: ${item.title}`}
                className="group flex flex-1 flex-col items-center gap-1 py-1"
              >
                <div
                  className={`h-1.5 w-full transition-colors ${
                    isActive
                      ? 'bg-sky-500 dark:bg-sky-400'
                      : isDone
                        ? 'bg-emerald-500 dark:bg-emerald-400'
                        : 'bg-slate-200 group-hover:bg-slate-400 dark:bg-zinc-800 dark:group-hover:bg-zinc-600'
                  }`}
                />
                <span
                  className={`hidden font-mono text-[9px] tabular-nums sm:inline ${
                    isActive
                      ? 'font-bold text-slate-900 dark:text-zinc-100'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {item.code}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cue Toggle + Exit (Esc) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCueOpen((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1 border border-[#e2e8f0] bg-[#f8fafc] px-2 font-mono text-[10px] font-medium text-slate-700 hover:border-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-zinc-200"
          >
            {cueOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hide Cue</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cue</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-8 items-center gap-1 border border-rose-500/45 bg-rose-500/10 px-2.5 font-mono text-[10px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-400"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit (Esc)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
