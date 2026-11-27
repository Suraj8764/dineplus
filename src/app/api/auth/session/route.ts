import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { getStore } from "@/data";
import { getTenantDb } from "@/lib/tenant-db";

export async function GET() {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  if (session.role === "super_admin") {
    return NextResponse.json({ user: session, restaurant: null, settings: null });
  }
  const db = await getTenantDb(session);
  const store = await getStore();
  const [restaurant, settings] = await Promise.all([
    store.restaurants.findById(db.restaurantId),
    db.restaurantSettings.findOne({}),
  ]);
  return NextResponse.json({
    user: session,
    restaurant,
    settings,
  });
}
