import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { emitMenuUpdated } from "@/lib/realtime";
import { categorySchema } from "@/lib/validation";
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
    const parsed = categorySchema.partial().parse(body);

    const category = await MenuCategory.findOneAndUpdate(
      { _id: id, restaurantId: session.restaurantId },
      { $set: parsed },
      { new: true }
    ).lean();

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    emitMenuUpdated(session.restaurantId);

    return NextResponse.json({ category });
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

    const itemCount = await MenuItem.countDocuments({
      restaurantId: session.restaurantId,
      categoryId: id,
    });
    if (itemCount > 0) {
      return NextResponse.json(
        { error: "Remove or reassign dishes in this category before deleting" },
        { status: 400 }
      );
    }

    const deleted = await MenuCategory.findOneAndDelete({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!deleted) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    emitMenuUpdated(session.restaurantId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
