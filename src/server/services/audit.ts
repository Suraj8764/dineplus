import { getStore } from "@/data";
import { AUDIT_ACTIONS, type AuditAction } from "@/data/schema";
import { validIdOrUndefined } from "@/data/ids";
import { clientIp } from "@/lib/rate-limit";

export { AUDIT_ACTIONS, type AuditAction };

export interface AuditEntry {
  action: AuditAction;
  entityType: string;
  entityId?: string;
  restaurantId?: string;
  actor?: { userId?: string; role?: string };
  metadata?: Record<string, unknown>;
  req?: Request;
}

/** Audit failures are logged but never block the action being audited. */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  try {
    const store = await getStore();
    await store.auditLogs.create({
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      restaurantId: validIdOrUndefined(entry.restaurantId),
      actorId: validIdOrUndefined(entry.actor?.userId),
      actorRole: entry.actor?.role,
      metadata: entry.metadata,
      ip: entry.req ? clientIp(entry.req) : undefined,
    });
  } catch (err) {
    console.error("[audit] failed to write entry", entry.action, err);
  }
}
