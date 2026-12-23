import { LiveQaSourceBar } from '../components/LiveQaSourceBar';
import { QaTestMatrix } from '../components/verification/QaTestMatrix';
import { VerificationStepper } from '../components/verification/VerificationStepper';
import { useLiveQa } from '../context/LiveQaContext';
import { getScoreTone } from '../data/liveQaTypes';

export function VerificationPage() {
  const { snapshot } = useLiveQa();
  const overallTone = getScoreTone(snapshot.scores.overall);
  const q62 = snapshot.benchmarks.q6_2;

  const kpis = [
    {
      label: 'Automated Tests',
      value: `${snapshot.passedTests} / ${snapshot.totalTests}`,
      sublabel: `${snapshot.scores.overall.toFixed(2)}% score · ${snapshot.durationSec.toFixed(2)}s run`,
      valueClass: overallTone.text,
    },
    {
      label: 'Failed / Warned',
      value: `${snapshot.failedTests} / ${snapshot.warnedTests}`,
      sublabel: snapshot.failedTests === 0 ? 'Zero failures on latest run' : 'Inspect failed tests below',
      valueClass:
        snapshot.failedTests > 0
          ? 'text-rose-700 dark:text-rose-400'
          : snapshot.warnedTests > 0
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Entities Scored',
      value: String(snapshot.entityCount),
      sublabel: 'All logical base tables in qa.entity_kpi_score',
      valueClass: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: 'Live Q6.2 Benchmark',
      value: q62 ? `${q62.executionMs.toFixed(3)} ms` : '—',
      sublabel: q62 ? `Plan ${q62.planningMs.toFixed(3)} ms · ${q62.nodeType}` : '5M app lookup + sort',
      valueClass: 'text-emerald-700 dark:text-emerald-400',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card space-y-4 p-6">
        <div className="max-w-3xl">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
            <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
              SECTION 06 / 08
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              LIVE QA CHECKLIST · qa.test_case_result
            </span>
            <span className={`border px-2 py-0.5 font-semibold ${overallTone.badge}`}>
              {snapshot.passedTests} / {snapshot.totalTests} PASS
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
            Verification &amp; QA
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            Five-stage engineering verification pipeline and full searchable{' '}
            {snapshot.totalTests}-test live checklist from{' '}
            <span className="font-mono">qa.test_case_result</span> covering Data Quality,
            Relationships, Constraints, Security &amp; RLS, Performance, and Reconciliation.
          </p>
        </div>

        <LiveQaSourceBar />
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bento-card flex flex-col justify-between p-5">
            <div className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              {kpi.label}
            </div>
            <div
              className={`mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums ${kpi.valueClass}`}
            >
              {kpi.value}
            </div>
            <div className="mt-2 font-mono text-[11px] text-slate-500 dark:text-zinc-400">
              {kpi.sublabel}
            </div>
          </div>
        ))}
      </section>

      {/* 5-Stage Horizontal Verification Stepper */}
      <VerificationStepper />

      {/* Live 515+ QA Test Checklist */}
      <QaTestMatrix />
    </div>
  );
}
