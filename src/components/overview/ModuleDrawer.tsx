import { ArrowUpRight, CheckCircle2, FileCode2, ShieldCheck, Table2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ENTITIES_CATALOG } from '../../data/entitiesCatalog';
import { formatNumber, type ArchitectureModule } from '../../data/talentraMetrics';
import { SlideOverDrawer } from '../SlideOverDrawer';

interface ModuleDrawerProps {
  module: ArchitectureModule | null;
  onClose: () => void;
}

export function ModuleDrawer({ module, onClose }: ModuleDrawerProps) {
  const moduleTables = module
    ? ENTITIES_CATALOG.filter((entity) => entity.moduleId === module.id).sort(
        (a, b) => b.rowCount - a.rowCount || a.tableName.localeCompare(b.tableName),
      )
    : [];

  return (
    <SlideOverDrawer
      open={Boolean(module)}
      onClose={onClose}
      eyebrow={
        module
          ? `MODULE ${String(module.moduleNumber).padStart(2, '0')} / 11 · ${module.schema.toUpperCase()} SCHEMA`
          : undefined
      }
      title={module?.name ?? ''}
      subtitle={module?.summary}
      headerBadges={
        module ? (
          <>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="mr-1 inline h-3 w-3" />
              {module.liveStatus}
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              {module.phase}
            </span>
            <span className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-600 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300">
              {module.tableCount} TABLES · {module.relationshipCount} RELS
            </span>
          </>
        ) : null
      }
    >
      {module && (
        <div className="space-y-5">
          {/* Owner & Backlog */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="bento-card p-4">
              <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Module Owner
              </div>
              <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                {module.owner}
              </div>
            </div>
            <div className="bento-card p-4">
              <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                Backlog Scope
              </div>
              <div className="mt-1.5 font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                {module.backlogRange}
              </div>
            </div>
          </section>

          {/* Backlog ID Chips */}
          <section className="bento-card p-4">
            <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <span>Backlog IDs</span>
              <span className="tabular-nums">{module.backlogIds.length} ITEMS</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {module.backlogIds.map((id) => (
                <span
                  key={id}
                  className="border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-400"
                >
                  {id}
                </span>
              ))}
            </div>
          </section>

          {/* Key Constraints */}
          <section className="bento-card p-4">
            <div className="mb-2.5 flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Key Constraints &amp; Guarantees</span>
            </div>
            <ul className="space-y-2">
              {module.keyConstraints.map((rule) => (
                <li
                  key={rule}
                  className="border-l-2 border-emerald-500/60 bg-[#f8fafc] px-3 py-2 font-mono text-[11px] text-slate-700 dark:bg-[#09090b] dark:text-zinc-300"
                >
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          {/* SQL Scripts */}
          <section className="bento-card p-4">
            <div className="mb-2.5 flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase dark:text-zinc-500">
              <FileCode2 className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Source DDL &amp; Seed Scripts</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {module.sqlFiles.map((file) => (
                <code
                  key={file}
                  className="border border-[#e2e8f0] bg-[#f8fafc] px-2 py-1 font-mono text-[11px] text-slate-700 dark:border-[#27272a] dark:bg-[#09090b] dark:text-zinc-300"
                >
                  {file}
                </code>
              ))}
            </div>
          </section>

          {/* Exact Table List */}
          <section className="bento-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e2e8f0] px-4 py-3 dark:border-[#27272a]">
              <div className="flex items-center gap-2 font-mono text-[10px] font-medium tracking-widest text-slate-500 uppercase dark:text-zinc-500">
                <Table2 className="h-3.5 w-3.5" />
                <span>Exact Live Table List</span>
              </div>
              <span className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-zinc-400">
                {moduleTables.length} TABLES
              </span>
            </div>

            <div className="max-h-80 divide-y divide-[#e2e8f0] overflow-y-auto dark:divide-[#27272a]">
              {moduleTables.map((tbl) => (
                <Link
                  key={`${tbl.schema}.${tbl.tableName}`}
                  to={`/entities?table=${encodeURIComponent(tbl.tableName)}`}
                  onClick={onClose}
                  className="group flex items-center justify-between gap-3 px-4 py-2.5 text-xs transition-colors hover:bg-[#f1f5f9] dark:hover:bg-zinc-900"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-mono font-medium text-slate-900 group-hover:text-sky-700 dark:text-zinc-100 dark:group-hover:text-sky-400">
                        {tbl.schema}.{tbl.tableName}
                      </span>
                      <span className="shrink-0 border border-[#e2e8f0] px-1 py-0.5 font-mono text-[9px] text-slate-500 dark:border-[#27272a] dark:text-zinc-400">
                        {tbl.lifecycle}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-zinc-400">
                      {formatNumber(tbl.rowCount)} rows
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-600 dark:text-zinc-500 dark:group-hover:text-sky-400" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </SlideOverDrawer>
  );
}
