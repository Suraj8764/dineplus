import { getStore } from "@/data";
import { hashPassword } from "@/lib/auth";
import { passwordSchema } from "@/lib/schemas";
import { ensureDefaultPlans } from "@/server/services/plans";

let bootstrapped: Promise<void> | null = null;

/** Creates the first Super Admin from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD; there are no built-in credentials. */
async function bootstrapSuperAdmin(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password) return;
  const store = await getStore();
  if (await store.users.exists({ role: "super_admin" })) return;
  if (!passwordSchema.safeParse(password).success) {
    console.error("[seed] SUPER_ADMIN_PASSWORD does not meet the password policy; super admin not created");
    return;
  }
  await store.users.create({
    name: "Platform Owner",
    email,
    passwordHash: await hashPassword(password),
    role: "super_admin",
    title: "Platform Owner",
    isActive: true,
    isActivated: true,
  });
}

/** Idempotent platform bootstrap: default plans (editable later) and the first Super Admin. No demo data. */
export function ensureDatabaseSeeded(): Promise<void> {
  if (!bootstrapped) {
    bootstrapped = (async () => {
      await ensureDefaultPlans();
      await bootstrapSuperAdmin();
    })().catch((err) => {
      bootstrapped = null;
      throw err;
    });
  }
  return bootstrapped;
}
