import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError, slugify } from "@/lib/api-utils";
import { emitMenuUpdated } from "@/lib/realtime";
import { categorySchema } from "@/lib/validation";
import { MenuCategory } from "@/models";

export async function GET() {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    await connectDB();

    const categories = await MenuCategory.find({
      restaurantId: session.restaurantId,
    })
      .sort({ sortOrder: 1 })
      .lean();

    return NextResponse.json({ categories });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();

    const body = await req.json();
    const parsed = categorySchema.parse(body);

    let slug = slugify(parsed.name) || "category";
    const exists = await MenuCategory.findOne({
      restaurantId: session.restaurantId,
      slug,
    });
    if (exists) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const sortOrder =
      parsed.sortOrder ??
      (await MenuCategory.countDocuments({
        restaurantId: session.restaurantId,
      })) + 1;

    const category = await MenuCategory.create({
      restaurantId: session.restaurantId,
      name: parsed.name,
      slug,
      subtitle: parsed.subtitle ?? "",
      sortOrder,
      isActive: parsed.isActive ?? true,
    });

    emitMenuUpdated(session.restaurantId);

    return NextResponse.json({ category: category.toObject() }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
