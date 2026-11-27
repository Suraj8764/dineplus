/** Portable query language understood by both the Mongo and Postgres adapters. */

type Scalar = string | number | boolean | Date;

export interface Comparison<V> {
  $in?: readonly V[];
  $nin?: readonly V[];
  $ne?: V | null;
  $gt?: V;
  $gte?: V;
  $lt?: V;
  $lte?: V;
  /** Case-insensitive substring match; string fields only. */
  $contains?: V extends string ? string : never;
}

/** `null` matches rows where the field is absent or null. */
export type FieldFilter<V> = V | null | Comparison<NonNullable<V> extends Scalar ? NonNullable<V> : never>;

export type Filter<T> = {
  [K in keyof T]?: FieldFilter<T[K]>;
} & { $or?: readonly Filter<T>[] };

export type SortSpec<T> = { [K in keyof T]?: 1 | -1 };

export interface FindOptions<T> {
  sort?: SortSpec<T>;
  limit?: number;
  skip?: number;
  /** Return only these fields (plus `_id`). */
  select?: readonly (keyof T & string)[];
  /** Return everything except these fields. */
  omit?: readonly (keyof T & string)[];
}

export type NumericKeys<T> = { [K in keyof T]: NonNullable<T[K]> extends number ? K : never }[keyof T];

export interface Update<T> {
  $set?: { [K in keyof T]?: T[K] | null };
  $inc?: { [K in NumericKeys<T>]?: number };
  /** Clears the field (stores null / removes it). */
  $unset?: { [K in keyof T]?: true };
}

export interface Collection<T extends { _id: string }, N> {
  find(filter?: Filter<T>, options?: FindOptions<T>): Promise<T[]>;
  findOne(filter: Filter<T>, options?: FindOptions<T>): Promise<T | null>;
  findById(id: string, options?: FindOptions<T>): Promise<T | null>;
  count(filter?: Filter<T>): Promise<number>;
  exists(filter: Filter<T>): Promise<boolean>;
  /** Row count per distinct value of `by` (null/absent values are skipped). */
  groupCount(by: keyof T & string, filter?: Filter<T>): Promise<Map<string, number>>;
  /** Sum of a numeric field over matching rows; 0 when nothing matches. */
  sum(field: NumericKeys<T> & string, filter?: Filter<T>): Promise<number>;
  create(doc: N): Promise<T>;
  /** Inserts only when nothing matches `match`; returns null if it already existed. */
  createIfAbsent(match: Filter<T>, doc: N): Promise<T | null>;
  /** Atomically updates the first match and returns the updated row, or null if nothing matched. */
  updateOne(filter: Filter<T>, update: Update<T>): Promise<T | null>;
  updateMany(filter: Filter<T>, update: Update<T>): Promise<number>;
  deleteOne(filter: Filter<T>): Promise<boolean>;
  deleteMany(filter: Filter<T>): Promise<number>;
}
