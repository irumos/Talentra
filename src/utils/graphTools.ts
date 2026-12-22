import { ENTITIES_CATALOG, ENTITY_BY_NAME } from '../data/entitiesCatalog';
import type { RelationEdgeDef, RelationNodeDef } from '../data/relationsData';

export interface BlastRadiusResult {
  firstDegreeCanvasIds: Set<string>;
  secondDegreeCanvasIds: Set<string>;
  directTables: string[];
  indirectTables: string[];
  totalProtected: number;
  scope: 'catalog' | 'canvas';
}

export interface JoinHop {
  fromSchema: string;
  fromTable: string;
  toSchema: string;
  toTable: string;
  fkName: string;
  fromColumns: string[];
  toColumns: string[];
  suggestedJoinType: 'INNER JOIN' | 'LEFT JOIN';
  isComposite: boolean;
}

export interface JoinPathResult {
  tables: string[];
  hops: JoinHop[];
}

export type JoinSqlMode = 'auto' | 'INNER JOIN' | 'LEFT JOIN';

// Precomputed incoming FK adjacency from real 273-table catalog
const INCOMING_BY_TARGET = new Map<string, { childTable: string; fkName: string }[]>();
for (const entity of ENTITIES_CATALOG) {
  for (const fk of entity.foreignKeys) {
    if (!fk.targetTable || fk.targetTable === entity.tableName) continue;
    const list = INCOMING_BY_TARGET.get(fk.targetTable) ?? [];
    list.push({ childTable: entity.tableName, fkName: fk.name });
    INCOMING_BY_TARGET.set(fk.targetTable, list);
  }
}

export function computeBlastRadius(
  selectedNodeId: string,
  selectedTableName: string | undefined,
  canvasEdges: readonly { source: string; target: string; edgeKind?: string }[],
): BlastRadiusResult {
  // 1. Canvas-level 1° and 2° dependents (source references target via FK / partition)
  const firstDegreeCanvasIds = new Set<string>();
  const secondDegreeCanvasIds = new Set<string>();

  for (const edge of canvasEdges) {
    if (edge.target === selectedNodeId && edge.source !== selectedNodeId) {
      firstDegreeCanvasIds.add(edge.source);
    }
  }
  for (const edge of canvasEdges) {
    if (
      firstDegreeCanvasIds.has(edge.target) &&
      edge.source !== selectedNodeId &&
      !firstDegreeCanvasIds.has(edge.source)
    ) {
      secondDegreeCanvasIds.add(edge.source);
    }
  }

  // 2. Full 273-table PostgreSQL catalog blast radius if node is a physical table
  if (selectedTableName && ENTITY_BY_NAME.has(selectedTableName)) {
    const directSet = new Set<string>();
    const indirectSet = new Set<string>();

    for (const ref of INCOMING_BY_TARGET.get(selectedTableName) ?? []) {
      directSet.add(ref.childTable);
    }
    for (const d1 of directSet) {
      for (const ref of INCOMING_BY_TARGET.get(d1) ?? []) {
        if (ref.childTable !== selectedTableName && !directSet.has(ref.childTable)) {
          indirectSet.add(ref.childTable);
        }
      }
    }

    const directTables = Array.from(directSet).sort();
    const indirectTables = Array.from(indirectSet).sort();
    return {
      firstDegreeCanvasIds,
      secondDegreeCanvasIds,
      directTables,
      indirectTables,
      totalProtected: directTables.length + indirectTables.length,
      scope: 'catalog',
    };
  }

  // Fallback for module-level overview nodes
  const directTables = Array.from(firstDegreeCanvasIds);
  const indirectTables = Array.from(secondDegreeCanvasIds);
  return {
    firstDegreeCanvasIds,
    secondDegreeCanvasIds,
    directTables,
    indirectTables,
    totalProtected: directTables.length + indirectTables.length,
    scope: 'canvas',
  };
}

interface BfsEdge {
  neighbor: string;
  neighborSchema: string;
  fromSchema: string;
  fkName: string;
  fromColumns: string[];
  toColumns: string[];
  suggestedJoinType: 'INNER JOIN' | 'LEFT JOIN';
  isComposite: boolean;
}

function buildUndirectedAdjacency(includeAuditActorFks: boolean): Map<string, BfsEdge[]> {
  const adj = new Map<string, BfsEdge[]>();

  const pushEdge = (from: string, edge: BfsEdge) => {
    const list = adj.get(from) ?? [];
    list.push(edge);
    adj.set(from, list);
  };

  for (const entity of ENTITIES_CATALOG) {
    const colNullableMap = new Map(entity.keyColumns.map((c) => [c.name, c.nullable]));

    for (const fk of entity.foreignKeys) {
      if (!fk.targetTable || fk.targetTable === entity.tableName) continue;
      if (!ENTITY_BY_NAME.has(fk.targetTable)) continue;

      const isAuditActor =
        fk.targetTable === 'user_account' &&
        fk.columns.length === 1 &&
        (fk.columns[0] === 'created_by' || fk.columns[0] === 'updated_by');
      if (!includeAuditActorFks && isAuditActor) continue;

      const targetEntity = ENTITY_BY_NAME.get(fk.targetTable)!;
      const targetPkName = targetEntity.keyColumns.find((c) => c.tags.includes('PK'))?.name ?? 'id';
      const rightCols =
        fk.columns.length === 1
          ? [targetPkName]
          : fk.columns.map((c) =>
              c === `${fk.targetTable}_id` ? targetPkName : c,
            );

      const isNullable = fk.columns.some((c) => colNullableMap.get(c) === true);
      const joinType: 'INNER JOIN' | 'LEFT JOIN' = isNullable ? 'LEFT JOIN' : 'INNER JOIN';
      const isComposite = fk.columns.length > 1;

      // Forward direction: child -> parent
      pushEdge(entity.tableName, {
        neighbor: fk.targetTable,
        neighborSchema: targetEntity.schema,
        fromSchema: entity.schema,
        fkName: fk.name,
        fromColumns: fk.columns,
        toColumns: rightCols,
        suggestedJoinType: joinType,
        isComposite,
      });

      // Reverse direction: parent -> child
      pushEdge(fk.targetTable, {
        neighbor: entity.tableName,
        neighborSchema: entity.schema,
        fromSchema: targetEntity.schema,
        fkName: fk.name,
        fromColumns: rightCols,
        toColumns: fk.columns,
        suggestedJoinType: 'LEFT JOIN',
        isComposite,
      });
    }
  }

  return adj;
}

const ADJ_BUSINESS = buildUndirectedAdjacency(false);
const ADJ_ALL = buildUndirectedAdjacency(true);

function runBfs(
  adj: Map<string, BfsEdge[]>,
  fromTable: string,
  toTable: string,
): JoinPathResult | null {
  if (!fromTable || !toTable || fromTable === toTable) return null;

  const visited = new Set<string>([fromTable]);
  const parent = new Map<string, { prev: string; edge: BfsEdge }>();
  const queue: string[] = [fromTable];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === toTable) {
      const hops: JoinHop[] = [];
      const tables: string[] = [toTable];
      let cursor = toTable;
      while (cursor !== fromTable) {
        const step = parent.get(cursor);
        if (!step) break;
        hops.unshift({
          fromSchema: step.edge.fromSchema,
          fromTable: step.prev,
          toSchema: step.edge.neighborSchema,
          toTable: cursor,
          fkName: step.edge.fkName,
          fromColumns: step.edge.fromColumns,
          toColumns: step.edge.toColumns,
          suggestedJoinType: step.edge.suggestedJoinType,
          isComposite: step.edge.isComposite,
        });
        tables.unshift(step.prev);
        cursor = step.prev;
      }
      return { tables, hops };
    }

    for (const edge of adj.get(current) ?? []) {
      if (!visited.has(edge.neighbor)) {
        visited.add(edge.neighbor);
        parent.set(edge.neighbor, { prev: current, edge });
        queue.push(edge.neighbor);
      }
    }
  }

  return null;
}

export function findShortestJoinPath(
  fromTable: string,
  toTable: string,
): JoinPathResult | null {
  return runBfs(ADJ_BUSINESS, fromTable, toTable) ?? runBfs(ADJ_ALL, fromTable, toTable);
}

export function generateJoinSql(
  path: JoinPathResult,
  mode: JoinSqlMode = 'auto',
): string {
  if (path.hops.length === 0) return '';
  const firstHop = path.hops[0];
  const lines: string[] = [
    `-- Shortest FK Join Path (${path.hops.length} ${path.hops.length === 1 ? 'hop' : 'hops'})`,
    `-- ${path.tables.join(' → ')}`,
    `SELECT`,
    `  t0.*,`,
    ...path.hops.map(
      (hop, idx) =>
        `  t${idx + 1}.*${idx === path.hops.length - 1 ? '' : ','} -- ${hop.toTable}`,
    ),
    `FROM ${firstHop.fromSchema}.${firstHop.fromTable} AS t0`,
  ];

  path.hops.forEach((hop, idx) => {
    const joinKeyword = mode === 'auto' ? hop.suggestedJoinType : mode;
    const onClauses = hop.fromColumns.map(
      (col, cIdx) => `t${idx}.${col} = t${idx + 1}.${hop.toColumns[cIdx] ?? 'id'}`,
    );
    lines.push(
      `${joinKeyword} ${hop.toSchema}.${hop.toTable} AS t${idx + 1}`,
    );
    lines.push(`  ON ${onClauses.join('\n  AND ')}  -- ${hop.fkName}`);
  });

  lines.push('LIMIT 50;');
  return lines.join('\n');
}

function sanitizeMermaidId(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_]/g, '_');
}

export function generateMermaidErd(
  nodes: readonly RelationNodeDef[],
  edges: readonly RelationEdgeDef[],
): string {
  const lines: string[] = ['erDiagram'];
  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const idToMermaid = new Map<string, string>();

  for (const node of nodes) {
    const mid = sanitizeMermaidId(node.label);
    idToMermaid.set(node.id, mid);
    const catalog = node.tableName ? ENTITY_BY_NAME.get(node.tableName) : undefined;

    if (catalog) {
      lines.push(`  ${mid} {`);
      for (const col of catalog.keyColumns.slice(0, 5)) {
        const cleanType = col.dataType.replace(/[^A-Za-z0-9_]/g, '_');
        const keyTag = col.tags.includes('PK')
          ? ' PK'
          : col.tags.includes('FK')
            ? ' FK'
            : col.tags.includes('UQ')
              ? ' UK'
              : '';
        lines.push(`    ${cleanType} ${col.name}${keyTag}`);
      }
      lines.push('  }');
    } else {
      lines.push(`  ${mid} {`);
      lines.push(`    string module "${node.badge}"`);
      lines.push(`    string scope "${node.meta}"`);
      lines.push('  }');
    }
  }

  lines.push('');

  const seenPairs = new Set<string>();
  for (const edge of edges) {
    if (!nodeIdSet.has(edge.source) || !nodeIdSet.has(edge.target)) continue;
    const src = idToMermaid.get(edge.source);
    const tgt = idToMermaid.get(edge.target);
    if (!src || !tgt || src === tgt) continue;
    const pairKey = `${src}|${tgt}|${edge.constraintName}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);

    const rel =
      edge.cardinality === '1:0..1'
        ? '||--o|'
        : edge.edgeKind === 'etl_lineage'
          ? '}o..o{'
          : edge.edgeKind === 'partition'
            ? '||--o{'
            : '}o--||';
    const label = sanitizeMermaidId(edge.constraintName).slice(0, 32);
    lines.push(`  ${src} ${rel} ${tgt} : "${label}"`);
  }

  return lines.join('\n');
}
