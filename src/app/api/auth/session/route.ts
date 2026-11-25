import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { Restaurant, RestaurantSettings } from "@/models";

export async function GET() {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  await connectDB();
  const [restaurant, settings] = await Promise.all([
    Restaurant.findById(session.restaurantId).lean(),
    RestaurantSettings.findOne({ restaurantId: session.restaurantId }).lean(),
  ]);
  return NextResponse.json({
    user: session,
    restaurant,
    settings,
  });
}
