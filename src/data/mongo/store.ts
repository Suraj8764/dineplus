import mongoose, { type Model } from "mongoose";
import "@/models";
import { connectDB } from "@/lib/db";
import { DuplicateKeyError, InvalidIdError } from "../errors";
import { entities, type EntityName } from "../schema";
import { stampsOf, type AnyEntityDef, type FieldMeta, type Transform } from "../fields";
import type { Collection } from "../query";
import type { DataStore } from "../store";

type Rec = Record<string, unknown>;
type Mapped = { _id: string } & Rec;
type Doc = Collection<Mapped, Rec>;

const HEX_ID = /^[0-9a-fA-F]{24}$/;
const ID_META: FieldMeta = { kind: "id", optional: false, hasDefault: false, isUnique: false, transforms: [] };
const DATE_META: FieldMeta = { kind: "date", optional: false, hasDefault: false, isUnique: false, transforms: [] };

/** Marks a filter value that can never match (for example a malformed ObjectId). */
const NEVER = Symbol("never");

function isObjectId(value: unknown): boolean {
  return typeof value === "object" && value !== null && (value as { _bsontype?: string })._bsontype === "ObjectId";
}

function isPlainObject(value: unknown): value is Rec {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function toObjectId(value: unknown): mongoose.Types.ObjectId | typeof NEVER {
  if (isObjectId(value)) return value as mongoose.Types.ObjectId;
  if (typeof value === "string" && HEX_ID.test(value)) return new mongoose.Types.ObjectId(value);
  return NEVER;
}

function requireObjectId(value: unknown, field: string): mongoose.Types.ObjectId {
  const id = toObjectId(value);
  if (id === NEVER) throw new InvalidIdError(`Invalid identifier for "${field}"`);
  return id;
}

function applyTransforms(value: string, transforms: readonly Transform[]): string {
  let out = value;
  for (const t of transforms) {
    out = t === "lower" ? out.toLowerCase() : t === "upper" ? out.toUpperCase() : out.trim();
  }
  return out;
}

function deepConvert(value: unknown): unknown {
  if (isObjectId(value)) return String(value);
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(deepConvert);
  if (isPlainObject(value)) {
    const out: Rec = {};
    for (const [k, v] of Object.entries(value)) out[k] = deepConvert(v);
    return out;
  }
  return value;
}

function convertOut(meta: FieldMeta, value: unknown): unknown {
  switch (meta.kind) {
    case "id":
      return String(value);
    case "ids":
      return Array.isArray(value) ? value.map(String) : value;
    case "json":
      return deepConvert(value);
    default:
      return value;
  }
}

function fieldMeta(entity: AnyEntityDef, key: string): FieldMeta {
  if (key === "_id") return ID_META;
  const meta = entity.fields[key] as FieldMeta | undefined;
  if (meta) return meta;
  if (stampsOf(entity).includes(key)) return DATE_META;
  throw new Error(`Unknown field "${key}" on ${entity.table}`);
}

/** Converts an application value to its stored representation (ids become ObjectIds, transforms are applied). */
function toDbValue(meta: FieldMeta, value: unknown, key: string): unknown {
  switch (meta.kind) {
    case "id":
      return requireObjectId(value, key);
    case "ids":
      return Array.isArray(value) ? value.map((v) => requireObjectId(v, key)) : value;
    case "str":
      return typeof value === "string" ? applyTransforms(value, meta.transforms) : value;
    default:
      return value;
  }
}

/** Like toDbValue for filters: malformed ids yield NEVER instead of throwing. */
function toFilterValue(meta: FieldMeta, value: unknown): unknown {
  switch (meta.kind) {
    case "id":
    case "ids":
      return toObjectId(value);
    case "str":
      return typeof value === "string" ? applyTransforms(value, meta.transforms) : value;
    default:
      return value;
  }
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function isOperatorObject(value: unknown): value is Rec {
  return isPlainObject(value) && Object.keys(value).some((k) => k.startsWith("$"));
}

function translateField(meta: FieldMeta, cond: unknown): unknown {
  if (cond === null) return null;
  if (!isOperatorObject(cond)) return toFilterValue(meta, cond);
  const out: Rec = {};
  for (const [op, raw] of Object.entries(cond)) {
    if (raw === undefined) continue;
    switch (op) {
      case "$in":
      case "$nin": {
        const list = (raw as readonly unknown[]).map((v) => toFilterValue(meta, v)).filter((v) => v !== NEVER);
        out[op] = list;
        break;
      }
      case "$ne": {
        if (raw === null) {
          out.$ne = null;
          break;
        }
        const v = toFilterValue(meta, raw);
        if (v !== NEVER) out.$ne = v;
        break;
      }
      case "$gt":
      case "$gte":
      case "$lt":
      case "$lte": {
        const v = toFilterValue(meta, raw);
        if (v === NEVER) return NEVER;
        out[op] = v;
        break;
      }
      case "$contains":
        out.$regex = escapeRegex(String(raw));
        out.$options = "i";
        break;
      default:
        throw new Error(`Unsupported filter operator "${op}"`);
    }
  }
  return out;
}

/** Returns a MongoDB filter, or NEVER when the filter cannot match any document. */
function translateFilter(entity: AnyEntityDef, filter: Rec | undefined): Rec | typeof NEVER {
  const out: Rec = {};
  if (!filter) return out;
  for (const [key, cond] of Object.entries(filter)) {
    if (cond === undefined) continue;
    if (key === "$or") {
      const branches = (cond as readonly Rec[])
        .map((b) => translateFilter(entity, b))
        .filter((b): b is Rec => b !== NEVER);
      if (branches.length === 0) return NEVER;
      out.$or = branches;
      continue;
    }
    const translated = translateField(fieldMeta(entity, key), cond);
    if (translated === NEVER) return NEVER;
    out[key] = translated;
  }
  return out;
}

function buildDoc(entity: AnyEntityDef, input: Rec): Rec {
  const doc: Rec = {};
  for (const [key, meta] of Object.entries(entity.fields) as [string, FieldMeta][]) {
    let value = input[key];
    if (value == null && meta.hasDefault) {
      const dv = meta.defaultValue;
      value = typeof dv === "function" ? (dv as () => unknown)() : typeof dv === "object" && dv !== null ? structuredClone(dv) : dv;
    }
    if (value == null) continue;
    doc[key] = toDbValue(meta, value, key);
  }
  const stamps = stampsOf(entity);
  if (stamps.includes("createdAt") && input.createdAt instanceof Date) doc.createdAt = input.createdAt;
  return doc;
}

function buildUpdate(entity: AnyEntityDef, update: Rec): Rec {
  const $set: Rec = {};
  const $unset: Rec = {};
  const $inc: Rec = {};
  for (const [key, value] of Object.entries((update.$set as Rec | undefined) ?? {})) {
    if (value === undefined) continue;
    if (value === null) $unset[key] = "";
    else $set[key] = toDbValue(fieldMeta(entity, key), value, key);
  }
  for (const [key, flag] of Object.entries((update.$unset as Rec | undefined) ?? {})) {
    fieldMeta(entity, key);
    if (flag) {
      $unset[key] = "";
      delete $set[key];
    }
  }
  for (const [key, amount] of Object.entries((update.$inc as Rec | undefined) ?? {})) {
    fieldMeta(entity, key);
    if (typeof amount === "number") $inc[key] = amount;
  }
  const out: Rec = {};
  if (Object.keys($set).length) out.$set = $set;
  if (Object.keys($unset).length) out.$unset = $unset;
  if (Object.keys($inc).length) out.$inc = $inc;
  return out;
}

function groupKey(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function isDuplicate(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: unknown }).code === 11000;
}

async function guarded<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (isDuplicate(err)) throw new DuplicateKeyError();
    throw err;
  }
}

function createCollection(entity: AnyEntityDef): Doc {
  const model = mongoose.models[entity.model] as Model<Rec> | undefined;
  if (!model) throw new Error(`Mongoose model "${entity.model}" is not registered`);
  const known = new Set<string>(["_id", ...Object.keys(entity.fields), ...stampsOf(entity)]);

  const map = (raw: Rec): Mapped => {
    const out: Rec = {};
    for (const [key, value] of Object.entries(raw)) {
      if (value == null || !known.has(key)) continue;
      out[key] = key === "_id" ? String(value) : convertOut(fieldMeta(entity, key), value);
    }
    return out as Mapped;
  };

  const projection = (options?: { select?: readonly string[]; omit?: readonly string[] }): Record<string, 0 | 1> | undefined => {
    if (options?.select?.length) return Object.fromEntries(options.select.map((k) => [k, 1 as const]));
    if (options?.omit?.length) return Object.fromEntries(options.omit.map((k) => [k, 0 as const]));
    return undefined;
  };

  const filterOf = (filter: Rec | undefined) => translateFilter(entity, filter);

  const find: Doc["find"] = async (filter, options) => {
    const mongoFilter = filterOf(filter as Rec | undefined);
    if (mongoFilter === NEVER) return [];
    let query = model.find(mongoFilter, projection(options));
    if (options?.sort) query = query.sort(options.sort as Record<string, 1 | -1>);
    if (options?.skip) query = query.skip(options.skip);
    if (options?.limit) query = query.limit(options.limit);
    const rows = await query.lean<Rec[]>();
    return rows.map(map);
  };

  const findOne: Doc["findOne"] = async (filter, options) => {
    const mongoFilter = filterOf(filter as Rec);
    if (mongoFilter === NEVER) return null;
    let query = model.findOne(mongoFilter, projection(options));
    if (options?.sort) query = query.sort(options.sort as Record<string, 1 | -1>);
    if (options?.skip) query = query.skip(options.skip);
    const row = await query.lean<Rec | null>();
    return row ? map(row) : null;
  };

  const count: Doc["count"] = async (filter) => {
    const mongoFilter = filterOf(filter as Rec | undefined);
    return mongoFilter === NEVER ? 0 : model.countDocuments(mongoFilter);
  };

  const aggregate = async (filter: Rec | undefined, group: Rec): Promise<Rec[]> => {
    const mongoFilter = filterOf(filter);
    if (mongoFilter === NEVER) return [];
    return (model.aggregate([{ $match: mongoFilter }, { $group: group as unknown as mongoose.PipelineStage.Group["$group"] }]) as unknown as Promise<Rec[]>);
  };

  return {
    find,
    findOne,
    findById: (id, options) => findOne({ _id: id }, options),
    count,
    exists: async (filter) => {
      const mongoFilter = filterOf(filter as Rec);
      if (mongoFilter === NEVER) return false;
      return (await model.exists(mongoFilter)) !== null;
    },
    groupCount: async (by, filter) => {
      const rows = await aggregate(filter as Rec | undefined, { _id: `$${by}`, n: { $sum: 1 } });
      const out = new Map<string, number>();
      for (const row of rows) {
        if (row._id == null) continue;
        out.set(groupKey(row._id), row.n as number);
      }
      return out;
    },
    sum: async (field, filter) => {
      const rows = await aggregate(filter as Rec | undefined, { _id: null, total: { $sum: `$${field}` } });
      return (rows[0]?.total as number | undefined) ?? 0;
    },
    create: (input) =>
      guarded(async () => {
        const created = await model.create(buildDoc(entity, input));
        return map(created.toObject({ versionKey: false, virtuals: false }) as Rec);
      }),
    createIfAbsent: (match, input) =>
      guarded(async () => {
        const mongoFilter = filterOf(match as Rec);
        const doc = buildDoc(entity, input);
        const stamps = stampsOf(entity);
        const now = new Date();
        if (stamps.includes("createdAt")) doc.createdAt ??= now;
        if (stamps.includes("updatedAt")) doc.updatedAt = doc.createdAt ?? now;
        if (mongoFilter === NEVER) {
          const created = await model.create(doc);
          return map(created.toObject({ versionKey: false, virtuals: false }) as Rec);
        }
        const res = await model.updateOne(
          mongoFilter,
          { $setOnInsert: doc },
          { upsert: true, timestamps: false, setDefaultsOnInsert: false }
        );
        if (res.upsertedId == null) return null;
        const row = await model.findById(res.upsertedId).lean<Rec | null>();
        return row ? map(row) : null;
      }).catch((err: unknown) => {
        if (err instanceof DuplicateKeyError) return null;
        throw err;
      }),
    updateOne: (filter, update) =>
      guarded(async () => {
        const mongoFilter = filterOf(filter as Rec);
        if (mongoFilter === NEVER) return null;
        const row = await model
          .findOneAndUpdate(mongoFilter, buildUpdate(entity, update as Rec), { returnDocument: "after" })
          .lean<Rec | null>();
        return row ? map(row) : null;
      }),
    updateMany: (filter, update) =>
      guarded(async () => {
        const mongoFilter = filterOf(filter as Rec);
        if (mongoFilter === NEVER) return 0;
        const res = await model.updateMany(mongoFilter, buildUpdate(entity, update as Rec));
        return res.matchedCount;
      }),
    deleteOne: async (filter) => {
      const mongoFilter = filterOf(filter as Rec);
      if (mongoFilter === NEVER) return false;
      const res = await model.deleteOne(mongoFilter);
      return res.deletedCount > 0;
    },
    deleteMany: async (filter) => {
      const mongoFilter = filterOf(filter as Rec);
      if (mongoFilter === NEVER) return 0;
      const res = await model.deleteMany(mongoFilter);
      return res.deletedCount;
    },
  };
}

export async function createMongoStore(): Promise<DataStore> {
  const conn = await connectDB();
  await Promise.all(
    Object.values(entities).map((entity) =>
      (conn.models[entity.model] as Model<Rec> | undefined)?.init().catch((err: unknown) => {
        console.error(`[mongo] index build failed for ${entity.model}:`, err);
      })
    )
  );

  const collections = Object.fromEntries(
    (Object.entries(entities) as [EntityName, AnyEntityDef][]).map(([name, entity]) => [name, createCollection(entity)])
  );
  const counters = mongoose.models.Counter as Model<Rec>;

  const nextSequence = async (restaurantId: string, key: string): Promise<number> => {
    const filter = { restaurantId: requireObjectId(restaurantId, "restaurantId"), key };
    for (let attempt = 0; ; attempt++) {
      try {
        const doc = await counters
          .findOneAndUpdate(filter, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" })
          .lean<{ seq: number } | null>();
        return doc!.seq;
      } catch (err) {
        if (!isDuplicate(err) || attempt >= 3) throw err;
      }
    }
  };

  return {
    ...collections,
    provider: "mongo",
    nextSequence,
    ping: async () => {
      const db = mongoose.connection.db;
      if (!db) throw new Error("MongoDB connection is not open");
      await db.admin().ping();
    },
  } as unknown as DataStore;
}
