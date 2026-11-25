import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/api-utils";
import { Restaurant, RestaurantSettings, Table } from "@/models";

export async function GET() {
  try {
    await connectDB();
    await ensureDatabaseSeeded();

    const restaurants = await Restaurant.find({})
      .select("name slug subtitle branchCode monogram cuisineType currencySymbol isOpen activeServiceSession")
      .sort({ createdAt: 1 })
      .lean();

    const restaurantIds = restaurants.map((r) => r._id);
    const [tables, settingsList] = await Promise.all([
      Table.find({ restaurantId: { $in: restaurantIds }, isActive: true })
        .select("restaurantId tableNumber label zone capacity status qrToken")
        .sort({ tableNumber: 1 })
        .lean(),
      RestaurantSettings.find({ restaurantId: { $in: restaurantIds } })
        .select("restaurantId themePreset primaryColor surfaceColor botanicalColor")
        .lean(),
    ]);

    const enriched = restaurants.map((r) => ({
      ...r,
      id: r._id.toString(),
      settings: settingsList.find(
        (s) => s.restaurantId.toString() === r._id.toString()
      ),
      tables: tables
        .filter((t) => t.restaurantId.toString() === r._id.toString())
        .map((t) => ({
          id: t._id.toString(),
          tableNumber: t.tableNumber,
          label: t.label,
          zone: t.zone,
          capacity: t.capacity,
          status: t.status,
          qrToken: t.qrToken,
        })),
    }));

    return NextResponse.json({ restaurants: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}
