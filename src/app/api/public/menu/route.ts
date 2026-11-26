import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/data";
import type { Restaurant, Table } from "@/data/schema";
import { getTenantDbFromVerifiedSession } from "@/lib/tenant-db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/api-utils";

const UNAVAILABLE_STATUSES: readonly string[] = ["suspended", "inactive"];

export async function GET(req: NextRequest) {
  try {
    await enforceRateLimit(req, "publicRead");

    const { searchParams } = new URL(req.url);
    const restaurantSlug = searchParams.get("restaurantSlug");
    const tableNumber = searchParams.get("tableNumber");
    const token = searchParams.get("token");

    const store = await getStore();
    let restaurant: Restaurant | null = null;
    let table: Table | null = null;

    if (token && !restaurantSlug) {
      table = await store.tables.findOne({ qrToken: token, isActive: true });
      if (!table) {
        return NextResponse.json(
          { error: "Invalid or expired QR table token" },
          { status: 404 }
        );
      }
      restaurant = await store.restaurants.findById(table.restaurantId);
    } else if (restaurantSlug) {
      restaurant = await store.restaurants.findOne({
        slug: restaurantSlug.toLowerCase(),
      });
      if (!restaurant) {
        return NextResponse.json(
          { error: "Restaurant not found" },
          { status: 404 }
        );
      }
      const scoped = await getTenantDbFromVerifiedSession(restaurant._id);
      if (token) {
        table = await scoped.tables.findOne({ qrToken: token, isActive: true });
        if (!table) {
          return NextResponse.json(
            { error: "QR token does not match any active table in this restaurant" },
            { status: 403 }
          );
        }
      } else if (tableNumber) {
        const padded = tableNumber.padStart(2, "0");
        table = await scoped.tables.findOne({
          tableNumber: { $in: [tableNumber, padded] },
          isActive: true,
        });
      }
    }

    if (!restaurant || !table) {
      return NextResponse.json(
        { error: "Unable to resolve restaurant or table from QR context" },
        { status: 404 }
      );
    }

    if (UNAVAILABLE_STATUSES.includes(restaurant.status)) {
      return NextResponse.json(
        { error: "This restaurant is temporarily unavailable" },
        { status: 503 }
      );
    }

    const db = await getTenantDbFromVerifiedSession(restaurant._id);
    const [settings, categories, items] = await Promise.all([
      db.restaurantSettings.findOne({}),
      db.menuCategories.find(
        { isActive: true },
        { sort: { sortOrder: 1, createdAt: 1 } }
      ),
      db.menuItems.find({}, { sort: { sortOrder: 1, createdAt: 1 } }),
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
