import type { DataStore } from "../store";

export async function createPostgresStore(): Promise<DataStore> {
  throw new Error("PostgreSQL provider is not implemented in this version; use DB_PROVIDER=mongo");
}
