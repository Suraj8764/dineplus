export const ROLES = [
  "super_admin",
  "restaurant_admin",
  "manager",
  "waiter",
  "kitchen",
  "cashier",
] as const;

export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "platform:manage",
  "audit:view",
  "settings:read",
  "settings:write",
  "menu:read",
  "menu:write",
  "menu:publish",
  "ai:scan",
  "tables:read",
  "tables:write",
  "qr:manage",
  "floor:view",
  "floor:configure",
  "orders:read",
  "orders:create",
  "orders:update",
  "orders:cancel",
  "kitchen:view",
  "kitchen:update",
  "bills:view",
  "payments:mark",
  "staff:read",
  "staff:manage",
  "reports:view",
  "reviews:view",
  "subscription:view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const RESTAURANT_ADMIN: readonly Permission[] = PERMISSIONS.filter((p) => p !== "platform:manage");

const MANAGER: readonly Permission[] = [
  "settings:read",
  "menu:read",
  "menu:write",
  "menu:publish",
  "ai:scan",
  "tables:read",
  "tables:write",
  "qr:manage",
  "floor:view",
  "floor:configure",
  "orders:read",
  "orders:create",
  "orders:update",
  "orders:cancel",
  "kitchen:view",
  "kitchen:update",
  "bills:view",
  "payments:mark",
  "staff:read",
  "reports:view",
  "reviews:view",
];

const WAITER: readonly Permission[] = [
  "menu:read",
  "tables:read",
  "floor:view",
  "orders:read",
  "orders:create",
  "orders:update",
  "bills:view",
];

const KITCHEN: readonly Permission[] = ["menu:read", "orders:read", "kitchen:view", "kitchen:update"];

const CASHIER: readonly Permission[] = [
  "menu:read",
  "tables:read",
  "floor:view",
  "orders:read",
  "bills:view",
  "payments:mark",
];

export const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<Permission>>> = {
  super_admin: new Set<Permission>(["platform:manage", "audit:view", "reports:view", "subscription:view"]),
  restaurant_admin: new Set(RESTAURANT_ADMIN),
  manager: new Set(MANAGER),
  waiter: new Set(WAITER),
  kitchen: new Set(KITCHEN),
  cashier: new Set(CASHIER),
};

/** Roles a restaurant admin may assign; super_admin is never assignable from a tenant. */
export const ASSIGNABLE_STAFF_ROLES: readonly Role[] = ["restaurant_admin", "manager", "waiter", "kitchen", "cashier"];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Maps legacy stored role names onto the current role set. */
export function normalizeRole(value: string): Role | null {
  if (value === "owner") return "restaurant_admin";
  return isRole(value) ? value : null;
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "You do not have permission to perform this action") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) throw new ForbiddenError();
}

/** Only roles holding staff:manage may assign roles, and never super_admin. */
export function canAssignRole(actor: Role, target: Role): boolean {
  return hasPermission(actor, "staff:manage") && ASSIGNABLE_STAFF_ROLES.includes(target);
}
