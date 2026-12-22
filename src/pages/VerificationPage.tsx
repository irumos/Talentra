import { QaTestMatrix } from '../components/verification/QaTestMatrix';
import { VerificationStepper } from '../components/verification/VerificationStepper';
import {
  INDEX_METRICS,
  SECURITY_QA_METRICS,
} from '../data/talentraMetrics';

export function VerificationPage() {
  const kpis = [
    {
      label: 'Automated Tests',
      value: `${SECURITY_QA_METRICS.testsPassed} / ${SECURITY_QA_METRICS.testsTotal}`,
      sublabel: '100% PASS · 0 Failed · 0 Blocked',
    },
    {
      label: 'Disabled Triggers',
      value: String(SECURITY_QA_METRICS.disabledTriggers),
      sublabel: `${SECURITY_QA_METRICS.triggers} active triggers verified`,
    },
    {
      label: 'Invalid Indexes',
      value: String(INDEX_METRICS.invalidIndexes),
      sublabel: `${INDEX_METRICS.total} valid indexes online`,
    },
    {
      label: 'Invoice Reconciliation',
      value: `${SECURITY_QA_METRICS.invoiceMathMismatches} / ${SECURITY_QA_METRICS.invoicesAudited}`,
      sublabel: 'Zero mismatches across 50 audited invoices',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="bento-card p-6">
        <div className="max-w-3xl">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
            <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
              SECTION 06 / 08
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              QA AUDIT · LEAST-PRIVILEGE ROLES
            </span>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
              130 / 130 PASS
            </span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
            Verification &amp; QA
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
            Five-stage engineering verification pipeline and full searchable 130-test QA matrix
            covering referential integrity, <span className="font-mono">btree_gist</span>{' '}
            exclusions, non-superuser RLS isolation, concurrency stress tests, and financial audits.
          </p>
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bento-card flex flex-col justify-between p-5">
            <div className="font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              {kpi.label}
            </div>
            <div className="mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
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

      {/* Searchable 130/130 QA Test Matrix */}
      <QaTestMatrix />
    </div>
  );
}
