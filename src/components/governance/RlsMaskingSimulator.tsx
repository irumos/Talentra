import { useMemo, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert, ShieldCheck, TerminalSquare } from 'lucide-react';
import {
  SIMULATOR_ROLES,
  SIMULATOR_ROWS,
  type SimulatorRoleId,
} from '../../data/rlsSimulatorData';

export function RlsMaskingSimulator() {
  const [activeRoleId, setActiveRoleId] = useState<SimulatorRoleId>('talentra_app_org_a');

  const activeRole = useMemo(
    () => SIMULATOR_ROLES.find((r) => r.id === activeRoleId) ?? SIMULATOR_ROLES[0],
    [activeRoleId],
  );

  const visibleRows = useMemo(
    () => SIMULATOR_ROWS.filter((row) => row.visibleTo.includes(activeRole.id)),
    [activeRole.id],
  );

  const hiddenRows = useMemo(
    () => SIMULATOR_ROWS.filter((row) => !row.visibleTo.includes(activeRole.id)),
    [activeRole.id],
  );

  const hiddenCount = hiddenRows.length;

  return (
    <section className="bento-card overflow-hidden">
      {/* Header + Role Switcher Bar */}
      <div className="space-y-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Interactive Policy Sandbox · Live pg_policies Predicates</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Live RLS &amp; PII Masking Simulator
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Switch PostgreSQL roles to observe real-time tenant row filtering,{' '}
              <span className="font-mono">v_candidate_contact_masked</span> /{' '}
              <span className="font-mono">HMAC-SHA-256</span> masking, and active{' '}
              <span className="font-mono">USING (...)</span> predicates.
            </p>
          </div>

          {/* RLS Filtered Counter */}
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-semibold tabular-nums ${
              hiddenCount > 0
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {hiddenCount > 0 ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            <span>
              RLS Filtered: {hiddenCount} {hiddenCount === 1 ? 'row' : 'rows'} hidden
            </span>
          </div>
        </div>

        {/* 6 Role Switcher Pills */}
        <div className="flex flex-wrap gap-1.5">
          {SIMULATOR_ROLES.map((role) => {
            const isActive = role.id === activeRole.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setActiveRoleId(role.id)}
                className={`border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100'
                }`}
              >
                {role.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid: Preview Table + Active Policy Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        {/* Left: Live Preview Table */}
        <div className="min-w-0 xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-[#e2e8f0] bg-[#f8fafc] font-mono text-[10px] uppercase dark:border-[#27272a] dark:bg-[#09090b]">
                <tr>
                  <th className="px-4 py-3 font-medium text-slate-500 dark:text-zinc-400">
                    Table &amp; Tenant
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <span className="border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                      PUB
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <span className="border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 dark:text-sky-400">
                      INT
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <span className="border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 dark:text-amber-400">
                      PER
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <span className="border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-rose-700 dark:text-rose-400">
                      SEN
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#27272a]">
                {visibleRows.map((row) => {
                  const perBadge = row.perBadgeByMode?.[activeRole.maskingMode];
                  const senBadge = row.senBadgeByMode?.[activeRole.maskingMode];
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-[#f8fafc] dark:hover:bg-zinc-900/60"
                    >
                      <td className="px-4 py-3 align-top">
                        <div className="font-mono text-[11px] font-semibold text-slate-900 dark:text-zinc-100">
                          {row.tableName}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1 font-mono text-[9px]">
                          <span className="border border-[#e2e8f0] bg-[#f8fafc] px-1 py-0.5 text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400">
                            {row.recordKey}
                          </span>
                          <span
                            className={`border px-1 py-0.5 font-semibold ${
                              row.tenantTag.includes('Org A')
                                ? 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-400'
                                : 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-400'
                            }`}
                          >
                            {row.tenantTag}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-top text-[11px] text-slate-700 dark:text-zinc-300">
                        {row.pubValue}
                      </td>

                      <td className="px-4 py-3 align-top font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                        {row.intValue}
                      </td>

                      <td className="px-4 py-3 align-top font-mono text-[11px]">
                        <div className="text-slate-900 dark:text-zinc-100">
                          {row.perValues[activeRole.maskingMode]}
                        </div>
                        {perBadge && (
                          <span className="mt-1 inline-block border border-amber-500/40 bg-amber-500/10 px-1 py-0.5 text-[8px] font-semibold text-amber-700 dark:text-amber-400">
                            {perBadge}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 align-top font-mono text-[11px]">
                        <div className="text-slate-900 dark:text-zinc-100">
                          {row.senValues[activeRole.maskingMode]}
                        </div>
                        {senBadge && (
                          <span className="mt-1 inline-block border border-rose-500/40 bg-rose-500/10 px-1 py-0.5 text-[8px] font-semibold text-rose-700 dark:text-rose-400">
                            {senBadge}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Hidden Rows Audit Strip */}
          <div className="border-t border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 dark:border-[#27272a] dark:bg-[#09090b]">
            {hiddenCount === 0 ? (
              <div className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                All 5 / 5 sample rows visible under {activeRole.label} (no RLS rows hidden).
              </div>
            ) : (
              <div className="space-y-1">
                <div className="font-mono text-[10px] font-semibold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                  Hidden by PostgreSQL RLS ({hiddenCount} of {SIMULATOR_ROWS.length}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {hiddenRows.map((row) => (
                    <span
                      key={row.id}
                      className="border border-amber-500/30 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-[#111114] dark:text-zinc-400"
                    >
                      <strong className="text-slate-900 dark:text-zinc-200">
                        {row.recordKey}
                      </strong>
                      : {row.hiddenReasonByRole[activeRole.id] ?? 'Filtered by RLS'}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Active RLS Predicate & REVOKE Side Panel */}
        <aside className="flex flex-col justify-between gap-4 border-t border-[#e2e8f0] bg-[#f8fafc] p-5 xl:col-span-4 xl:border-t-0 xl:border-l dark:border-[#27272a] dark:bg-[#09090b]">
          <div className="space-y-3.5">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                <TerminalSquare className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>Active Session Context</span>
              </div>
              <pre className="mt-1.5 overflow-x-auto border border-[#e2e8f0] bg-white p-2.5 font-mono text-[10px] leading-relaxed text-slate-800 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-200">
                {activeRole.sessionSql}
              </pre>
            </div>

            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Active USING (...) RLS Predicate</span>
              </div>
              <div className="mt-1 truncate font-mono text-[9px] text-slate-500 dark:text-zinc-500">
                {activeRole.policyName}
              </div>
              <pre className="mt-1 overflow-x-auto border border-[#e2e8f0] bg-white p-2.5 font-mono text-[10px] leading-relaxed text-sky-800 dark:border-[#27272a] dark:bg-[#111114] dark:text-sky-300">
                {activeRole.usingPredicate}
              </pre>
            </div>

            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                <span>REVOKE &amp; Immutability Guards</span>
              </div>
              <div className="mt-1.5 flex flex-col gap-1.5">
                {activeRole.revokeBadges.map((badge) => (
                  <span
                    key={badge}
                    className="border border-rose-500/35 bg-rose-500/10 px-2 py-1 font-mono text-[9px] font-semibold text-rose-700 dark:text-rose-400"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-[#e2e8f0] pt-3 text-[11px] leading-relaxed text-slate-600 dark:border-[#27272a] dark:text-zinc-400">
            <div className="mb-1 font-mono text-[9px] text-slate-500 uppercase dark:text-zinc-500">
              Source View: {activeRole.activeView}
            </div>
            {activeRole.summary}
          </div>
        </aside>
      </div>
    </section>
  );
}
