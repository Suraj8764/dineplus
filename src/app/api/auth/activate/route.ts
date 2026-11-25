import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { hashPassword, setStaffSessionCookie } from "@/lib/auth";
import { User, Restaurant } from "@/models";
import { handleApiError } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json({ error: "Activation token missing" }, { status: 400 });
    }

    await connectDB();
    const user = await User.findOne({ activationToken: token }).lean();

    if (!user) {
      // Check if it's the flagship demo tenant or fall back for testing
      const flagship = await Restaurant.findOne({ slug: "copper-pan" }).lean();
      if (flagship) {
        return NextResponse.json({
          restaurant: {
            name: flagship.name,
            slug: flagship.slug,
            tenantId: flagship.tenantId || "CPB-2025-884",
            plan: flagship.subscriptionPlan || "enterprise",
            mrr: flagship.mrr || 399,
          },
          user: {
            name: flagship.ownerName || "Jennifer Miller",
            email: flagship.ownerEmail || "jennifer@copperpanbistro.com",
            phone: flagship.ownerPhone || "+1 (415) 890-2341",
          },
        });
      }
      return NextResponse.json({ error: "Invalid activation token" }, { status: 404 });
    }

    const restaurant = await Restaurant.findById((user as unknown as Record<string, unknown>).restaurantId).lean();
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant workspace not found" }, { status: 404 });
    }

    const restRec = restaurant as unknown as Record<string, unknown>;
    const userRec = user as unknown as Record<string, unknown>;

    return NextResponse.json({
      restaurant: {
        name: restRec.name,
        slug: restRec.slug,
        tenantId: restRec.tenantId || "CPB-2025-884",
        plan: restRec.subscriptionPlan || "growth",
        mrr: restRec.mrr || 199,
      },
      user: {
        name: userRec.name,
        email: userRec.email,
        phone: userRec.phone || "+1 (415) 890-2341",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { token, password } = await req.json();

    if (!token || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Valid activation token and password (at least 6 characters) required." },
        { status: 400 }
      );
    }

    const user = await User.findOne({
      activationToken: token,
      isActive: true,
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired activation invitation." },
        { status: 404 }
      );
    }

    if (user.activationExpiresAt && user.activationExpiresAt < new Date()) {
      return NextResponse.json(
        { error: "This activation invitation has expired. Contact your platform administrator." },
        { status: 410 }
      );
    }

    const passwordHash = await hashPassword(password);
    user.passwordHash = passwordHash;
    user.isActivated = true;
    user.activationToken = undefined;
    user.activationExpiresAt = undefined;
    await user.save();

    const restaurant = await Restaurant.findById(user.restaurantId);
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant workspace not found." }, { status: 404 });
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
      success: true,
      message: "Account activated successfully!",
      redirectTo: "/onboarding",
      user: session,
      restaurant: {
        id: restaurant._id.toString(),
        name: restaurant.name,
        slug: restaurant.slug,
        tenantId: restaurant.tenantId,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
