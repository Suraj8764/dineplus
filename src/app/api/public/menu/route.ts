import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/api-utils";
import {
  MenuCategory,
  MenuItem,
  Restaurant,
  RestaurantSettings,
  Table,
} from "@/models";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    await ensureDatabaseSeeded();

    const { searchParams } = new URL(req.url);
    const restaurantSlug = searchParams.get("restaurantSlug");
    const tableNumber = searchParams.get("tableNumber");
    const token = searchParams.get("token");

    let restaurant = null;
    let table = null;

    if (token && !restaurantSlug) {
      table = await Table.findOne({ qrToken: token, isActive: true }).lean();
      if (!table) {
        return NextResponse.json(
          { error: "Invalid or expired QR table token" },
          { status: 404 }
        );
      }
      restaurant = await Restaurant.findById(table.restaurantId).lean();
    } else if (restaurantSlug) {
      restaurant = await Restaurant.findOne({
        slug: restaurantSlug.toLowerCase(),
      }).lean();
      if (!restaurant) {
        return NextResponse.json(
          { error: "Restaurant not found" },
          { status: 404 }
        );
      }
      if (token) {
        table = await Table.findOne({
          restaurantId: restaurant._id,
          qrToken: token,
          isActive: true,
        }).lean();
        if (!table) {
          return NextResponse.json(
            { error: "QR token does not match any active table in this restaurant" },
            { status: 403 }
          );
        }
      } else if (tableNumber) {
        const padded = tableNumber.padStart(2, "0");
        table = await Table.findOne({
          restaurantId: restaurant._id,
          $or: [{ tableNumber }, { tableNumber: padded }],
          isActive: true,
        }).lean();
      }
    }

    if (!restaurant || !table) {
      return NextResponse.json(
        { error: "Unable to resolve restaurant or table from QR context" },
        { status: 404 }
      );
    }

    const [settings, categories, items] = await Promise.all([
      RestaurantSettings.findOne({ restaurantId: restaurant._id }).lean(),
      MenuCategory.find({ restaurantId: restaurant._id, isActive: true })
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
      MenuItem.find({ restaurantId: restaurant._id })
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
    ]);

    return NextResponse.json({
      restaurant,
      settings,
      table,
      categories,
      items,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
