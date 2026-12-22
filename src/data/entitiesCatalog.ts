import rawCatalog from './entitiesCatalog.json';

export type EntitySchema = 'public' | 'analytics';
export type LifecycleKind = 'AUD+SOFT' | 'AUD-A' | 'Lookup' | 'OLAP';
export type PiiTier = 'PUB' | 'INT' | 'PER' | 'SEN';
export type ColumnTag = 'PK' | 'FK' | 'UQ';

export interface EntityColumn {
  name: string;
  dataType: string;
  nullable: boolean;
  tags: ColumnTag[];
}

export interface EntityForeignKey {
  name: string;
  columns: string[];
  targetTable: string;
  targetSchema: string;
  onUpdate: string;
  onDelete: string;
}

export interface EntityIndex {
  name: string;
  method: string;
  isUnique: boolean;
  isPartial: boolean;
  definition: string;
}

export interface EntityConstraintCounts {
  fk: number;
  check: number;
  unique: number;
  exclusion: number;
  total: number;
}

export interface EntityRecord {
  tableName: string;
  schema: EntitySchema;
  moduleId: string;
  moduleName: string;
  rowCount: number;
  lifecycle: LifecycleKind;
  piiTier: PiiTier;
  primaryKey: string;
  columnCount: number;
  keyColumns: EntityColumn[];
  foreignKeys: EntityForeignKey[];
  indexes: EntityIndex[];
  constraintCounts: EntityConstraintCounts;
  keyConstraints: string[];
  rlsEnabled: boolean;
  rlsPolicyCount: number;
  isPartitioned: boolean;
  auditRules: string[];
}

export const ENTITIES_CATALOG: readonly EntityRecord[] =
  rawCatalog as unknown as EntityRecord[];

export const ENTITY_BY_NAME: ReadonlyMap<string, EntityRecord> = new Map(
  ENTITIES_CATALOG.map((entity) => [entity.tableName, entity]),
);
