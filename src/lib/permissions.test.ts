import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertPermission,
  canAssignRole,
  ForbiddenError,
  hasPermission,
  normalizeRole,
  PERMISSIONS,
  ROLES,
} from "./permissions";

test("platform:manage belongs to super_admin only", () => {
  for (const role of ROLES) {
    assert.equal(hasPermission(role, "platform:manage"), role === "super_admin");
  }
});

test("super_admin has no restaurant operational permissions", () => {
  for (const p of ["menu:write", "orders:update", "payments:mark", "kitchen:update"] as const) {
    assert.equal(hasPermission("super_admin", p), false);
  }
});

test("restaurant_admin holds every tenant permission", () => {
  for (const p of PERMISSIONS.filter((x) => x !== "platform:manage")) {
    assert.ok(hasPermission("restaurant_admin", p), p);
  }
});

test("kitchen cannot touch payments, menu writes or staff", () => {
  assert.equal(hasPermission("kitchen", "payments:mark"), false);
  assert.equal(hasPermission("kitchen", "menu:write"), false);
  assert.equal(hasPermission("kitchen", "staff:manage"), false);
  assert.ok(hasPermission("kitchen", "kitchen:update"));
});

test("only cashier, manager and admin can mark payments", () => {
  const allowed = ROLES.filter((r) => hasPermission(r, "payments:mark"));
  assert.deepEqual([...allowed].sort(), ["cashier", "manager", "restaurant_admin"]);
});

test("assertPermission throws ForbiddenError", () => {
  assert.throws(() => assertPermission("waiter", "staff:manage"), ForbiddenError);
  assert.doesNotThrow(() => assertPermission("waiter", "orders:update"));
});

test("role assignment cannot escalate to super_admin", () => {
  assert.equal(canAssignRole("restaurant_admin", "super_admin"), false);
  assert.equal(canAssignRole("restaurant_admin", "waiter"), true);
  assert.equal(canAssignRole("manager", "waiter"), false);
});

test("legacy owner maps to restaurant_admin; unknown roles rejected", () => {
  assert.equal(normalizeRole("owner"), "restaurant_admin");
  assert.equal(normalizeRole("root"), null);
});
