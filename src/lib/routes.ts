import type { Role } from "@/lib/permissions";

/** Single place that decides where each role lands after login. */
export function homePathForRole(role: Role): string {
  switch (role) {
    case "super_admin":
      return "/super-admin";
    case "kitchen":
      return "/kitchen";
    case "waiter":
      return "/waiter";
    default:
      return "/admin";
  }
}
