import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  KeyRound,
  Lock,
  Mic,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { RlsMaskingSimulator } from '../components/governance/RlsMaskingSimulator';
import {
  FULL_EXECUTIVE_PITCH,
  LIVE_VIEWS_DETAIL,
  PII_CLASSIFICATION_TIERS,
  PITCH_BEATS,
  ROLE_PROFILES,
  buildMetricsSnapshot,
} from '../data/governanceData';
import type { PiiTier } from '../data/entitiesCatalog';

const PII_BADGE_CLASS: Record<PiiTier, string> = {
  PUB: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  INT: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  PER: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  SEN: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

export function GovernancePitchPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedPitch, setCopiedPitch] = useState(false);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleCopyPitch = async () => {
    try {
      await navigator.clipboard.writeText(FULL_EXECUTIVE_PITCH);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = FULL_EXECUTIVE_PITCH;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedPitch(true);
    showToast('60-second Executive Mentor Pitch copied to clipboard.');
    window.setTimeout(() => setCopiedPitch(false), 1800);
  };

  const handleDownloadJson = () => {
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
    showToast('Downloaded talentra-pg18-metrics-snapshot.json');
  };

  const handlePrintPdf = () => {
    showToast('Opening print dialog — choose "Save as PDF".');
    window.setTimeout(() => window.print(), 180);
  };

  return (
    <div className="space-y-5">
      {/* Header Strip + Export Utilities */}
      <section className="bento-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-2.5 flex flex-wrap items-center gap-2 font-mono text-[10px] font-medium tracking-widest uppercase">
              <span className="border border-slate-900 bg-slate-900 px-2 py-0.5 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
                SECTION 08 / 08
              </span>
              <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
                281 RLS TABLES · 762 POLICIES · 6 ROLES
              </span>
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
                28 APPEND-ONLY LEDGERS
              </span>
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl dark:text-zinc-100">
              Security, Governance &amp; Pitch
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              Least-privilege PostgreSQL 18.7 role isolation, masked PII views, 32-byte keyed
              HMAC-SHA-256 cryptography rules, executive 60-second presentation script, and
              export utilities.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex h-9 items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-3 font-mono text-[11px] font-medium text-slate-800 transition-colors hover:border-slate-900 hover:bg-white dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-200 dark:hover:border-zinc-200 dark:hover:bg-[#111114]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download JSON Snapshot</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex h-9 items-center gap-1.5 border border-slate-900 bg-slate-900 px-3 font-mono text-[11px] font-medium text-white transition-opacity hover:opacity-90 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save Executive PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* 6 Non-Superuser Role Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
            <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>6 Non-Superuser PostgreSQL Roles (talentra_roles.sql)</span>
          </div>
          <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-500">
            NOSUPERUSER · NOCREATEROLE · NOBYPASSRLS
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ROLE_PROFILES.map((role) => (
            <article
              key={role.name}
              className="bento-card flex flex-col justify-between p-5 transition-colors hover:border-slate-400 dark:hover:border-zinc-600"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100">
                      {role.name}
                    </h3>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                      {role.archetype}
                    </div>
                  </div>
                  <span className="shrink-0 border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                    NOBYPASSRLS
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                  {role.description}
                </p>

                <div className="mt-3 space-y-2 border-t border-[#e2e8f0] pt-3 dark:border-[#27272a]">
                  <div className="flex flex-wrap gap-1">
                    {role.granted.map((priv) => (
                      <span
                        key={priv}
                        className="border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-sky-700 dark:text-sky-400"
                      >
                        + {priv}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {role.denied.map((deny) => (
                      <span
                        key={deny}
                        className="border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium text-rose-700 dark:text-rose-400"
                      >
                        − {deny}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-[#e2e8f0] pt-2.5 font-mono text-[10px] text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
                <span className="text-slate-400 dark:text-zinc-500">RLS SCOPE:</span>{' '}
                {role.rlsScope}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Live RLS & PII Masking Simulator */}
      <RlsMaskingSimulator />

      {/* 5 Live Views & 4-Tier PII Classification Legend */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 5 Live Views */}
        <article className="bento-card flex flex-col">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4 dark:border-[#27272a]">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <div>
                <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                  Security &amp; Telemetry Views
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  5 Live PostgreSQL Views
                </h3>
              </div>
            </div>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              public SCHEMA
            </span>
          </div>

          <div className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
            {LIVE_VIEWS_DETAIL.map((view) => (
              <div key={view.name} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    {view.schema}.{view.name}
                  </code>
                  <span
                    className={`border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                      view.badge === 'PII MASKED'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : view.badge === 'ADMIN'
                          ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400'
                          : 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400'
                    }`}
                  >
                    {view.badge}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
                  {view.purpose}
                </p>
                <div className="mt-1 font-mono text-[10px] text-slate-500 dark:text-zinc-500">
                  {view.protectionNote}
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* 4-Tier PII Classification Legend */}
        <article className="bento-card flex flex-col">
          <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4 dark:border-[#27272a]">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              <div>
                <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                  Masking &amp; HMAC-SHA-256 Policy
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  4-Tier PII Classification Legend
                </h3>
              </div>
            </div>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
              273 TABLES
            </span>
          </div>

          <div className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
            {PII_CLASSIFICATION_TIERS.map((item) => (
              <div key={item.tier} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${PII_BADGE_CLASS[item.tier]}`}
                    >
                      {item.tier}
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {item.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-400">
                    {item.tableCount} tables
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-slate-600 dark:text-zinc-400">
                  <strong className="font-medium text-slate-800 dark:text-zinc-200">
                    Masking:
                  </strong>{' '}
                  {item.maskingRule}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-zinc-400">
                  <strong className="font-medium text-slate-800 dark:text-zinc-200">
                    Crypto / Guard:
                  </strong>{' '}
                  {item.cryptoRule}
                </p>

                <div className="mt-2 flex flex-wrap gap-1">
                  {item.examples.map((ex) => (
                    <code
                      key={ex}
                      className="border border-[#e2e8f0] bg-[#f8fafc] px-1.5 py-0.5 font-mono text-[9px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400"
                    >
                      {ex}
                    </code>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Executive Mentor Pitch Card */}
      <section className="bento-card p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] pb-4 dark:border-[#27272a]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950">
              <Mic className="h-4 w-4" />
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                60-Second Narrative · Phases 1–5
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                Executive Mentor Pitch Card
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyPitch}
            className="no-print inline-flex h-8 items-center gap-1.5 border border-[#e2e8f0] bg-[#f8fafc] px-3 font-mono text-[11px] font-medium text-slate-800 transition-colors hover:border-slate-900 hover:bg-white dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-200 dark:hover:border-zinc-100 dark:hover:bg-[#111114]"
          >
            {copiedPitch ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-400">Pitch Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Pitch</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          {PITCH_BEATS.map((beat) => (
            <article
              key={beat.window}
              className="flex flex-col justify-between border border-[#e2e8f0] bg-[#f8fafc] p-4 dark:border-[#27272a] dark:bg-[#09090b]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[9px]">
                  <span className="border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 font-semibold text-sky-700 dark:text-sky-400">
                    {beat.window}
                  </span>
                  <span className="text-slate-500 uppercase dark:text-zinc-500">
                    {beat.phase}
                  </span>
                </div>
                <h4 className="mt-2.5 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  {beat.heading}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                  &ldquo;{beat.script}&rdquo;
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3 font-mono text-[10px] text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            VERIFIED CLAIMS: 281 tables · 22.05M rows · 853 RESTRICT FKs · 130/130 PASS · 98.7/100
          </span>
          <span>TARGET DURATION: 60 SECONDS</span>
        </div>
      </section>

      {/* Toast Confirmation */}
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
    </div>
  );
}
