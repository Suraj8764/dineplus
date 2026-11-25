import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { hashPassword, setStaffSessionCookie } from "@/lib/auth";
import { handleApiError, slugify } from "@/lib/api-utils";
import { generateTableQrToken } from "@/lib/qr";
import { registerTenantSchema } from "@/lib/validation";
import {
  MenuCategory,
  MenuItem,
  Restaurant,
  RestaurantSettings,
  Table,
  User,
} from "@/models";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const data = registerTenantSchema.parse(body);

    const existingUser = await User.findOne({
      email: data.email.toLowerCase(),
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    let baseSlug = slugify(data.restaurantName) || "restaurant";
    const slugExists = await Restaurant.findOne({ slug: baseSlug });
    if (slugExists) {
      baseSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const monogram = data.restaurantName.trim().charAt(0).toUpperCase() || "R";
    const branchCode = `#DP-${Math.floor(1000 + Math.random() * 9000)}`;

    const restaurant = await Restaurant.create({
      name: data.restaurantName,
      slug: baseSlug,
      subtitle: data.subtitle ?? "Fine Dining & Digital Cellar",
      cuisineType: data.cuisineType ?? "Contemporary Cuisine",
      branchCode,
      monogram,
      currencySymbol: data.currencySymbol ?? "$",
    });

    await RestaurantSettings.create({
      restaurantId: restaurant._id,
      wifiSsid: `${baseSlug.slice(0, 12)}_Guest`,
      wifiPasscode: "Welcome2026",
    });

    const passwordHash = await hashPassword(data.password);
    const owner = await User.create({
      restaurantId: restaurant._id,
      name: data.ownerName,
      email: data.email.toLowerCase(),
      passwordHash,
      role: "owner",
      title: "Owner & Maître d'Hôtel",
      avatarUrl: "/images/stitch/claire-avatar.jpg",
    });

    const tableTotal = data.tableCount ?? 6;
    const tablesToCreate = Array.from({ length: tableTotal }, (_, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      return {
        restaurantId: restaurant._id,
        tableNumber: num,
        label: `Table ${num}`,
        zone: idx % 2 === 0 ? "Main Dining" : "Patio Terrace",
        capacity: idx % 3 === 0 ? 2 : 4,
        status: "available" as const,
        qrToken: generateTableQrToken(baseSlug, num),
      };
    });
    await Table.create(tablesToCreate);

    const starterCategory = await MenuCategory.create({
      restaurantId: restaurant._id,
      name: "Signature Selections",
      slug: "signature-selections",
      subtitle: "Chef curated seasonal dishes",
      sortOrder: 1,
    });

    await MenuItem.create({
      restaurantId: restaurant._id,
      categoryId: starterCategory._id,
      name: "Chef's Seasonal Tasting Plate",
      slug: "chefs-seasonal-tasting-plate",
      description:
        "Prepared daily with seasonal market produce, artisanal oils, and fresh herbs.",
      price: 28,
      imageUrl: "/images/stitch/truffle-tagliolini.jpg",
      isVeg: true,
      dietaryTags: ["vegetarian"],
      badges: ["Signature Dish"],
      isSpotlight: true,
      isAvailable: true,
      prepTimeMins: 14,
      station: "hot",
      sortOrder: 1,
    });

    const session = {
      userId: owner._id.toString(),
      restaurantId: restaurant._id.toString(),
      restaurantSlug: restaurant.slug,
      role: owner.role,
      name: owner.name,
      title: owner.title,
      email: owner.email,
      avatarUrl: owner.avatarUrl || "/images/stitch/claire-avatar.jpg",
    };

    await setStaffSessionCookie(session);

    return NextResponse.json(
      {
        user: session,
        restaurant: {
          id: restaurant._id.toString(),
          name: restaurant.name,
          slug: restaurant.slug,
          branchCode: restaurant.branchCode,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
