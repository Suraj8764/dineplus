import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { DuplicateKeyError } from "./errors";
import type { DataStore } from "./store";

/**
 * Behavioural contract every storage provider must satisfy. Run it from a provider test file
 * against a real database; the app relies on these semantics being identical on Mongo and Postgres.
 */
export function runContractSuite(label: string, getStore: () => Promise<DataStore>): void {
  describe(`data contract: ${label}`, () => {
    let store: DataStore;
    const run = randomUUID().slice(0, 8);
    const restaurantIds: string[] = [];

    async function makeRestaurant(suffix: string) {
      const r = await store.restaurants.create({
        name: `Contract ${suffix}`,
        slug: `Contract-${run}-${suffix}`,
        tenantId: `ct-${run}-${suffix}`,
      });
      restaurantIds.push(r._id);
      return r;
    }

    before(async () => {
      store = await getStore();
      await store.ping();
    });

    after(async () => {
      for (const id of restaurantIds) {
        await store.orders.deleteMany({ restaurantId: id });
        await store.tables.deleteMany({ restaurantId: id });
        await store.counters.deleteMany({ restaurantId: id });
        await store.restaurantSettings.deleteMany({ restaurantId: id });
        await store.subscriptions.deleteMany({ restaurantId: id });
        await store.inviteTokens.deleteMany({ restaurantId: id });
        await store.users.deleteMany({ restaurantId: id });
        await store.restaurants.deleteOne({ _id: id });
      }
      await store.plans.deleteMany({ key: { $contains: run } });
    });

    test("create applies defaults and field transforms, returns string ids", async () => {
      const r = await makeRestaurant("a");
      assert.equal(typeof r._id, "string");
      assert.equal(r.slug, `contract-${run}-a`);
      assert.equal(r.tenantId, `CT-${run}-A`.toUpperCase());
      assert.equal(r.currency, "INR");
      assert.equal(r.status, "active");
      assert.equal(r.isPublished, false);
      assert.ok(r.createdAt instanceof Date && r.updatedAt instanceof Date);
      assert.equal(r.logoUrl, undefined);
      assert.ok(!("logoUrl" in r) || r.logoUrl === undefined);
    });

    test("unique violations surface as DuplicateKeyError", async () => {
      const r = await makeRestaurant("dup");
      await assert.rejects(
        store.restaurants.create({ name: "x", slug: r.slug, tenantId: `other-${run}` }),
        DuplicateKeyError
      );
    });

    test("transforms apply to equality filters", async () => {
      const r = await makeRestaurant("tf");
      const found = await store.restaurants.findOne({ slug: r.slug.toUpperCase() });
      assert.equal(found?._id, r._id);
    });

    test("invalid ids match nothing instead of throwing", async () => {
      assert.equal(await store.restaurants.findById("not-an-id"), null);
      assert.equal(await store.restaurants.count({ _id: "zzz" }), 0);
      assert.deepEqual(await store.restaurants.find({ _id: { $in: ["zzz"] } }), []);
    });

    test("comparison operators, $or, $contains, sort, skip, limit, select, omit", async () => {
      const r = await makeRestaurant("q");
      const nums = [3, 1, 2, 5, 4];
      for (const n of nums) {
        await store.tables.create({ restaurantId: r._id, tableNumber: String(n), label: `Table ${n}`, qrToken: `tok-${run}-${n}`, capacity: n });
      }
      const base = { restaurantId: r._id };
      assert.deepEqual((await store.tables.find(base, { sort: { capacity: 1 } })).map((t) => t.capacity), [1, 2, 3, 4, 5]);
      assert.deepEqual((await store.tables.find(base, { sort: { capacity: -1 }, limit: 2 })).map((t) => t.capacity), [5, 4]);
      assert.deepEqual((await store.tables.find(base, { sort: { capacity: 1 }, skip: 3 })).map((t) => t.capacity), [4, 5]);
      assert.equal(await store.tables.count({ ...base, capacity: { $gt: 2 } }), 3);
      assert.equal(await store.tables.count({ ...base, capacity: { $gte: 2, $lt: 5 } }), 3);
      assert.equal(await store.tables.count({ ...base, capacity: { $in: [1, 5] } }), 2);
      assert.equal(await store.tables.count({ ...base, capacity: { $nin: [1, 5] } }), 3);
      assert.equal(await store.tables.count({ ...base, capacity: { $ne: 3 } }), 4);
      assert.equal(await store.tables.count({ ...base, $or: [{ capacity: 1 }, { tableNumber: "5" }] }), 2);
      assert.equal(await store.tables.count({ ...base, label: { $contains: "TABLE 3" } }), 1);
      assert.equal(await store.tables.count({ ...base, label: { $contains: "100%_" } }), 0);

      const selected = await store.tables.findOne({ ...base, capacity: 1 }, { select: ["label"] });
      assert.equal(selected?.label, "Table 1");
      assert.equal(selected?._id.length > 0, true);
      assert.equal((selected as Record<string, unknown>).qrToken, undefined);
      const omitted = await store.tables.findOne({ ...base, capacity: 1 }, { omit: ["qrToken"] });
      assert.equal((omitted as Record<string, unknown>).qrToken, undefined);
      assert.equal(omitted?.label, "Table 1");
    });

    test("null filter matches absent values; $unset clears them", async () => {
      const r = await makeRestaurant("n");
      const u = await store.users.create({
        restaurantId: r._id,
        name: "N",
        email: `n-${run}@example.com`,
        passwordHash: "h",
        phone: "123",
      });
      assert.equal(await store.users.count({ restaurantId: r._id, station: null }), 1);
      assert.equal(await store.users.count({ restaurantId: r._id, phone: null }), 0);
      const cleared = await store.users.updateOne({ _id: u._id }, { $unset: { phone: true } });
      assert.equal(cleared?.phone, undefined);
      assert.equal(await store.users.count({ restaurantId: r._id, phone: null }), 1);
    });

    test("updateOne is atomic, returns the new row and bumps updatedAt; $inc and $set work", async () => {
      const r = await makeRestaurant("u");
      const u = await store.users.create({ restaurantId: r._id, name: "U", email: `u-${run}@example.com`, passwordHash: "h" });
      await new Promise((resolve) => setTimeout(resolve, 15));
      const updated = await store.users.updateOne({ _id: u._id }, { $set: { name: "U2" }, $inc: { sessionVersion: 2 } });
      assert.equal(updated?.name, "U2");
      assert.equal(updated?.sessionVersion, 2);
      assert.ok(updated!.updatedAt.getTime() > u.updatedAt.getTime());
      assert.equal(await store.users.updateOne({ _id: u._id, name: "nope" }, { $set: { name: "x" } }), null);
      assert.equal(await store.users.updateMany({ restaurantId: r._id }, { $inc: { sessionVersion: 1 } }), 1);
      assert.equal((await store.users.findById(u._id))?.sessionVersion, 3);
    });

    test("one-time consumption: concurrent updateOne on the same invite succeeds once", async () => {
      const r = await makeRestaurant("inv");
      const u = await store.users.create({ restaurantId: r._id, name: "I", email: `i-${run}@example.com`, passwordHash: "h" });
      await store.inviteTokens.create({
        restaurantId: r._id,
        userId: u._id,
        purpose: "staff_invite",
        tokenHash: `hash-${run}`,
        expiresAt: new Date(Date.now() + 60_000),
      });
      const attempts = await Promise.all(
        Array.from({ length: 8 }, () =>
          store.inviteTokens.updateOne(
            { tokenHash: `hash-${run}`, usedAt: null, expiresAt: { $gt: new Date() } },
            { $set: { usedAt: new Date() } }
          )
        )
      );
      assert.equal(attempts.filter(Boolean).length, 1);
      const expired = await store.inviteTokens.updateOne({ tokenHash: `hash-${run}`, expiresAt: { $lt: new Date() } }, { $set: { usedAt: null } });
      assert.equal(expired, null);
    });

    test("createIfAbsent inserts once", async () => {
      const key = `plan-${run}`;
      const first = await store.plans.createIfAbsent({ key }, { key, name: "P", pricePaise: 100 });
      const second = await store.plans.createIfAbsent({ key }, { key, name: "P2", pricePaise: 200 });
      assert.ok(first);
      assert.equal(second, null);
      assert.equal((await store.plans.findOne({ key }))?.name, "P");
      assert.deepEqual(first!.limits, { tables: null, staff: null, aiScanPages: null, branches: null });
      assert.deepEqual(first!.features, []);
    });

    test("json columns round-trip with string ids and dates", async () => {
      const r = await makeRestaurant("j");
      const t = await store.tables.create({ restaurantId: r._id, tableNumber: "1", label: "T1", qrToken: `tok-j-${run}` });
      const order = await store.orders.create({
        restaurantId: r._id,
        tableId: t._id,
        tableNumber: "1",
        tableZone: "Main",
        orderNumber: "A-1",
        guestSessionId: "g1",
        items: [
          {
            menuItemId: t._id,
            name: "Dish",
            imageUrl: "",
            unitPrice: 10.5,
            quantity: 2,
            selectedCustomizations: [{ groupId: "g", groupName: "G", optionId: "o", optionLabel: "O", priceDelta: 1 }],
            addPairing: false,
            pairingPrice: 0,
            station: "hot",
            itemStatus: "queued",
          },
        ],
        subtotal: 21,
        taxAmount: 1,
        totalAmount: 22,
      });
      const read = await store.orders.findById(order._id);
      assert.equal(read?.items[0]?.menuItemId, t._id);
      assert.equal(typeof read?.items[0]?.menuItemId, "string");
      assert.equal(read?.items[0]?.unitPrice, 10.5);
      assert.equal(read?.items[0]?.selectedCustomizations[0]?.optionLabel, "O");
      assert.equal(read?.status, "pending");
      assert.equal(read?.tableId, t._id);
      const acceptedAt = new Date("2026-01-02T03:04:05.000Z");
      const upd = await store.orders.updateOne({ _id: order._id }, { $set: { status: "accepted", acceptedAt } });
      assert.equal(upd?.acceptedAt?.getTime(), acceptedAt.getTime());
    });

    test("groupCount and sum", async () => {
      const r = await makeRestaurant("g");
      const t = await store.tables.create({ restaurantId: r._id, tableNumber: "1", label: "T", qrToken: `tok-g-${run}` });
      const mk = (status: "pending" | "ready", total: number) =>
        store.orders.create({
          restaurantId: r._id,
          tableId: t._id,
          tableNumber: "1",
          tableZone: "Main",
          orderNumber: `N-${Math.random()}`,
          guestSessionId: "g",
          items: [],
          subtotal: total,
          taxAmount: 0,
          totalAmount: total,
          status,
        });
      await mk("pending", 10);
      await mk("pending", 15.5);
      await mk("ready", 4);
      const grouped = await store.orders.groupCount("status", { restaurantId: r._id });
      assert.equal(grouped.get("pending"), 2);
      assert.equal(grouped.get("ready"), 1);
      const byTable = await store.orders.groupCount("tableId", { restaurantId: r._id });
      assert.equal(byTable.get(t._id), 3);
      assert.equal(await store.orders.sum("totalAmount", { restaurantId: r._id }), 29.5);
      assert.equal(await store.orders.sum("totalAmount", { restaurantId: r._id, status: "cancelled" }), 0);
    });

    test("deleteOne and deleteMany report what they removed", async () => {
      const r = await makeRestaurant("d");
      for (const n of [1, 2, 3]) {
        await store.tables.create({ restaurantId: r._id, tableNumber: String(n), label: `T${n}`, qrToken: `tok-d-${run}-${n}` });
      }
      assert.equal(await store.tables.deleteOne({ restaurantId: r._id, tableNumber: "1" }), true);
      assert.equal(await store.tables.deleteOne({ restaurantId: r._id, tableNumber: "1" }), false);
      assert.equal(await store.tables.deleteMany({ restaurantId: r._id }), 2);
    });

    test("nextSequence is gapless and unique under concurrency", async () => {
      const r = await makeRestaurant("s");
      const values = await Promise.all(Array.from({ length: 25 }, () => store.nextSequence(r._id, "order")));
      assert.deepEqual([...values].sort((a, b) => a - b), Array.from({ length: 25 }, (_, i) => i + 1));
      assert.equal(await store.nextSequence(r._id, "other"), 1);
    });
  });
}
