import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { emitSettingsUpdated } from "@/lib/realtime";
import { settingsUpdateSchema } from "@/lib/validation";
import { Restaurant, RestaurantSettings } from "@/models";

export async function GET() {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();

    const [restaurant, settings] = await Promise.all([
      Restaurant.findById(session.restaurantId).lean(),
      RestaurantSettings.findOne({ restaurantId: session.restaurantId }).lean(),
    ]);

    return NextResponse.json({ restaurant, settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();

    const body = await req.json();
    const parsed = settingsUpdateSchema.parse(body);

    const restaurantUpdates: Record<string, unknown> = {};
    if (parsed.restaurantName !== undefined)
      restaurantUpdates.name = parsed.restaurantName;
    if (parsed.subtitle !== undefined)
      restaurantUpdates.subtitle = parsed.subtitle;
    if (parsed.monogram !== undefined)
      restaurantUpdates.monogram = parsed.monogram;
    if (typeof parsed.isOpen === "boolean")
      restaurantUpdates.isOpen = parsed.isOpen;
    if (parsed.activeServiceSession !== undefined)
      restaurantUpdates.activeServiceSession = parsed.activeServiceSession;
    if (typeof parsed.taxRate === "number")
      restaurantUpdates.taxRate = parsed.taxRate;
    if (typeof parsed.serviceChargeRate === "number")
      restaurantUpdates.serviceChargeRate = parsed.serviceChargeRate;
    if (parsed.currencySymbol !== undefined)
      restaurantUpdates.currencySymbol = parsed.currencySymbol;

    const settingsUpdates: Record<string, unknown> = { ...parsed };
    delete settingsUpdates.restaurantName;
    delete settingsUpdates.subtitle;
    delete settingsUpdates.monogram;
    delete settingsUpdates.isOpen;
    delete settingsUpdates.activeServiceSession;
    delete settingsUpdates.taxRate;
    delete settingsUpdates.serviceChargeRate;
    delete settingsUpdates.currencySymbol;

    const [restaurant, settings] = await Promise.all([
      Object.keys(restaurantUpdates).length > 0
        ? Restaurant.findByIdAndUpdate(
            session.restaurantId,
            { $set: restaurantUpdates },
            { new: true }
          ).lean()
        : Restaurant.findById(session.restaurantId).lean(),
      RestaurantSettings.findOneAndUpdate(
        { restaurantId: session.restaurantId },
        { $set: settingsUpdates },
        { new: true, upsert: true }
      ).lean(),
    ]);

    emitSettingsUpdated(session.restaurantId, { restaurant, settings });

    return NextResponse.json({ restaurant, settings });
  } catch (err) {
    return handleApiError(err);
  }
}
