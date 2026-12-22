import { ALL_281_SEARCH_TABLES } from '../data/relationsData';
import { QA_TEST_MATRIX, SQL_INSPECTOR_TABS } from '../data/scorecardQaData';
import { ARCHITECTURE_MODULES, NAV_ROUTES, formatNumber } from '../data/talentraMetrics';

export type SpotlightGroupId = 'actions' | 'pages' | 'modules' | 'tables' | 'qa' | 'sql';
export type SpotlightActionId =
  | 'toggle-theme'
  | 'enable-beautify'
  | 'toggle-presentation'
  | 'download-json';

export interface SpotlightItem {
  id: string;
  group: SpotlightGroupId;
  title: string;
  subtitle: string;
  metric?: string;
  route?: string;
  secondaryRoute?: string;
  actionId?: SpotlightActionId;
  searchText: string;
}

export interface SpotlightGroupMeta {
  id: SpotlightGroupId;
  header: string;
  limit: number;
  defaultLimit: number;
}

export const SPOTLIGHT_GROUPS: readonly SpotlightGroupMeta[] = [
  { id: 'actions', header: 'QUICK ACTIONS', limit: 4, defaultLimit: 4 },
  { id: 'pages', header: 'SUB-PAGES (8)', limit: 8, defaultLimit: 5 },
  { id: 'modules', header: 'MODULES (10)', limit: 6, defaultLimit: 3 },
  { id: 'tables', header: 'TABLES (281)', limit: 10, defaultLimit: 6 },
  { id: 'qa', header: 'QA TESTS (130)', limit: 6, defaultLimit: 3 },
  { id: 'sql', header: 'SQL SNIPPETS', limit: 5, defaultLimit: 3 },
];

export interface SpotlightGroupedResult {
  group: SpotlightGroupMeta;
  items: SpotlightItem[];
  totalMatched: number;
}

const ACTION_ITEMS: readonly SpotlightItem[] = [
  {
    id: 'act-toggle-theme',
    group: 'actions',
    title: 'Toggle Dark/Light Theme',
    subtitle: 'Switch between Pure Obsidian Dark Mode and Crisp Light Mode',
    metric: 'THEME',
    actionId: 'toggle-theme',
    searchText: 'toggle dark light theme mode obsidian paper switch appearance',
  },
  {
    id: 'act-enable-beautify',
    group: 'actions',
    title: 'Enable Beautify Layout',
    subtitle: 'Jump to /relations with Dagre layered orthogonal routing enabled',
    metric: 'ER GRAPH',
    actionId: 'enable-beautify',
    searchText: 'enable beautify layout auto dagre align graph relations orthogonal',
  },
  {
    id: 'act-presentation-mode',
    group: 'actions',
    title: 'Start Presentation Mode',
    subtitle: 'Hide navigation chrome for clean full-screen mentor walkthroughs',
    metric: 'PRESENT',
    actionId: 'toggle-presentation',
    searchText: 'start exit presentation mode fullscreen demo pitch walkthrough hide sidebar',
  },
  {
    id: 'act-download-json',
    group: 'actions',
    title: 'Download JSON Snapshot',
    subtitle: 'Export talentra-pg18-metrics-snapshot.json with all verified metrics',
    metric: 'EXPORT',
    actionId: 'download-json',
    searchText: 'download json metrics snapshot export backup report',
  },
];

const PAGE_ITEMS: readonly SpotlightItem[] = NAV_ROUTES.map((route) => ({
  id: `page-${route.code}`,
  group: 'pages',
  title: `${route.code} · ${route.label}`,
  subtitle: route.description,
  metric: route.accentTag,
  route: route.path,
  searchText: `${route.code} ${route.label} ${route.path} ${route.description} ${route.accentTag}`.toLowerCase(),
}));

// Exclude standalone Master Data lookup bucket from the 10-module spotlight header (still reachable via /relations)
const MODULE_ITEMS: readonly SpotlightItem[] = ARCHITECTURE_MODULES.filter(
  (mod) => mod.id !== 'master-data',
).map((mod) => ({
  id: `mod-${mod.id}`,
  group: 'modules',
  title: mod.id === 'profile' ? 'Foundation / Profile' : mod.name,
  subtitle: `${mod.phase} — ${mod.summary}`,
  metric: `${mod.tableCount} tbl`,
  route: `/overview?module=${encodeURIComponent(mod.id)}`,
  secondaryRoute: `/relations?module=${encodeURIComponent(mod.id)}`,
  searchText: `${mod.name} ${mod.id} ${mod.phase} ${mod.backlogRange} ${mod.owner} ${mod.summary}`.toLowerCase(),
}));

const TABLE_ITEMS: readonly SpotlightItem[] = ALL_281_SEARCH_TABLES.map((tbl) => ({
  id: `tbl-${tbl.schema}.${tbl.tableName}`,
  group: 'tables',
  title: `${tbl.schema}.${tbl.tableName}`,
  subtitle: tbl.moduleName,
  metric:
    tbl.rowCount !== null
      ? `${formatNumber(tbl.rowCount)} rows`
      : tbl.isPartition
        ? 'RANGE PART'
        : 'LIVE',
  route: tbl.isPartition
    ? `/relations?focus=${encodeURIComponent(tbl.tableName)}`
    : `/entities?table=${encodeURIComponent(tbl.tableName)}`,
  secondaryRoute: `/relations?focus=${encodeURIComponent(tbl.tableName)}`,
  searchText: `${tbl.schema}.${tbl.tableName} ${tbl.tableName} ${tbl.moduleName} ${tbl.isLookup ? 'lookup master' : ''} ${tbl.isPartition ? 'partition range' : ''}`.toLowerCase(),
}));

const QA_ITEMS: readonly SpotlightItem[] = QA_TEST_MATRIX.map((row) => ({
  id: `qa-${row.id}`,
  group: 'qa',
  title: `${row.suiteId} · ${row.suiteName}`,
  subtitle: `${row.category} — ${row.assertions}`,
  metric: `${row.testCount}/${row.testCount} PASS`,
  route: `/verification?q=${encodeURIComponent(row.suiteId === 'STAGE-3' ? row.category : row.suiteId)}`,
  searchText: `${row.suiteId} ${row.suiteName} ${row.category} ${row.targets} ${row.assertions} ${row.sqlFile}`.toLowerCase(),
}));

const SQL_ITEMS: readonly SpotlightItem[] = SQL_INSPECTOR_TABS.map((tab) => ({
  id: `sql-${tab.id}`,
  group: 'sql',
  title: tab.label,
  subtitle: `${tab.sourceFile} — ${tab.summary}`,
  metric: 'SQL',
  route: `/benchmarks?sql=${encodeURIComponent(tab.id)}`,
  searchText: `${tab.label} ${tab.id} ${tab.sourceFile} ${tab.summary}`.toLowerCase(),
}));

export const ALL_SPOTLIGHT_ITEMS: readonly SpotlightItem[] = [
  ...ACTION_ITEMS,
  ...PAGE_ITEMS,
  ...MODULE_ITEMS,
  ...TABLE_ITEMS,
  ...QA_ITEMS,
  ...SQL_ITEMS,
];

/**
 * Dependency-free fuzzy score:
 * exact title > prefix > substring > word-boundary > ordered subsequence match.
 */
function fuzzyScore(rawQuery: string, titleLower: string, searchText: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;

  if (titleLower === q) return 1000;
  if (titleLower.startsWith(q)) return 820 - titleLower.length * 0.1;
  if (titleLower.includes(q)) return 640 - titleLower.indexOf(q);
  if (searchText.includes(q)) return 420 - searchText.indexOf(q) * 0.2;

  // Ordered subsequence match across title first, then full searchText
  const subseqScore = (haystack: string, base: number): number => {
    let qi = 0;
    let consecutive = 0;
    let bonus = 0;
    for (let hi = 0; hi < haystack.length && qi < q.length; hi += 1) {
      if (haystack[hi] === q[qi]) {
        qi += 1;
        consecutive += 1;
        bonus += consecutive * 4;
        if (hi === 0 || haystack[hi - 1] === '_' || haystack[hi - 1] === ' ' || haystack[hi - 1] === '.') {
          bonus += 10;
        }
      } else {
        consecutive = 0;
      }
    }
    return qi === q.length ? base + bonus - haystack.length * 0.05 : 0;
  };

  return subseqScore(titleLower, 220) || subseqScore(searchText, 90);
}

export function searchSpotlight(
  query: string,
  presentationMode: boolean,
): { groups: SpotlightGroupedResult[]; flatItems: SpotlightItem[]; totalMatched: number } {
  const trimmed = query.trim();
  const isDefault = trimmed.length === 0;

  const groups: SpotlightGroupedResult[] = [];
  const flatItems: SpotlightItem[] = [];
  let totalMatched = 0;

  for (const meta of SPOTLIGHT_GROUPS) {
    const sourceItems = ALL_SPOTLIGHT_ITEMS.filter((item) => item.group === meta.id).map((item) =>
      item.actionId === 'toggle-presentation'
        ? {
            ...item,
            title: presentationMode ? 'Exit Presentation Mode' : 'Start Presentation Mode',
          }
        : item,
    );

    let matched: SpotlightItem[];
    if (isDefault) {
      matched =
        meta.id === 'tables'
          ? sourceItems.filter((item) =>
              [
                'application_status_history',
                'job_application',
                'candidate_profile',
                'user_account',
                'job_requirement',
                'sourcing_request',
              ].some((name) => item.title.endsWith(`.${name}`)),
            )
          : sourceItems;
      totalMatched += sourceItems.length;
    } else {
      const scored = sourceItems
        .map((item) => ({
          item,
          score: fuzzyScore(trimmed, item.title.toLowerCase(), item.searchText),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score);
      matched = scored.map((entry) => entry.item);
      totalMatched += matched.length;
    }

    const cap = isDefault ? meta.defaultLimit : meta.limit;
    const sliced = matched.slice(0, cap);

    if (sliced.length > 0) {
      groups.push({
        group: meta,
        items: sliced,
        totalMatched: isDefault ? sourceItems.length : matched.length,
      });
      flatItems.push(...sliced);
    }
  }

  return { groups, flatItems, totalMatched };
}
