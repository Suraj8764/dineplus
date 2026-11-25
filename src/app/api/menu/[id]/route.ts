import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { emitMenuUpdated } from "@/lib/realtime";
import { menuItemSchema } from "@/lib/validation";
import { MenuCategory, MenuItem } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = menuItemSchema.partial().parse(body);

    const item = await MenuItem.findOne({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!item) {
      return NextResponse.json({ error: "Dish not found" }, { status: 404 });
    }

    if (parsed.categoryId) {
      const cat = await MenuCategory.findOne({
        _id: parsed.categoryId,
        restaurantId: session.restaurantId,
      });
      if (!cat) {
        return NextResponse.json(
          { error: "Target category does not belong to your restaurant" },
          { status: 403 }
        );
      }
    }

    if (parsed.isSpotlight) {
      await MenuItem.updateMany(
        {
          restaurantId: session.restaurantId,
          _id: { $ne: item._id },
          isSpotlight: true,
        },
        { $set: { isSpotlight: false } }
      );
    }

    Object.assign(item, parsed);
    await item.save();

    emitMenuUpdated(session.restaurantId);

    return NextResponse.json({ item: item.toObject() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();
    const { id } = await context.params;

    const deleted = await MenuItem.findOneAndDelete({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!deleted) {
      return NextResponse.json({ error: "Dish not found" }, { status: 404 });
    }

    emitMenuUpdated(session.restaurantId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
