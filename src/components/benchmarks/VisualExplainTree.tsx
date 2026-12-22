import { useState } from 'react';
import {
  ArrowDown,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  HardDrive,
  Layers,
  Zap,
} from 'lucide-react';
import {
  EXPLAIN_PLANS,
  type ExplainPlanPreset,
} from '../../data/explainPlanData';

export function VisualExplainTree() {
  const [activePlanId, setActivePlanId] = useState<ExplainPlanPreset['id']>('q6-1');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(EXPLAIN_PLANS[0].defaultNodeId);
  const [copied, setCopied] = useState(false);

  const activePlan =
    EXPLAIN_PLANS.find((p) => p.id === activePlanId) ?? EXPLAIN_PLANS[0];
  const activeNode =
    activePlan.nodes.find((n) => n.id === selectedNodeId) ??
    activePlan.nodes.find((n) => n.id === activePlan.defaultNodeId) ??
    activePlan.nodes[0];

  const handleSelectPlan = (plan: ExplainPlanPreset) => {
    setActivePlanId(plan.id);
    setSelectedNodeId(plan.defaultNodeId);
  };

  const handleCopyRaw = async () => {
    const text = activePlan.rawLines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="bento-card overflow-hidden">
      {/* Header + Query Toggle */}
      <div className="space-y-4 border-b border-[#e2e8f0] p-5 dark:border-[#27272a]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
              <Layers className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>Interactive Plan Inspector · PostgreSQL 18.7</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-zinc-100">
              Visual EXPLAIN (ANALYZE, BUFFERS) Plan Tree
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
            <span className="inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              {activePlan.seqScans} Seq Scans
            </span>
            <span className="border border-violet-500/40 bg-violet-500/10 px-2 py-1 font-semibold tabular-nums text-violet-700 dark:text-violet-400">
              Plan: {activePlan.planMs.toFixed(3)} ms
            </span>
            <span className="border border-sky-500/40 bg-sky-500/10 px-2 py-1 font-semibold tabular-nums text-sky-700 dark:text-sky-400">
              Exec: {activePlan.execMs.toFixed(3)} ms
            </span>
          </div>
        </div>

        {/* Toggle between Q6.1 and Q6.2 */}
        <div className="flex flex-wrap gap-2">
          {EXPLAIN_PLANS.map((plan) => {
            const isActive = plan.id === activePlan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => handleSelectPlan(plan)}
                className={`border px-3 py-2 font-mono text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border-[#e2e8f0] bg-[#f8fafc] text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100'
                }`}
              >
                {plan.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split View: Execution Tree + Raw EXPLAIN Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12">
        {/* Left: Node-Based Execution Tree */}
        <div className="flex flex-col items-center justify-center bg-[#f8fafc] p-5 md:p-6 xl:col-span-5 dark:bg-[#09090b]">
          <div className="w-full max-w-md space-y-0">
            <div className="mb-3 flex items-center justify-between font-mono text-[10px] text-slate-500 uppercase dark:text-zinc-500">
              <span>Execution Tree (Click node to inspect)</span>
              <span>{activePlan.nodes.length} nodes</span>
            </div>

            {activePlan.nodes.map((node, idx) => {
              const isSelected = node.id === activeNode.id;
              const isBypassed = node.status === 'bypassed';
              const isLeaf = node.status === 'leaf_index';

              return (
                <div key={node.id} className="flex flex-col items-center">
                  {/* Vertical flow connector from previous node */}
                  {idx > 0 && (
                    <div className="flex flex-col items-center py-0.5">
                      <div className="h-5 w-[1px] bg-slate-400 dark:bg-zinc-600" />
                      {node.edgeLabelToParent && (
                        <span className="border border-[#e2e8f0] bg-white px-2 py-0.5 font-mono text-[9px] text-slate-500 dark:border-[#27272a] dark:bg-[#111114] dark:text-zinc-400">
                          {node.edgeLabelToParent}
                        </span>
                      )}
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-[1px] bg-slate-400 dark:bg-zinc-600" />
                        <ArrowDown className="-mt-1 h-3 w-3 rotate-180 text-slate-500 dark:text-zinc-400" />
                      </div>
                    </div>
                  )}

                  {/* Operator Node Card */}
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`w-full border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-sky-500 bg-white ring-2 ring-sky-500/25 dark:border-sky-400 dark:bg-[#111114] dark:ring-sky-400/25'
                        : isBypassed
                          ? 'border-dashed border-emerald-500/50 bg-emerald-50/40 hover:border-emerald-500 dark:border-emerald-400/40 dark:bg-emerald-950/20'
                          : isLeaf
                            ? 'border-[#e2e8f0] bg-white hover:border-sky-400 dark:border-[#27272a] dark:bg-[#111114] dark:hover:border-sky-400'
                            : 'border-[#e2e8f0] bg-white hover:border-slate-400 dark:border-[#27272a] dark:bg-[#111114] dark:hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        {node.operator}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                          isBypassed
                            ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {isBypassed ? (
                          <Zap className="h-2.5 w-2.5" />
                        ) : (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        )}
                        {node.badgeText}
                      </span>
                    </div>

                    <div className="mt-1 truncate font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                      {node.target}
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#e2e8f0] pt-2.5 font-mono text-[10px] tabular-nums dark:border-[#27272a]">
                      <div>
                        <div className="flex items-center gap-1 text-[8px] text-slate-400 uppercase dark:text-zinc-500">
                          <Cpu className="h-2.5 w-2.5" />
                          Time
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-900 dark:text-zinc-100">
                          {node.actualTimeMs}
                        </div>
                      </div>
                      <div>
                        <div className="text-[8px] text-slate-400 uppercase dark:text-zinc-500">
                          Rows
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-900 dark:text-zinc-100">
                          {node.rows}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-[8px] text-slate-400 uppercase dark:text-zinc-500">
                          <HardDrive className="h-2.5 w-2.5" />
                          Buffers
                        </div>
                        <div className="mt-0.5 text-slate-700 dark:text-zinc-300">
                          {node.sharedHit}h / {node.sharedRead}r
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Raw EXPLAIN Output + Explanation */}
        <div className="flex min-w-0 flex-col justify-between border-t border-[#e2e8f0] bg-white xl:col-span-7 xl:border-t-0 xl:border-l dark:border-[#27272a] dark:bg-[#111114]">
          {/* Raw EXPLAIN Box */}
          <div>
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-3 dark:border-[#27272a]">
              <div className="font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase dark:text-zinc-400">
                Raw EXPLAIN (ANALYZE, BUFFERS) Output · {activePlan.code}
              </div>
              <button
                type="button"
                onClick={handleCopyRaw}
                className="inline-flex h-7 items-center gap-1 border border-[#e2e8f0] bg-[#f8fafc] px-2 font-mono text-[10px] font-medium text-slate-700 hover:border-slate-900 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300 dark:hover:border-zinc-200"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Plan</span>
                  </>
                )}
              </button>
            </div>

            <div className="overflow-x-auto bg-[#f8fafc] p-4 dark:bg-[#09090b]">
              <pre className="font-mono text-[11px] leading-6 text-slate-700 dark:text-zinc-300">
                {activePlan.rawLines.map((line, idx) => {
                  const lineNo = idx + 1;
                  const isHighlighted = activeNode.highlightLines.includes(lineNo);
                  return (
                    <div
                      key={`${activePlan.id}-${lineNo}`}
                      className={`flex border-l-2 px-2 transition-colors ${
                        isHighlighted
                          ? 'border-l-sky-500 bg-sky-500/12 font-semibold text-slate-900 dark:border-l-sky-400 dark:bg-sky-500/15 dark:text-zinc-100'
                          : 'border-l-transparent opacity-75'
                      }`}
                    >
                      <span className="mr-3 w-5 shrink-0 text-right select-none tabular-nums text-slate-400 dark:text-zinc-600">
                        {lineNo}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  );
                })}
              </pre>
            </div>
          </div>

          {/* Click-to-Inspect Explanation Card */}
          <div className="space-y-3 border-t border-[#e2e8f0] p-5 dark:border-[#27272a]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[10px] font-semibold tracking-widest text-sky-700 uppercase dark:text-sky-400">
                Inspecting Node: {activeNode.operator}
              </div>
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                {activePlan.indexName}
              </span>
            </div>

            <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              {activeNode.explanationTitle}
            </h4>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
              {activeNode.explanation}
            </p>

            <code className="block overflow-x-auto border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 font-mono text-[10px] text-slate-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              {activePlan.indexDdl}
            </code>

            <div className="border-t border-[#e2e8f0] pt-2.5 text-[11px] leading-snug text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
              {activePlan.summaryTakeaway}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
