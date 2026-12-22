import { useState } from 'react';
import { CheckCircle2, FileCode2 } from 'lucide-react';
import { VERIFICATION_STAGES } from '../../data/scorecardQaData';

export function VerificationStepper() {
  const [activeIndex, setActiveIndex] = useState<number>(3); // Default to 130-Test Suite
  const activeStage = VERIFICATION_STAGES[activeIndex] ?? VERIFICATION_STAGES[0];

  return (
    <section className="bento-card p-5 md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
        <div>
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
            End-to-End Pipeline
          </div>
          <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-zinc-100">
            5-Stage Verification Stepper
          </h3>
        </div>
        <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
          5 / 5 STAGES COMPLETE
        </span>
      </div>

      {/* Horizontal Stepper Track */}
      <div className="relative grid grid-cols-1 gap-3 md:grid-cols-5">
        {VERIFICATION_STAGES.map((stage, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={stage.step}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative flex flex-col items-start border p-3.5 text-left transition-colors ${
                isSelected
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-700 hover:border-slate-400 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-zinc-600'
              }`}
            >
              <div className="mb-2 flex w-full items-center justify-between">
                <span
                  className={`font-mono text-[10px] font-semibold tabular-nums ${
                    isSelected
                      ? 'text-slate-300 dark:text-zinc-600'
                      : 'text-slate-500 dark:text-zinc-500'
                  }`}
                >
                  STEP {stage.step}
                </span>
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    isSelected
                      ? 'text-emerald-400 dark:text-emerald-600'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                />
              </div>

              <div className="font-mono text-xs font-semibold">{stage.shortTitle}</div>
              <div
                className={`mt-1 line-clamp-1 text-[10px] ${
                  isSelected
                    ? 'text-slate-300 dark:text-zinc-600'
                    : 'text-slate-500 dark:text-zinc-500'
                }`}
              >
                {stage.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Stage Detail Panel */}
      <div className="mt-4 grid grid-cols-1 gap-4 border border-[#e2e8f0] bg-[#f8fafc] p-5 lg:grid-cols-3 dark:border-[#27272a] dark:bg-[#09090b]">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
              {activeStage.status}
            </span>
            <span className="text-slate-500 uppercase dark:text-zinc-500">
              Stage {activeStage.step} of 05
            </span>
          </div>
          <h4 className="mt-2 text-base font-semibold text-slate-900 dark:text-zinc-100">
            {activeStage.title}
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            {activeStage.scope}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <FileCode2 className="mr-1 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
            {activeStage.artifacts.map((art) => (
              <code
                key={art}
                className="border border-[#e2e8f0] bg-white px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-300"
              >
                {art}
              </code>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          {activeStage.metrics.map((m) => (
            <div
              key={m.label}
              className="flex flex-col justify-between border border-[#e2e8f0] bg-white p-3 dark:border-[#27272a] dark:bg-[#111114]"
            >
              <span className="font-mono text-[9px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                {m.label}
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                {m.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
