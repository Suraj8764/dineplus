import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, handleApiError, parseBody } from "@/lib/api-utils";
import { hashPassword, setStaffSessionCookie } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { acceptInviteSchema } from "@/lib/schemas";
import { hashToken } from "@/lib/tokens";
import { Restaurant } from "@/models/Restaurant";
import { User } from "@/models/User";
import { writeAudit } from "@/server/services/audit";
import { consumeInvite, findValidInvite } from "@/server/services/invites";

export const dynamic = "force-dynamic";

const INVALID = { error: "This invitation link is invalid or has expired. Ask your administrator for a new one." };

/** Shows who is being invited; never reveals whether a token ever existed. */
export async function GET(req: NextRequest) {
  try {
    await enforceRateLimit(req, "inviteAccept");
    const token = req.nextUrl.searchParams.get("token") ?? "";
    if (token.length < 20 || token.length > 200) return NextResponse.json(INVALID, { status: 404 });

    await connectDB();
    const invite = await findValidInvite(token);
    if (!invite) return NextResponse.json(INVALID, { status: 404 });

    const [user, restaurant] = await Promise.all([
      User.findById(invite.userId).select("name email").lean(),
      invite.restaurantId ? Restaurant.findById(invite.restaurantId).select("name slug").lean() : null,
    ]);
    if (!user) return NextResponse.json(INVALID, { status: 404 });

    return NextResponse.json({
      user: { name: user.name, email: user.email },
      restaurant: restaurant ? { name: restaurant.name, slug: restaurant.slug } : null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    await enforceRateLimit(req, "inviteAccept");
    const { token, password } = await parseBody(req, acceptInviteSchema);

    await connectDB();
    const invite = await consumeInvite(token);
    if (!invite) return NextResponse.json(INVALID, { status: 410 });

    const user = await User.findById(invite.userId);
    if (!user || !user.isActive) return NextResponse.json(INVALID, { status: 410 });

    user.passwordHash = await hashPassword(password);
    user.isActivated = true;
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    user.lastLoginAt = new Date();
    await user.save();

    const restaurant = user.restaurantId ? await Restaurant.findById(user.restaurantId).lean() : null;
    if (!restaurant) return NextResponse.json(INVALID, { status: 410 });

    await setStaffSessionCookie({
      userId: user._id.toString(),
      restaurantId: restaurant._id.toString(),
      restaurantSlug: restaurant.slug,
      role: user.role,
      name: user.name,
      title: user.title,
      email: user.email,
      avatarUrl: user.avatarUrl ?? "",
      sv: user.sessionVersion,
    });

    await writeAudit({
      action: "auth.invite_accepted",
      entityType: "user",
      entityId: user._id.toString(),
      restaurantId: restaurant._id.toString(),
      actor: { userId: user._id.toString(), role: user.role },
      req,
      metadata: { tokenFingerprint: hashToken(token).slice(0, 8) },
    });

    return NextResponse.json({ redirectTo: "/admin" });
  } catch (err) {
    return handleApiError(err);
  }
}
