import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getStaffSession, setStaffSessionCookie } from "@/lib/auth";
import { Restaurant, User } from "@/models";
import { handleApiError } from "@/lib/api-utils";

export async function POST(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session || session.role !== "super_admin") {
      return NextResponse.json({ error: "Unauthorized Super Admin access" }, { status: 403 });
    }

    await connectDB();
    const { restaurantId } = await req.json();

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant tenant not found" }, { status: 404 });
    }

    const ownerUser = await User.findOne({
      restaurantId: restaurant._id,
      role: { $in: ["owner", "manager"] },
      isActive: true,
    });

    const targetUser = ownerUser || {
      _id: session.userId,
      name: `${restaurant.name} Admin`,
      title: "Impersonated Session",
      email: restaurant.ownerEmail || session.email,
      avatarUrl: "/images/stitch/manager-avatar.jpg",
    };

    // Sign staff token for that restaurant
    const impersonatedSession = {
      userId: targetUser._id.toString(),
      restaurantId: restaurant._id.toString(),
      restaurantSlug: restaurant.slug,
      role: "owner" as const,
      name: targetUser.name,
      title: targetUser.title || "Proprietor",
      email: targetUser.email,
      avatarUrl: targetUser.avatarUrl || "/images/stitch/manager-avatar.jpg",
    };

    await setStaffSessionCookie(impersonatedSession);

    return NextResponse.json({
      success: true,
      redirectTo: "/admin",
      restaurantName: restaurant.name,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
