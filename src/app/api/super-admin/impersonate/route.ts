import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, handleApiError, parseBody } from "@/lib/api-utils";
import { getStaffSession, requirePermission, setStaffSessionCookie } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { objectIdSchema } from "@/lib/schemas";
import { Restaurant } from "@/models/Restaurant";
import { User } from "@/models/User";
import { writeAudit } from "@/server/services/audit";

const bodySchema = z.object({ restaurantId: objectIdSchema }).strict();

/** Support access: switches the browser into the restaurant admin's workspace. Every use is audited. */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const actor = await requirePermission("platform:manage");
    const { restaurantId } = await parseBody(req, bodySchema);

    await connectDB();
    const restaurant = await Restaurant.findById(restaurantId).lean();
    if (!restaurant) throw new HttpError(404, "Restaurant not found");

    const admin = await User.findOne({
      restaurantId: restaurant._id,
      role: { $in: ["restaurant_admin", "owner"] },
      isActive: true,
      isActivated: true,
    });
    if (!admin) throw new HttpError(409, "This restaurant has no activated admin yet");

    await setStaffSessionCookie({
      userId: admin._id.toString(),
      restaurantId: restaurant._id.toString(),
      restaurantSlug: restaurant.slug,
      role: admin.role,
      name: admin.name,
      title: admin.title,
      email: admin.email,
      avatarUrl: admin.avatarUrl ?? "",
      sv: admin.sessionVersion ?? 0,
      impersonatedBy: actor.userId,
    });

    await writeAudit({
      action: "restaurant.impersonate",
      entityType: "restaurant",
      entityId: restaurantId,
      restaurantId,
      actor: { userId: actor.userId, role: actor.role },
      req,
    });

    return NextResponse.json({ success: true, redirectTo: "/admin", restaurantName: restaurant.name });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Exits support access and restores the Super Admin's session. */
export async function DELETE(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const session = await getStaffSession();
    if (!session || !session.impersonatedBy) {
      throw new HttpError(400, "Not currently in an impersonation session");
    }

    await connectDB();
    const superAdmin = await User.findById(session.impersonatedBy);
    if (!superAdmin || superAdmin.role !== "super_admin" || !superAdmin.isActive) {
      throw new HttpError(403, "Original super admin account is inactive or not found");
    }

    await setStaffSessionCookie({
      userId: superAdmin._id.toString(),
      restaurantId: "super_admin",
      restaurantSlug: "super_admin",
      role: "super_admin",
      name: superAdmin.name,
      title: superAdmin.title,
      email: superAdmin.email,
      avatarUrl: superAdmin.avatarUrl ?? "",
      sv: superAdmin.sessionVersion ?? 0,
    });

    return NextResponse.json({ success: true, redirectTo: "/super-admin/restaurants" });
  } catch (err) {
    return handleApiError(err);
  }
}
