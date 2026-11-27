import { getEnv } from "@/lib/env";
import type { DataStore } from "./store";

export * from "./schema";
export * from "./query";
export * from "./errors";
export type { DataStore, DbProvider, Collections } from "./store";

declare global {
  var __dineplusStore: Promise<DataStore> | undefined;
}

async function createStore(): Promise<DataStore> {
  const { DB_PROVIDER } = getEnv();
  if (DB_PROVIDER === "supabase") {
    const { createPostgresStore } = await import("./postgres/store");
    return createPostgresStore();
  }
  const { createMongoStore } = await import("./mongo/store");
  return createMongoStore();
}

/** The only entry point feature code uses to reach the database; the backend is chosen by DB_PROVIDER. */
export function getStore(): Promise<DataStore> {
  if (!globalThis.__dineplusStore) {
    globalThis.__dineplusStore = createStore().catch((err) => {
      globalThis.__dineplusStore = undefined;
      throw err;
    });
  }
  return globalThis.__dineplusStore;
}
