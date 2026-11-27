/**
 * Provider-neutral entity description. One definition drives the TypeScript row types,
 * the Postgres (Drizzle) tables and the field mapping used by the Mongo adapter.
 */

export type FieldKind = "id" | "str" | "int" | "num" | "bool" | "date" | "json" | "strs" | "ids";

export type Transform = "lower" | "upper" | "trim";

export interface FieldMeta {
  readonly kind: FieldKind;
  readonly optional: boolean;
  readonly hasDefault: boolean;
  readonly defaultValue?: unknown;
  readonly isUnique: boolean;
  readonly refTable?: string;
  readonly transforms: readonly Transform[];
}

export class FieldBuilder<T, O extends boolean = false, D extends boolean = false> implements FieldMeta {
  /** Phantom member that carries the TypeScript type; never set at runtime. */
  declare readonly _type: T;
  constructor(
    readonly kind: FieldKind,
    readonly optional: O,
    readonly hasDefault: D,
    readonly defaultValue: unknown,
    readonly isUnique: boolean,
    readonly refTable: string | undefined,
    readonly transforms: readonly Transform[]
  ) {}

  opt(): FieldBuilder<T, true, D> {
    return new FieldBuilder(this.kind, true, this.hasDefault, this.defaultValue, this.isUnique, this.refTable, this.transforms);
  }
  def(value: T | (() => T)): FieldBuilder<T, O, true> {
    return new FieldBuilder(this.kind, this.optional, true, value, this.isUnique, this.refTable, this.transforms);
  }
  unique(): FieldBuilder<T, O, D> {
    return new FieldBuilder(this.kind, this.optional, this.hasDefault, this.defaultValue, true, this.refTable, this.transforms);
  }
  ref(table: string): FieldBuilder<T, O, D> {
    return new FieldBuilder(this.kind, this.optional, this.hasDefault, this.defaultValue, this.isUnique, table, this.transforms);
  }
  lower(): FieldBuilder<T, O, D> {
    return new FieldBuilder(this.kind, this.optional, this.hasDefault, this.defaultValue, this.isUnique, this.refTable, [...this.transforms, "lower"]);
  }
  upper(): FieldBuilder<T, O, D> {
    return new FieldBuilder(this.kind, this.optional, this.hasDefault, this.defaultValue, this.isUnique, this.refTable, [...this.transforms, "upper"]);
  }
  trim(): FieldBuilder<T, O, D> {
    return new FieldBuilder(this.kind, this.optional, this.hasDefault, this.defaultValue, this.isUnique, this.refTable, [...this.transforms, "trim"]);
  }
}

function make<T>(kind: FieldKind): FieldBuilder<T> {
  return new FieldBuilder<T>(kind, false, false, undefined, false, undefined, []);
}

export const f = {
  /** Opaque string identifier: uuid in Postgres, ObjectId hex in MongoDB. */
  id: () => make<string>("id"),
  str: <T extends string = string>() => make<T>("str"),
  int: () => make<number>("int"),
  num: () => make<number>("num"),
  bool: () => make<boolean>("bool"),
  date: () => make<Date>("date"),
  json: <T = unknown>() => make<T>("json"),
  strs: () => make<string[]>("strs"),
  ids: () => make<string[]>("ids"),
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyFieldBuilder = FieldBuilder<any, boolean, boolean>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FieldRecord = Record<string, FieldBuilder<any, boolean, boolean>>;

export type TimestampMode = "both" | "created" | "none";

/** Structural interface that all EntityDef instances satisfy; use instead of EntityDef<any,any> in function signatures. */
export interface AnyEntityDef {
  readonly table: string;
  readonly model: string;
  readonly timestamps: TimestampMode;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly fields: Record<string, FieldBuilder<any, boolean, boolean>>;
  readonly indexes: readonly IndexDef[];
}

export interface IndexDef<K extends string = string> {
  readonly fields: readonly K[];
  readonly unique?: boolean;
  /** Postgres partial-index predicate on equality of fields, e.g. { active: true }. */
  readonly where?: Readonly<Record<string, string | number | boolean>>;
}

export interface EntityDef<F extends FieldRecord = FieldRecord, TS extends TimestampMode = TimestampMode> {
  readonly table: string;
  readonly model: string;
  readonly timestamps: TS;
  readonly fields: F;
  readonly indexes: readonly IndexDef<Extract<keyof F, string> | "createdAt" | "updatedAt">[];
}

export function defineEntity<const F extends FieldRecord, const TS extends TimestampMode = "both">(def: {
  table: string;
  model: string;
  timestamps?: TS;
  fields: F;
  indexes?: readonly IndexDef<Extract<keyof F, string> | "createdAt" | "updatedAt">[];
}): EntityDef<F, TS> {
  return {
    table: def.table,
    model: def.model,
    timestamps: (def.timestamps ?? "both") as TS,
    fields: def.fields,
    indexes: def.indexes ?? [],
  };
}

type FieldType<B> = B extends FieldBuilder<infer T, boolean, boolean> ? T : never;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RequiredKeys<F extends FieldRecord> = { [K in keyof F]: F[K] extends FieldBuilder<any, false, boolean> ? K : never }[keyof F];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type OptionalKeys<F extends FieldRecord> = { [K in keyof F]: F[K] extends FieldBuilder<any, true, boolean> ? K : never }[keyof F];
type InsertOptionalKeys<F extends FieldRecord> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [K in keyof F]: F[K] extends FieldBuilder<any, true, boolean> ? K : F[K] extends FieldBuilder<any, false, true> ? K : never;
}[keyof F];
type InsertRequiredKeys<F extends FieldRecord> = Exclude<keyof F, InsertOptionalKeys<F>>;

type StampFields<TS extends TimestampMode> = TS extends "both"
  ? { createdAt: Date; updatedAt: Date }
  : TS extends "created"
    ? { createdAt: Date }
    : unknown;

/** What every read returns: `_id` plus the declared fields. Absent optional values are `undefined`, never `null`. */
export type Row<E extends AnyEntityDef> = E extends EntityDef<infer F, infer TS>
  ? { _id: string } & { [K in RequiredKeys<F>]: FieldType<F[K]> } & { [K in OptionalKeys<F>]?: FieldType<F[K]> } & StampFields<TS>
  : never;

/** What create accepts: defaults and optional fields may be omitted. */
export type NewRow<E extends AnyEntityDef> = E extends EntityDef<infer F, infer TS>
  ? { [K in InsertRequiredKeys<F>]: FieldType<F[K]> } & { [K in InsertOptionalKeys<F>]?: FieldType<F[K]> | null } & (TS extends "none"
        ? unknown
        : { createdAt?: Date })
  : never;

export function stampsOf(entity: AnyEntityDef): readonly string[] {
  return entity.timestamps === "both" ? ["createdAt", "updatedAt"] : entity.timestamps === "created" ? ["createdAt"] : [];
}
