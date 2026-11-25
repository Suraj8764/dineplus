import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { setStaffSessionCookie, verifyPassword } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { loginSchema } from "@/lib/validation";
import { Restaurant, User } from "@/models";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    await ensureDatabaseSeeded();
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);

    const user = await User.findOne({
      email: email.toLowerCase(),
      isActive: true,
    });
    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    if (user.role === "super_admin") {
      const superSession = {
        userId: user._id.toString(),
        restaurantId: "super_admin",
        restaurantSlug: "super_admin",
        role: "super_admin" as const,
        name: user.name,
        title: user.title || "Chief Platform Architect",
        email: user.email,
        avatarUrl: user.avatarUrl || "/images/stitch/manager-avatar.jpg",
      };

      await setStaffSessionCookie(superSession);

      return NextResponse.json({
        user: superSession,
        redirectTo: "/super-admin",
        isSuperAdmin: true,
      });
    }

    const restaurant = await Restaurant.findById(user.restaurantId);
    if (!restaurant) {
      return NextResponse.json(
        { error: "Tenant restaurant not found" },
        { status: 404 }
      );
    }

    const session = {
      userId: user._id.toString(),
      restaurantId: restaurant._id.toString(),
      restaurantSlug: restaurant.slug,
      role: user.role,
      name: user.name,
      title: user.title,
      email: user.email,
      avatarUrl: user.avatarUrl || "/images/stitch/claire-avatar.jpg",
    };

    await setStaffSessionCookie(session);

    return NextResponse.json({
      user: session,
      redirectTo: "/admin",
      isSuperAdmin: false,
      restaurant: {
        id: restaurant._id.toString(),
        name: restaurant.name,
        slug: restaurant.slug,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
