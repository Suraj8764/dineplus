import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { connectDB } from "@/lib/db";
import { getStaffSession, hashPassword } from "@/lib/auth";
import { Restaurant, User, RestaurantSettings, Table, MenuCategory, MenuItem } from "@/models";
import { handleApiError, slugify } from "@/lib/api-utils";
import { generateTableQrToken } from "@/lib/qr";

export async function POST(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session || session.role !== "super_admin") {
      return NextResponse.json({ error: "Unauthorized Super Admin access" }, { status: 403 });
    }

    await connectDB();
    const body = await req.json();

    const {
      name,
      cuisineType = "Contemporary Dining",
      ownerName,
      ownerEmail,
      ownerPhone = "+1 555-010-0000",
      address = "Hospitality Ave",
      subscriptionPlan = "growth",
      tableCount = 15,
      currency = "USD",
      currencySymbol = "$",
    } = body;

    if (!name || !ownerName || !ownerEmail) {
      return NextResponse.json(
        { error: "Restaurant name, owner name, and owner email are required." },
        { status: 400 }
      );
    }

    // Auto-generate slug & unique partition ID
    const baseSlug = slugify(name);
    let slug = baseSlug;
    let counter = 1;
    while (await Restaurant.findOne({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const tenantInitials = name
      .split(" ")
      .map((w: string) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 4) || "DP";
    const tenantId = `${tenantInitials}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const planMRRMap: Record<string, number> = {
      starter: 79,
      growth: 199,
      business: 299,
      enterprise: 399,
    };
    const mrr = planMRRMap[subscriptionPlan] ?? 199;

    // 1. Create Restaurant Tenant Partition
    const restaurant = await Restaurant.create({
      name,
      slug,
      tenantId,
      cuisineType,
      address,
      phone: ownerPhone,
      ownerName,
      ownerEmail: ownerEmail.toLowerCase(),
      ownerPhone,
      status: "active",
      subscriptionPlan,
      mrr,
      tableCount: Math.min(Math.max(Number(tableCount) || 12, 1), 60),
      currency,
      currencySymbol,
      isOpen: true,
      activeServiceSession: "Dinner Service",
      heroTitle: `${name} – Seasonal Degustation`,
      heroSubtitle: "Handcrafted Culinary Experience",
      heroImageUrl: "/images/stitch/autumn-degustation-hero.jpg",
    });

    // 2. Generate secure 48-hour activation token & Owner Account
    const activationToken = crypto.randomBytes(32).toString("hex");
    const tempPassword = `Dine${Math.floor(1000 + Math.random() * 9000)}!`;
    const passwordHash = await hashPassword(tempPassword);

    await User.create({
      restaurantId: restaurant._id,
      name: ownerName,
      email: ownerEmail.toLowerCase(),
      passwordHash,
      role: "owner",
      title: "Proprietor & General Manager",
      phone: ownerPhone,
      isActive: true,
      activationToken,
      activationExpiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      isActivated: false,
      avatarUrl: "/images/stitch/manager-avatar.jpg",
    });

    // 3. Create default Restaurant Brand Settings
    await RestaurantSettings.create({
      restaurantId: restaurant._id,
      themePreset: "noir-charcoal",
      primaryColor: "#9D4300",
      surfaceColor: "#F8F9FF",
      botanicalColor: "#006C49",
      cardFinish: "pure-white",
      fontPairing: "playfair-jakarta",
      cardRadius: "elegant",
      photoFormat: "1-1",
      headerMode: "icon-text",
      standMaterial: "brass",
      embedMedallion: true,
      sequentialNumbers: true,
      includeWifiPasscode: true,
      wifiSsid: `${name.replace(/\s+/g, "_")}_Guest`,
      wifiPasscode: "DinePlusGuest",
      enableSommelierPairings: true,
      enableDietaryFilter: true,
      enableWaiterBeacon: true,
      enableSplitBill: true,
      enableGratuity: true,
      audioChimeEnabled: true,
      defaultDarkMode: false,
    });

    // 4. Seed Default QR Tables Registry
    const numTables = Math.min(Math.max(Number(tableCount) || 12, 1), 60);
    const tablesData = [];
    for (let i = 1; i <= numTables; i++) {
      const tableNumber = String(i).padStart(2, "0");
      const zone = i <= 6 ? "Indoor Dining Hall" : i <= 10 ? "Outdoor Terrace" : "Bar & High Tops";
      tablesData.push({
        restaurantId: restaurant._id,
        tableNumber,
        label: `Table ${tableNumber}`,
        zone,
        capacity: i % 2 === 0 ? 4 : 2,
        status: "available",
        qrToken: generateTableQrToken(slug, tableNumber),
        isActive: true,
        currentGuestCount: 0,
      });
    }
    await Table.insertMany(tablesData);

    // 5. Seed Starter Menu Categories
    const categoriesData = await MenuCategory.insertMany([
      {
        restaurantId: restaurant._id,
        name: "Chef Specials",
        slug: "chef-specials",
        subtitle: "Signature house creations",
        sortOrder: 1,
        isActive: true,
      },
      {
        restaurantId: restaurant._id,
        name: "Starters & Appetizers",
        slug: "starters",
        subtitle: "Small plates & artisan breads",
        sortOrder: 2,
        isActive: true,
      },
      {
        restaurantId: restaurant._id,
        name: "Main Courses",
        slug: "mains",
        subtitle: "Woodfired entrees & pasta",
        sortOrder: 3,
        isActive: true,
      },
      {
        restaurantId: restaurant._id,
        name: "Desserts & Dolce",
        slug: "desserts",
        subtitle: "House sweets & pastry",
        sortOrder: 4,
        isActive: true,
      },
    ]);

    // 6. Seed Initial Menu Items
    await MenuItem.insertMany([
      {
        restaurantId: restaurant._id,
        categoryId: categoriesData[0]._id,
        name: "Signature House Tasting Cut",
        slug: "signature-house-tasting-cut",
        description: "Chef's premium cut seared over hardwood embers with herb butter glaze.",
        price: 36.0,
        imageUrl: "/images/stitch/bistecca-fiorentina.jpg",
        originBadge: "House Specialty",
        isVeg: false,
        dietaryTags: ["gluten-free"],
        badges: ["Chef's Pick"],
        isSpotlight: true,
        isAvailable: true,
        prepTimeMins: 16,
        station: "grill",
        sortOrder: 1,
        customizations: [],
      },
      {
        restaurantId: restaurant._id,
        categoryId: categoriesData[1]._id,
        name: "Artisanal Burrata & Heirloom Crudo",
        slug: "artisanal-burrata-heirloom-crudo",
        description: "Fresh pulled burrata, extra virgin olive oil, sea salt, aged balsamic glaze.",
        price: 18.0,
        imageUrl: "/images/stitch/burrata-pugliese.jpg",
        originBadge: "Imported D.O.P.",
        isVeg: true,
        dietaryTags: ["vegetarian"],
        badges: ["V"],
        isSpotlight: false,
        isAvailable: true,
        prepTimeMins: 8,
        station: "cold",
        sortOrder: 2,
        customizations: [],
      },
      {
        restaurantId: restaurant._id,
        categoryId: categoriesData[2]._id,
        name: "Handmade Truffle Tagliolini",
        slug: "handmade-truffle-tagliolini",
        description: "30-yolk hand-cut egg pasta swirled with Normandy butter and shaved black summer truffles.",
        price: 26.0,
        imageUrl: "/images/stitch/truffle-tagliolini.jpg",
        originBadge: "Handmade Daily",
        isVeg: true,
        dietaryTags: ["vegetarian"],
        badges: ["V", "Popular"],
        isSpotlight: true,
        isAvailable: true,
        prepTimeMins: 12,
        station: "pasta",
        sortOrder: 3,
        customizations: [],
      },
    ]);

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const activationUrl = `${appUrl}/activate/${activationToken}`;
    const workspaceUrl = `${appUrl}/r/${slug}`;
    const adminUrl = `${appUrl}/admin`;

    return NextResponse.json(
      {
        success: true,
        message: `Successfully provisioned ${name} (Tenant ID: ${tenantId})`,
        manifest: {
          restaurantId: restaurant._id.toString(),
          name: restaurant.name,
          slug: restaurant.slug,
          tenantId: restaurant.tenantId,
          ownerName,
          ownerEmail,
          subscriptionPlan,
          mrr,
          tableCount: numTables,
          activationToken,
          activationUrl,
          workspaceUrl,
          adminUrl,
          tempPassword,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
