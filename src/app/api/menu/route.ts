import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError, slugify } from "@/lib/api-utils";
import { emitMenuUpdated } from "@/lib/realtime";
import { menuItemSchema } from "@/lib/validation";
import { MenuCategory, MenuItem } from "@/models";

export async function GET() {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    await connectDB();

    const [categories, items] = await Promise.all([
      MenuCategory.find({ restaurantId: session.restaurantId })
        .sort({ sortOrder: 1 })
        .lean(),
      MenuItem.find({ restaurantId: session.restaurantId })
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
    ]);

    return NextResponse.json({ categories, items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();

    const body = await req.json();
    const parsed = menuItemSchema.parse(body);

    const category = await MenuCategory.findOne({
      _id: parsed.categoryId,
      restaurantId: session.restaurantId,
    });
    if (!category) {
      return NextResponse.json(
        { error: "Category not found in your restaurant" },
        { status: 404 }
      );
    }

    let slug = slugify(parsed.name) || "dish";
    const exists = await MenuItem.findOne({
      restaurantId: session.restaurantId,
      slug,
    });
    if (exists) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    if (parsed.isSpotlight) {
      await MenuItem.updateMany(
        { restaurantId: session.restaurantId, isSpotlight: true },
        { $set: { isSpotlight: false } }
      );
    }

    const item = await MenuItem.create({
      restaurantId: session.restaurantId,
      categoryId: category._id,
      name: parsed.name,
      slug,
      description: parsed.description,
      price: parsed.price,
      imageUrl: parsed.imageUrl,
      originBadge: parsed.originBadge,
      isVeg: parsed.isVeg,
      dietaryTags: parsed.dietaryTags,
      badges: parsed.badges,
      highlightNote: parsed.highlightNote,
      pairingNote: parsed.pairingNote,
      pairingPrice: parsed.pairingPrice,
      isSpotlight: parsed.isSpotlight,
      isAvailable: parsed.isAvailable,
      prepTimeMins: parsed.prepTimeMins,
      station: parsed.station,
      customizations: parsed.customizations,
      sortOrder: await MenuItem.countDocuments({
        restaurantId: session.restaurantId,
        categoryId: category._id,
      }),
    });

    emitMenuUpdated(session.restaurantId);

    return NextResponse.json({ item: item.toObject() }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
