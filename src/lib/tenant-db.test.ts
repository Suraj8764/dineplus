import { test } from "node:test";
import assert from "node:assert/strict";
import type { DataStore } from "@/data/store";
import { ForbiddenError } from "./permissions";
import {
  createTenantDb,
  getTenantDb,
  getTenantDbForPlatform,
  resolveSessionTenantId,
  TenantContextError,
} from "./tenant-db";

const A = "0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f";
const B = "1a1a1a1a-1a1a-4a1a-8a1a-1a1a1a1a1a1a";

interface Call {
  entity: string;
  method: string;
  args: unknown[];
}

/** Records every call; any entity name resolves to a collection that returns benign values. */
function fakeStore() {
  const calls: Call[] = [];
  const store = new Proxy(
    {},
    {
      get(_t, entity: string) {
        return new Proxy(
          {},
          {
            get: (_c, method: string) => async (...args: unknown[]) => {
              calls.push({ entity, method, args });
              return method === "find" ? [] : method === "groupCount" ? new Map() : method === "count" || method === "sum" ? 0 : null;
            },
          }
        );
      },
    }
  ) as unknown as DataStore;
  return { store, calls };
}

const scopedTo = (filter: unknown, id: string) => (filter as { restaurantId?: string }).restaurantId === id;

test("every read is forced to the session restaurant", async () => {
  const { store, calls } = fakeStore();
  const db = createTenantDb(store, A);
  await db.orders.find({});
  await db.orders.findOne({ status: "pending" });
  await db.orders.count();
  await db.orders.exists({});
  await db.orders.groupCount("status");
  await db.orders.sum("totalAmount");
  await db.tables.findById("2b2b2b2b-2b2b-4b2b-8b2b-2b2b2b2b2b2b");
  assert.equal(calls.length, 7);
  for (const c of calls) {
    const filter = c.method === "groupCount" || c.method === "sum" ? c.args[1] : c.args[0];
    assert.ok(scopedTo(filter, A), `${c.entity}.${c.method}`);
  }
});

test("a filter naming another restaurant is rejected (IDOR)", () => {
  const { store } = fakeStore();
  const db = createTenantDb(store, A);
  assert.throws(() => db.orders.find({ restaurantId: B }), TenantContextError);
  assert.throws(() => db.orders.findOne({ restaurantId: { $in: [A, B] } } as never), TenantContextError);
  assert.throws(() => db.orders.findOne({ restaurantId: { $ne: A } } as never), TenantContextError);
});

test("same-restaurant filter is accepted and not duplicated", async () => {
  const { store, calls } = fakeStore();
  await createTenantDb(store, A).orders.find({ restaurantId: A });
  assert.ok(scopedTo(calls[0].args[0], A));
});

test("$or branches cannot widen scope", async () => {
  const { store, calls } = fakeStore();
  await createTenantDb(store, A).tables.find({ $or: [{ tableNumber: "1" }, { tableNumber: "2" }] });
  const filter = calls[0].args[0] as { restaurantId: string; $or: unknown[] };
  assert.equal(filter.restaurantId, A);
  assert.equal(filter.$or.length, 2);
});

test("create injects restaurantId and rejects a foreign one", async () => {
  const { store, calls } = fakeStore();
  const db = createTenantDb(store, A);
  await db.tables.create({ tableNumber: "1", label: "T", qrToken: "t" });
  assert.ok(scopedTo(calls[0].args[0], A));
  assert.throws(() => db.tables.create({ tableNumber: "1", label: "T", qrToken: "t", restaurantId: B }), TenantContextError);
  assert.throws(() => db.tables.createIfAbsent({ tableNumber: "1" }, { tableNumber: "1", label: "T", qrToken: "t", restaurantId: B }), TenantContextError);
});

test("updates cannot move a record to another restaurant", () => {
  const { store } = fakeStore();
  const db = createTenantDb(store, A);
  assert.throws(() => db.tables.updateOne({}, { $set: { restaurantId: B } }), TenantContextError);
  assert.throws(() => db.tables.updateMany({}, { $set: { restaurantId: B } }), TenantContextError);
  assert.throws(() => db.tables.updateOne({}, { $unset: { restaurantId: true } }), TenantContextError);
});

test("update and delete are scoped to the session restaurant", async () => {
  const { store, calls } = fakeStore();
  const db = createTenantDb(store, A);
  await db.tables.updateOne({ tableNumber: "1" }, { $set: { label: "x" } });
  await db.tables.updateMany({}, { $inc: { currentGuestCount: 1 } });
  await db.tables.deleteOne({ tableNumber: "1" });
  await db.tables.deleteMany({});
  assert.equal(calls.length, 4);
  for (const c of calls) assert.ok(scopedTo(c.args[0], A), c.method);
});

test("operators that can bypass scoping are rejected", () => {
  const { store } = fakeStore();
  const db = createTenantDb(store, A);
  assert.throws(() => db.orders.find({ $where: "true" } as never), TenantContextError);
  assert.throws(() => db.orders.find({ $expr: { $eq: [1, 1] } } as never), TenantContextError);
});

test("platform collections are not reachable through a tenant db", () => {
  const { store } = fakeStore();
  const db = createTenantDb(store, A) as unknown as Record<string, unknown>;
  assert.equal(db.restaurants, undefined);
  assert.equal(db.plans, undefined);
});

test("missing or malformed restaurantId is refused", async () => {
  assert.throws(() => resolveSessionTenantId({ role: "manager" }), TenantContextError);
  assert.throws(() => resolveSessionTenantId({ role: "manager", restaurantId: "not-an-id" }), TenantContextError);
  assert.throws(() => resolveSessionTenantId({ role: "manager", restaurantId: { $ne: "x" } as never }), TenantContextError);
  await assert.rejects(getTenantDb({ role: "manager" }), TenantContextError);
  assert.throws(() => createTenantDb(fakeStore().store, "nope"), TenantContextError);
});

test("super_admin must name a restaurant explicitly; others cannot use the platform entrypoint", async () => {
  await assert.rejects(getTenantDb({ role: "super_admin", restaurantId: A }), TenantContextError);
  await assert.rejects(getTenantDbForPlatform({ role: "restaurant_admin", restaurantId: A }, B), ForbiddenError);
});

test("two tenants never share scope", async () => {
  const a = fakeStore();
  const b = fakeStore();
  await createTenantDb(a.store, A).orders.find({});
  await createTenantDb(b.store, B).orders.find({});
  assert.ok(scopedTo(a.calls[0].args[0], A));
  assert.ok(scopedTo(b.calls[0].args[0], B));
});

test("tenant ids are compared case-insensitively and normalised", async () => {
  const { store, calls } = fakeStore();
  await createTenantDb(store, A.toUpperCase()).orders.find({ restaurantId: A });
  assert.ok(scopedTo(calls[0].args[0], A));
});
