import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleApiError, parseBody } from "@/lib/api-utils";
import { getStaffSession } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { ForbiddenError, hasPermission, normalizeRole } from "@/lib/permissions";
import { emitSupportRead } from "@/lib/pusher";
import { getTenantDb, getTenantDbForPlatform } from "@/lib/tenant-db";

export const dynamic = "force-dynamic";

const markReadSchema = z.object({
  restaurantId: z.string().trim().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const role = normalizeRole(session.role);
    if (!role) throw new ForbiddenError();

    const parsed = await parseBody(req, markReadSchema);

    if (role === "super_admin") {
      if (!parsed.restaurantId) {
        throw new HttpError(400, "restaurantId is required");
      }
      const db = await getTenantDbForPlatform(session, parsed.restaurantId);
      await db.supportMessages.updateMany(
        { senderSide: "restaurant", readBySuperAdmin: false },
        { $set: { readBySuperAdmin: true } }
      );
      await emitSupportRead(parsed.restaurantId, "super_admin");
      return NextResponse.json({ ok: true });
    }

    if (!hasPermission(role, "settings:read")) {
      throw new ForbiddenError();
    }

    const db = await getTenantDb(session);
    await db.supportMessages.updateMany(
      { senderSide: "super_admin", readByAdmin: false },
      { $set: { readByAdmin: true } }
    );
    await emitSupportRead(session.restaurantId, "restaurant");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
