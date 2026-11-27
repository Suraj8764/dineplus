import type { Collection } from "./query";
import type { Entities } from "./schema";
import type { NewRow, Row } from "./fields";

export type DbProvider = "mongo" | "supabase";

export type Collections = {
  [K in keyof Entities]: Collection<Row<Entities[K]>, NewRow<Entities[K]>>;
};

export interface DataStore extends Collections {
  readonly provider: DbProvider;
  /** Atomic per-restaurant sequence, e.g. human-readable order numbers. */
  nextSequence(restaurantId: string, key: string): Promise<number>;
  /** Cheap connectivity check used by health endpoints. */
  ping(): Promise<void>;
}
