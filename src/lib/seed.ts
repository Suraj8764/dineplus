import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import {
  Restaurant,
  User,
  Table,
  MenuCategory,
  MenuItem,
  Order,
  Payment,
  RestaurantSettings,
  ServiceRequest,
} from "@/models";

let seedingPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  await connectDB();

  // 1. Ensure Super Admin Platform Owner exists
  const superAdmin = await User.findOne({ role: "super_admin" });
  if (!superAdmin) {
    const pwHash = await hashPassword("DinePlus2026!");
    await User.create({
      name: "Alex Vance",
      email: "superadmin@dineplus.app",
      passwordHash: pwHash,
      role: "super_admin",
      title: "Chief Platform Architect",
      isActive: true,
      avatarUrl: "/images/stitch/manager-avatar.jpg",
    });
  }

  // 2. Ensure Flagship Stitch Tenant: The Copper Pan Bistro exists
  let copperPan = await Restaurant.findOne({ slug: "copper-pan" });
  if (!copperPan) {
    copperPan = await seedCopperPanBistro();
  }

  // 3. Ensure Veloute and Sienna have tenantId and owner fields if seeded earlier
  await Restaurant.updateOne(
    { slug: "latelier-veloute", tenantId: { $exists: false } },
    {
      $set: {
        tenantId: "VL-2025-882",
        ownerName: "Claire Dupont",
        ownerEmail: "claire@veloute.dining",
        ownerPhone: "+1 (555) 289-4100",
        status: "active",
        subscriptionPlan: "growth",
        mrr: 199,
        tableCount: 14,
      },
    }
  );

  await Restaurant.updateOne(
    { slug: "trattoria-sienna", tenantId: { $exists: false } },
    {
      $set: {
        tenantId: "TS-2025-412",
        ownerName: "Giulia Rossi",
        ownerEmail: "giulia@sienna.dining",
        ownerPhone: "+1 (555) 412-8900",
        status: "active",
        subscriptionPlan: "starter",
        mrr: 79,
        tableCount: 10,
      },
    }
  );

  const count = await Restaurant.countDocuments();
  if (count <= 1) {
    if (!seedingPromise) {
      seedingPromise = runSeed().finally(() => {
        seedingPromise = null;
      });
    }
    await seedingPromise;
  }
}

async function seedCopperPanBistro() {
  const ownerPw = await hashPassword("CopperPan2026!");
  const cpb = await Restaurant.create({
    name: "The Copper Pan Bistro",
    slug: "copper-pan",
    tenantId: "CPB-2025-884",
    subtitle: "Contemporary Bistro & Artisanal Grill",
    branchCode: "#CPB-8910",
    monogram: "CPB",
    cuisineType: "Contemporary American & Artisanal Grill",
    address: "742 Evergreen Promenade, Bistro District",
    phone: "+1 (555) 891-2044",
    ownerName: "Jennifer Miller",
    ownerEmail: "jennifer@copperpanbistro.com",
    ownerPhone: "+1 (555) 918-2834",
    status: "active",
    subscriptionPlan: "enterprise",
    mrr: 399,
    tableCount: 24,
    currency: "USD",
    currencySymbol: "$",
    taxRate: 0.085,
    serviceChargeRate: 0.05,
    isOpen: true,
    activeServiceSession: "Dinner Service",
    heroTitle: "Woodfired Specialties & Craft Cellar",
    heroSubtitle: "Executive Chef Alexandre Duval",
    heroImageUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAR8fj9Gj2TmkVTdxE-8ajPdPZSwHQEa5DTv8Y_A0RZ8Ly62QzqdcnAJ2McyBUMvDrnrIZiDJaaFebtUj62PZSqVTXr6Y5MXq4oKgnbnYeksSgbLG_bJO_8gspba9xY_paJMkdXMmT74l4trZVjtuJxfc_yeQ0MNmKokMPFe2LxFV3i-fSiTgaCiC5ewenmYB69vrL3p0Ioulm9Kt2o_lEUUZ6IWArgM4aEcw0yBi4",
  });

  await User.create({
    restaurantId: cpb._id,
    name: "Jennifer Miller",
    email: "jennifer@copperpanbistro.com",
    passwordHash: ownerPw,
    role: "owner",
    title: "Proprietor & General Manager",
    phone: "+1 (555) 918-2834",
    isActive: true,
    avatarUrl: "/images/stitch/manager-avatar.jpg",
  });

  await RestaurantSettings.create({
    restaurantId: cpb._id,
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
    wifiSsid: "CopperPan_Guest_5G",
    wifiPasscode: "BistroCellar2026",
    enableSommelierPairings: true,
    enableDietaryFilter: true,
    enableWaiterBeacon: true,
    enableSplitBill: true,
    enableGratuity: true,
    audioChimeEnabled: true,
    defaultDarkMode: false,
  });

  // Tables
  const cpbTables = await Table.insertMany([
    {
      restaurantId: cpb._id,
      tableNumber: "01",
      label: "Main Room 1",
      zone: "Indoor Dining Hall",
      capacity: 2,
      status: "available",
      qrToken: "cpb-t01-main-b1c2d3e4f5",
      isActive: true,
      currentGuestCount: 0,
    },
    {
      restaurantId: cpb._id,
      tableNumber: "02",
      label: "Bistro Table 2",
      zone: "Indoor Dining Hall",
      capacity: 4,
      status: "occupied",
      qrToken: "cpb-t02-main-b2c3d4e5f6",
      isActive: true,
      currentGuestCount: 3,
    },
    {
      restaurantId: cpb._id,
      tableNumber: "04",
      label: "Window Booth 4",
      zone: "Indoor Dining Hall",
      capacity: 4,
      status: "occupied",
      qrToken: "cpb-t04-main-a1b2c3d4e5",
      isActive: true,
      currentGuestCount: 2,
    },
    {
      restaurantId: cpb._id,
      tableNumber: "06",
      label: "Terrace High Top 6",
      zone: "Outdoor Terrace",
      capacity: 4,
      status: "available",
      qrToken: "cpb-t06-terrace-d4e5f6g7h8",
      isActive: true,
      currentGuestCount: 0,
    },
    {
      restaurantId: cpb._id,
      tableNumber: "08",
      label: "Terrace Alcove 8",
      zone: "Outdoor Terrace",
      capacity: 6,
      status: "ready",
      qrToken: "cpb-t08-terrace-c3d4e5f6g7",
      isActive: true,
      currentGuestCount: 5,
    },
    {
      restaurantId: cpb._id,
      tableNumber: "12",
      label: "Bar Corner 12",
      zone: "Bar & High Tops",
      capacity: 2,
      status: "call_waiter",
      qrToken: "cpb-t12-bar-e5f6g7h8i9",
      isActive: true,
      currentGuestCount: 2,
    },
  ]);

  // Categories
  const catSpecials = await MenuCategory.create({
    restaurantId: cpb._id,
    name: "Chef Specials",
    slug: "chef-specials",
    subtitle: "Woodfired signatures & seasonal delicacies",
    sortOrder: 1,
    isActive: true,
  });

  const catStarters = await MenuCategory.create({
    restaurantId: cpb._id,
    name: "Starters",
    slug: "starters",
    subtitle: "Fresh crudo, artisanal salads & hot bites",
    sortOrder: 2,
    isActive: true,
  });

  const catMains = await MenuCategory.create({
    restaurantId: cpb._id,
    name: "Mains",
    slug: "mains",
    subtitle: "Prime woodfired cuts & hand-rolled pasta",
    sortOrder: 3,
    isActive: true,
  });

  const catPizza = await MenuCategory.create({
    restaurantId: cpb._id,
    name: "Woodfire Pizza",
    slug: "woodfire-pizza",
    subtitle: "48-hour fermented sourdough crust",
    sortOrder: 4,
    isActive: true,
  });

  await MenuCategory.create({
    restaurantId: cpb._id,
    name: "Desserts",
    slug: "desserts",
    subtitle: "Decadent house-made sweets",
    sortOrder: 5,
    isActive: true,
  });

  // Menu items
  const ribeyeItem = await MenuItem.create({
    restaurantId: cpb._id,
    categoryId: catMains._id,
    name: "Smoked Prime Ribeye Steak (250g)",
    slug: "smoked-prime-ribeye-steak",
    description: "Carefully seared prime cut over glowing amber embers with rosemary bone marrow butter.",
    price: 38.5,
    imageUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBmfYWvHU--Ej13iLIbqn4WPgwykd6zbv8SFbUClgYjBFRv4GmXTrZcU9AAPJAYw3OOpMuE2Lf4ocPiXh8sRz-6b7OpX-LGtOgVaZQxZ5oEYz2LQz_H-yabRgqJjX4yVQyTufQY4i9FqPctGwDYJxPzNShekBINsb8RWkAVuXuN-TzqRQ624a-c2KC8Dl_A-yHw8fXaiCiByS3Jr3VTPyefyP8BWHDH3fi8xnxrlzY",
    originBadge: "Certified Angus",
    isVeg: false,
    dietaryTags: ["gluten-free"],
    badges: ["Chef's Pick", "GF"],
    isSpotlight: true,
    isAvailable: true,
    prepTimeMins: 18,
    station: "grill",
    sortOrder: 1,
    customizations: [
      {
        id: "meat-temp",
        name: "Meat Temperature",
        required: true,
        multiSelect: false,
        options: [
          { id: "rare", label: "Rare (Cool red center)", priceDelta: 0 },
          { id: "med-rare", label: "Medium Rare (Warm pink center)", priceDelta: 0 },
          { id: "medium", label: "Medium", priceDelta: 0 },
          { id: "well-done", label: "Well Done", priceDelta: 0 },
        ],
      },
      {
        id: "steak-sauce",
        name: "Artisanal Butter & Sauce",
        required: false,
        multiSelect: true,
        options: [
          { id: "truffle-butter", label: "Black Truffle Butter", priceDelta: 4.0 },
          { id: "peppercorn", label: "Green Peppercorn Glaze", priceDelta: 3.5 },
          { id: "chimichurri", label: "Smoked Herb Chimichurri", priceDelta: 3.0 },
        ],
      },
    ],
  });

  const risottoItem = await MenuItem.create({
    restaurantId: cpb._id,
    categoryId: catSpecials._id,
    name: "Truffle & Wild Mushroom Risotto",
    slug: "truffle-wild-mushroom-risotto",
    description: "Acquerello carnaroli rice simmered with foraged morels, porcini broth, and 24-month Parmigiano-Reggiano.",
    price: 24.0,
    imageUrl: "/images/stitch/truffle-tagliolini.jpg",
    originBadge: "Piedmont, IT",
    isVeg: true,
    dietaryTags: ["vegetarian", "gluten-free"],
    badges: ["Signature", "V"],
    isSpotlight: true,
    isAvailable: true,
    prepTimeMins: 14,
    station: "pasta",
    sortOrder: 2,
    customizations: [
      {
        id: "cheese-level",
        name: "Parmesan Level",
        required: false,
        multiSelect: false,
        options: [
          { id: "standard", label: "Chef's Balanced", priceDelta: 0 },
          { id: "extra-parm", label: "Extra Aged Parmigiano (+2.00)", priceDelta: 2.0 },
        ],
      },
    ],
  });

  const burrataItem = await MenuItem.create({
    restaurantId: cpb._id,
    categoryId: catStarters._id,
    name: "Burrata Caprese Royale",
    slug: "burrata-caprese-royale",
    description: "Creamy artisanal pugliese burrata, heirloom tomatoes, 12-year balsamic glaze, and torn genovese basil.",
    price: 18.5,
    imageUrl: "/images/stitch/burrata-pugliese.jpg",
    originBadge: "Puglia, IT",
    isVeg: true,
    dietaryTags: ["vegetarian"],
    badges: ["V"],
    isSpotlight: false,
    isAvailable: true,
    prepTimeMins: 8,
    station: "cold",
    sortOrder: 3,
    customizations: [],
  });

  await MenuItem.create({
    restaurantId: cpb._id,
    categoryId: catPizza._id,
    name: "Woodfire Margherita Pizza",
    slug: "woodfire-margherita-pizza",
    description: "San Marzano D.O.P. tomato sauce, fior di latte mozzarella, fresh basil, and extra virgin olive oil.",
    price: 19.0,
    imageUrl: "/images/stitch/autumn-degustation-hero.jpg",
    originBadge: "Napoli Style",
    isVeg: true,
    dietaryTags: ["vegetarian"],
    badges: ["V"],
    isSpotlight: false,
    isAvailable: true,
    prepTimeMins: 12,
    station: "hot",
    sortOrder: 4,
    customizations: [
      {
        id: "crust-style",
        name: "Crust Style",
        required: true,
        multiSelect: false,
        options: [
          { id: "regular", label: "Classic Leopard Neapolitan", priceDelta: 0 },
          { id: "crispy", label: "Extra Crispy Woodfire", priceDelta: 0 },
        ],
      },
    ],
  });

  // Live Order #DP-8924 for Table 04
  const t04 = cpbTables.find((t) => t.tableNumber === "04");
  if (t04) {
    await Order.create({
      restaurantId: cpb._id,
      tableId: t04._id,
      tableNumber: "04",
      tableZone: "Indoor Dining Hall",
      orderNumber: "DP-8924",
      guestSessionId: "session-t04-jennifer-guest",
      guestLabel: "Smith Party (2)",
      status: "preparing",
      paymentStatus: "unpaid",
      courseBadge: "Secondi Course",
      estimatedPrepMins: 12,
      subtotal: 81.0,
      taxAmount: 6.89,
      serviceCharge: 4.05,
      tipAmount: 0,
      totalAmount: 91.94,
      items: [
        {
          menuItemId: ribeyeItem._id,
          name: ribeyeItem.name,
          imageUrl: ribeyeItem.imageUrl,
          unitPrice: 38.5,
          quantity: 1,
          selectedCustomizations: [
            {
              groupId: "meat-temp",
              groupName: "Meat Temperature",
              optionId: "med-rare",
              optionLabel: "Medium Rare (Warm pink center)",
              priceDelta: 0,
            },
            {
              groupId: "steak-sauce",
              groupName: "Artisanal Butter & Sauce",
              optionId: "truffle-butter",
              optionLabel: "Black Truffle Butter",
              priceDelta: 4.0,
            },
          ],
          addPairing: false,
          pairingPrice: 0,
          specialInstructions: "Medium rare, hot skillet sizzle",
          station: "grill",
          itemStatus: "prepping",
        },
        {
          menuItemId: risottoItem._id,
          name: risottoItem.name,
          imageUrl: risottoItem.imageUrl,
          unitPrice: 24.0,
          quantity: 1,
          selectedCustomizations: [
            {
              groupId: "cheese-level",
              groupName: "Parmesan Level",
              optionId: "extra-parm",
              optionLabel: "Extra Aged Parmigiano (+2.00)",
              priceDelta: 2.0,
            },
          ],
          addPairing: false,
          pairingPrice: 0,
          specialInstructions: "Extra hot on plating",
          station: "pasta",
          itemStatus: "prepping",
        },
        {
          menuItemId: burrataItem._id,
          name: burrataItem.name,
          imageUrl: burrataItem.imageUrl,
          unitPrice: 18.5,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "cold",
          itemStatus: "plated",
        },
      ],
    });
  }

  return cpb;
}

async function runSeed(): Promise<void> {
  const existing = await Restaurant.countDocuments();
  if (existing > 0) return;

  const veloutePasswordHash = await hashPassword("Veloute2026!");
  const siennaPasswordHash = await hashPassword("Sienna2026!");

  // =========================================================================
  // TENANT 1: L'Atelier Velouté (Exact Stitch Design Flagship Tenant)
  // =========================================================================
  const veloute = await Restaurant.create({
    name: "L'Atelier Velouté",
    slug: "latelier-veloute",
    subtitle: "Haute Cuisine & Natural Cellar",
    branchCode: "#VL-8821",
    monogram: "V",
    cuisineType: "French-Italian Fine Dining",
    address: "14 Rue de l'Atelier, Culinary District",
    phone: "+1 (555) 289-4100",
    currency: "USD",
    currencySymbol: "$",
    taxRate: 0.085,
    serviceChargeRate: 0,
    isOpen: true,
    activeServiceSession: "Dinner Service #2",
    sommelierQuote:
      "Our cellar preserves over 320 organic labels. Allow us to orchestrate vintage pairings course by course.",
    sommelierCurator: "Curated by Chef Jean-Paul",
    sommelierName: "Ask for Master Sommelier Laurent",
    heroTitle: "Autumn Degustation & Natural Cellar",
    heroSubtitle: "Chef Julien Blanc",
    heroImageUrl: "/images/stitch/autumn-degustation-hero.jpg",
  });

  await RestaurantSettings.create({
    restaurantId: veloute._id,
    themePreset: "veloute-ivory",
    primaryColor: "#C24B18",
    surfaceColor: "#FFF9ED",
    botanicalColor: "#4D7B5E",
    cardFinish: "pure-white",
    fontPairing: "playfair-jakarta",
    cardRadius: "elegant",
    photoFormat: "1-1",
    headerMode: "icon-text",
    standMaterial: "walnut",
    embedMedallion: true,
    sequentialNumbers: true,
    includeWifiPasscode: true,
    wifiSsid: "Veloute_Salon_5G",
    wifiPasscode: "Atelier1924",
    enableSommelierPairings: true,
    enableDietaryFilter: true,
    enableWaiterBeacon: true,
    enableSplitBill: true,
    enableGratuity: true,
    audioChimeEnabled: true,
    defaultDarkMode: false,
  });

  await User.create([
    {
      restaurantId: veloute._id,
      name: "Claire Delacroix",
      email: "claire@veloute.dining",
      passwordHash: veloutePasswordHash,
      role: "owner",
      title: "Maître d'Hôtel",
      avatarUrl: "/images/stitch/claire-avatar.jpg",
    },
    {
      restaurantId: veloute._id,
      name: "Chef Marco V.",
      email: "marco@veloute.dining",
      passwordHash: veloutePasswordHash,
      role: "kitchen",
      title: "Executive Sous Chef",
      station: "Station 2",
      avatarUrl: "/images/stitch/manager-avatar.jpg",
    },
    {
      restaurantId: veloute._id,
      name: "Leo Moretti",
      email: "leo@veloute.dining",
      passwordHash: veloutePasswordHash,
      role: "waiter",
      title: "Lead Floor Runner",
      station: "Station 1 (Bar & Salon)",
      avatarUrl: "/images/stitch/guest-avatar.jpg",
    },
  ]);

  const velouteTables = await Table.create([
    {
      restaurantId: veloute._id,
      tableNumber: "01",
      label: "Table 01",
      zone: "Indoor Salon",
      capacity: 2,
      status: "occupied",
      qrToken: "vl-t01-salon-a9f3e21b4c",
      currentGuestCount: 2,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "02",
      label: "Table 02",
      zone: "Cocktail Counter",
      capacity: 2,
      status: "ready",
      qrToken: "vl-t02-bar-7d8c4a12e5",
      currentGuestCount: 2,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "03",
      label: "Table 03",
      zone: "Indoor Salon",
      capacity: 2,
      status: "available",
      qrToken: "vl-t03-salon-3b91f8c2d0",
    },
    {
      restaurantId: veloute._id,
      tableNumber: "04",
      label: "Table 04",
      zone: "Patio Terrace",
      capacity: 4,
      status: "order_new",
      qrToken: "vl-t04-patio-5e1a7c93b2",
      currentGuestCount: 4,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "05",
      label: "Table 05",
      zone: "Patio Terrace",
      capacity: 4,
      status: "available",
      qrToken: "vl-t05-patio-8c2d9f41a7",
    },
    {
      restaurantId: veloute._id,
      tableNumber: "06",
      label: "Table 06",
      zone: "Indoor Salon",
      capacity: 4,
      status: "occupied",
      qrToken: "vl-t06-salon-6a4b1e82f9",
      currentGuestCount: 3,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "07",
      label: "Table 07",
      zone: "Terrace Salon",
      capacity: 4,
      status: "call_waiter",
      qrToken: "vl-t07-terrace-9f0c2d54e1",
      currentGuestCount: 4,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "08",
      label: "Table 08",
      zone: "Main Dining",
      capacity: 4,
      status: "occupied",
      qrToken: "vl-t08-main-2c7e8b19d4",
      currentGuestCount: 4,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "09",
      label: "Table 09",
      zone: "Main Dining",
      capacity: 6,
      status: "preparing",
      qrToken: "vl-t09-main-4d5a6c78e0",
      currentGuestCount: 5,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "10",
      label: "Table 10",
      zone: "Main Dining",
      capacity: 6,
      status: "available",
      qrToken: "vl-t10-main-1b3e5f79a2",
    },
    {
      restaurantId: veloute._id,
      tableNumber: "11",
      label: "Table 11",
      zone: "Indoor Salon",
      capacity: 2,
      status: "occupied",
      qrToken: "vl-t11-salon-0e2c4a68b1",
      currentGuestCount: 2,
    },
    {
      restaurantId: veloute._id,
      tableNumber: "12",
      label: "Table 12",
      zone: "Indoor Salon",
      capacity: 4,
      status: "dirty",
      qrToken: "vl-t12-salon-7f9d1b35c8",
    },
    {
      restaurantId: veloute._id,
      tableNumber: "14",
      label: "Table 14",
      zone: "Indoor Salon",
      capacity: 4,
      status: "order_new",
      qrToken: "vl-t14-salon-c4e8a2f6b9",
      currentGuestCount: 2,
    },
  ]);

  const catTasting = await MenuCategory.create({
    restaurantId: veloute._id,
    name: "Chef's Tasting",
    slug: "chefs-tasting",
    subtitle: "Iconic seasonal creations from our atelier",
    sortOrder: 1,
  });
  const catAntipasti = await MenuCategory.create({
    restaurantId: veloute._id,
    name: "Antipasti & Starters",
    slug: "antipasti",
    subtitle: "Lighter overtures to awaken the palate",
    sortOrder: 2,
  });
  const catPasta = await MenuCategory.create({
    restaurantId: veloute._id,
    name: "Primi & Handmade Pasta",
    slug: "handmade-pasta",
    subtitle: "Extruded & hand-folded daily in our open atelier",
    sortOrder: 3,
  });
  const catMains = await MenuCategory.create({
    restaurantId: veloute._id,
    name: "Secondi & Wood-Fired Mains",
    slug: "wood-fired-mains",
    subtitle: "Ember-grilled cuts and coastal seafood",
    sortOrder: 4,
  });
  const catCellar = await MenuCategory.create({
    restaurantId: veloute._id,
    name: "Cellar Reserve",
    slug: "cellar-reserve",
    subtitle: "Organic vintages, aperitifs & mineral waters",
    sortOrder: 5,
  });
  const catDolci = await MenuCategory.create({
    restaurantId: veloute._id,
    name: "Dolci",
    slug: "dolci",
    subtitle: "Artisanal finales and patisserie",
    sortOrder: 6,
  });

  const dishes = await MenuItem.create([
    {
      restaurantId: veloute._id,
      categoryId: catTasting._id,
      name: "Truffle Tagliolini al Burro",
      slug: "truffle-tagliolini-al-burro",
      description:
        "Artisanal 40-yolk hand-cut tagliolini, 24-month aged Parmigiano Reggiano, Normandy mountain cultured butter, hand-shaved fresh Umbrian black winter truffle tableside.",
      price: 34.0,
      imageUrl: "/images/stitch/truffle-tagliolini.jpg",
      originBadge: "Umbria, IT",
      isVeg: true,
      dietaryTags: ["vegetarian", "organic"],
      badges: ["Signature Dish", "Vegetarian"],
      highlightNote: "Chef's Spotlight",
      pairingNote: "Barolo Riserva 2018",
      pairingPrice: 24,
      isSpotlight: true,
      isAvailable: true,
      prepTimeMins: 14,
      station: "pasta",
      sortOrder: 1,
      customizations: [
        {
          id: "truffle-shaving",
          name: "Black Winter Truffle Portion",
          required: true,
          multiSelect: false,
          options: [
            { id: "classic", label: "Standard Tableside Shave (4g)", priceDelta: 0 },
            { id: "generous", label: "Extra Reserve Truffle (+4g)", priceDelta: 14 },
          ],
        },
        {
          id: "dietary-prep",
          name: "Atelier Preparation",
          required: false,
          multiSelect: true,
          options: [
            { id: "no-garlic", label: "Strictly No Garlic", priceDelta: 0 },
            { id: "gf-pasta", label: "Gluten-Free Buckwheat Dough", priceDelta: 4 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catTasting._id,
      name: "Coquilles Saint-Jacques",
      slug: "coquilles-saint-jacques",
      description:
        "Pan-roasted Brittany scallops, sunchoke mousseline, imperial caviar froth, and cold-pressed emerald chive oil.",
      price: 36.0,
      imageUrl: "/images/stitch/coquilles-scallops.jpg",
      originBadge: "Brittany, FR",
      isVeg: false,
      dietaryTags: ["gluten-free", "nut-free"],
      badges: ["GF", "Local Catch"],
      highlightNote: "Gluten-Free",
      pairingNote: "Meursault Premier Cru '21",
      pairingPrice: 18,
      isSpotlight: false,
      isAvailable: true,
      prepTimeMins: 12,
      station: "hot",
      sortOrder: 2,
      customizations: [
        {
          id: "caviar-boost",
          name: "Imperial Caviar Supplement",
          required: false,
          multiSelect: false,
          options: [
            { id: "standard", label: "Included Caviar Froth", priceDelta: 0 },
            { id: "osetra", label: "Add 10g Royal Osetra Caviar", priceDelta: 28 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catAntipasti._id,
      name: "Burrata Pugliese con Fichi",
      slug: "burrata-pugliese-con-fichi",
      description:
        "Creamy heirloom burrata, roasted mission figs, 15-year aged balsamic glaze, lightly toasted Bronte pistachio.",
      price: 22.0,
      imageUrl: "/images/stitch/burrata-pugliese.jpg",
      originBadge: "Puglia, IT",
      isVeg: true,
      dietaryTags: ["vegetarian", "gluten-free", "organic"],
      badges: ["V", "GF"],
      highlightNote: "Nut-free on request",
      pairingNote: "Franciacorta Satèn Brut",
      pairingPrice: 16,
      isAvailable: true,
      prepTimeMins: 8,
      station: "cold",
      sortOrder: 1,
      customizations: [
        {
          id: "nut-preference",
          name: "Pistachio Garnish",
          required: true,
          multiSelect: false,
          options: [
            { id: "with-pistachio", label: "Toasted Bronte Pistachio", priceDelta: 0 },
            { id: "nut-free", label: "Omit Pistachios (Nut-Free)", priceDelta: 0 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catAntipasti._id,
      name: "Carpaccio di Manzo Wagyu",
      slug: "carpaccio-di-manzo-wagyu",
      description:
        "Ultra-thinly sliced A5 Wagyu, caper emulsion, wild foraged rocket, crispy shallots, cold-pressed Ligurian olive oil.",
      price: 26.0,
      imageUrl: "/images/stitch/wagyu-carpaccio.jpg",
      originBadge: "Kagoshima, JP",
      isVeg: false,
      dietaryTags: ["gluten-free", "nut-free"],
      badges: ["GF"],
      highlightNote: "Gluten-Free",
      pairingNote: "Nebbiolo d'Alba 2020",
      pairingPrice: 17,
      isAvailable: true,
      prepTimeMins: 7,
      station: "cold",
      sortOrder: 2,
      customizations: [
        {
          id: "wagyu-finish",
          name: "Tableside Finish",
          required: false,
          multiSelect: true,
          options: [
            { id: "parmigiano", label: "36-Mo Aged Parmigiano Shavings", priceDelta: 0 },
            { id: "truffle-oil", label: "White Alba Truffle Essence", priceDelta: 6 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catPasta._id,
      name: "Agnolotti del Plin",
      slug: "agnolotti-del-plin",
      description:
        "Roasted milk-fed veal and heritage pork filling, cultured butter sage emulsion, 48-hour pan reduction.",
      price: 31.0,
      imageUrl: "/images/stitch/agnolotti-del-plin.jpg",
      originBadge: "Piedmont, IT",
      isVeg: false,
      dietaryTags: ["nut-free"],
      badges: ["Piedmont Classic"],
      highlightNote: "Piedmont Classic",
      pairingNote: "Barbaresco DOCG 2019",
      pairingPrice: 21,
      isAvailable: true,
      prepTimeMins: 13,
      station: "pasta",
      sortOrder: 1,
      customizations: [
        {
          id: "portion",
          name: "Course Format",
          required: true,
          multiSelect: false,
          options: [
            { id: "primi", label: "Primi Course (Standard)", priceDelta: 0 },
            { id: "secondi-size", label: "Main Portion (+50%)", priceDelta: 12 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catPasta._id,
      name: "Spaghetti ai Ricci di Mare",
      slug: "spaghetti-ai-ricci-di-mare",
      description:
        "Fresh Mediterranean sea urchin, cured Sardinian bottarga di muggine, sun-ripened Amalfi lemon zest, chili thread.",
      price: 38.0,
      imageUrl: "/images/stitch/spaghetti-ricci.jpg",
      originBadge: "Amalfi, IT",
      isVeg: false,
      dietaryTags: ["nut-free"],
      badges: ["Cellar Pairing Recommended"],
      highlightNote: "Cellar Pairing Recommended",
      pairingNote: "Etna Bianco Superiore '21",
      pairingPrice: 19,
      isAvailable: true,
      prepTimeMins: 15,
      station: "pasta",
      sortOrder: 2,
      customizations: [
        {
          id: "spice-level",
          name: "Calabrian Chili Balance",
          required: true,
          multiSelect: false,
          options: [
            { id: "delicate", label: "Delicate Chili Thread", priceDelta: 0 },
            { id: "vibrant", label: "Warm Coastal Heat", priceDelta: 0 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catMains._id,
      name: "Bistecca alla Fiorentina",
      slug: "bistecca-alla-fiorentina",
      description:
        "45-day dry-aged bone-in ribeye, smoked tableside over Tuscan rosemary charcoal, finished with Maldon crystal salt.",
      price: 68.0,
      imageUrl: "/images/stitch/bistecca-fiorentina.jpg",
      originBadge: "Tuscany, IT",
      isVeg: false,
      dietaryTags: ["gluten-free", "nut-free"],
      badges: ["GF", "Wood-Fired"],
      highlightNote: "Serves 1-2 Guests",
      pairingNote: "Chianti Classico Riserva 2018",
      pairingPrice: 28,
      isAvailable: true,
      prepTimeMins: 22,
      station: "grill",
      sortOrder: 1,
      customizations: [
        {
          id: "doneness",
          name: "Ember Doneness",
          required: true,
          multiSelect: false,
          options: [
            { id: "rare", label: "Bleu / Rare (Chef Traditional)", priceDelta: 0 },
            { id: "med-rare", label: "Medium-Rare", priceDelta: 0 },
            { id: "medium", label: "Medium", priceDelta: 0 },
          ],
        },
        {
          id: "accompaniment",
          name: "Jus & Table Side",
          required: false,
          multiSelect: true,
          options: [
            { id: "shallot-jus", label: "Roasted Shallot Jus", priceDelta: 0 },
            { id: "truffle-fries", label: "Hand-Cut Truffle Fries & Aioli", priceDelta: 12 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catMains._id,
      name: "Branzino in Crosta di Sale",
      slug: "branzino-in-crosta-di-sale",
      description:
        "Wild Mediterranean sea bass baked in Sicilian sea salt, served with sautéed baby Roman artichokes & herb salsa verde.",
      price: 42.0,
      imageUrl: "/images/stitch/branzino-sale.jpg",
      originBadge: "Sicily, IT",
      isVeg: false,
      dietaryTags: ["gluten-free", "nut-free", "organic"],
      badges: ["GF"],
      highlightNote: "Gluten-Free",
      pairingNote: "Vermentino di Gallura '22",
      pairingPrice: 17,
      isAvailable: true,
      prepTimeMins: 19,
      station: "hot",
      sortOrder: 2,
      customizations: [
        {
          id: "service-style",
          name: "Tableside Filleting",
          required: true,
          multiSelect: false,
          options: [
            { id: "tableside", label: "Filleted Tableside by Captain", priceDelta: 0 },
            { id: "kitchen", label: "Pre-Filleted in Kitchen", priceDelta: 0 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catMains._id,
      name: "Canard Apicius Rôti",
      slug: "canard-apicius-roti",
      description:
        "Challandais duck breast glazed with spiced blossom honey, autumn chanterelles, and blood orange reduction.",
      price: 46.0,
      imageUrl: "/images/stitch/canard-apicius.jpg",
      originBadge: "Loire, FR",
      isVeg: false,
      dietaryTags: ["nut-free", "gluten-free"],
      badges: ["NF", "House Specialty"],
      highlightNote: "House Specialty",
      pairingNote: "Gevrey-Chambertin '19",
      pairingPrice: 22,
      isAvailable: true,
      prepTimeMins: 18,
      station: "grill",
      sortOrder: 3,
      customizations: [],
    },
    {
      restaurantId: veloute._id,
      categoryId: catCellar._id,
      name: "Chianti Classico Riserva 2018",
      slug: "chianti-classico-riserva-2018",
      description:
        "Organic Sangiovese aged 24 months in Slavonian oak. Notes of wild cherry, dried violet, and warm cedar.",
      price: 85.0,
      imageUrl: "/images/stitch/autumn-degustation-hero.jpg",
      originBadge: "Bottle 750ml",
      isVeg: true,
      dietaryTags: ["vegetarian", "gluten-free", "nut-free", "organic"],
      badges: ["V", "GF", "Organic"],
      highlightNote: "Sommelier Reserve",
      isAvailable: true,
      prepTimeMins: 3,
      station: "bar",
      sortOrder: 1,
      customizations: [
        {
          id: "decant",
          name: "Cellar Service",
          required: true,
          multiSelect: false,
          options: [
            { id: "decant-yes", label: "Decant at Table", priceDelta: 0 },
            { id: "glass-pour", label: "Pour Directly from Bottle", priceDelta: 0 },
          ],
        },
      ],
    },
    {
      restaurantId: veloute._id,
      categoryId: catCellar._id,
      name: "San Pellegrino Sparkling 750ml",
      slug: "san-pellegrino-sparkling-750ml",
      description:
        "Chilled Italian alpine sparkling mineral water served in crystal stemware with fresh Amalfi lemon peel.",
      price: 8.0,
      imageUrl: "/images/stitch/burrata-pugliese.jpg",
      originBadge: "Bergamo, IT",
      isVeg: true,
      dietaryTags: ["vegetarian", "gluten-free", "nut-free", "organic"],
      badges: ["V", "GF"],
      highlightNote: "Served Chilled",
      isAvailable: true,
      prepTimeMins: 2,
      station: "bar",
      sortOrder: 2,
      customizations: [],
    },
    {
      restaurantId: veloute._id,
      categoryId: catDolci._id,
      name: "Tiramisù dell'Atelier",
      slug: "tiramisu-dell-atelier",
      description:
        "Whipped mascarpone sabayon, single-origin Ethiopian espresso savoiardi, Valrhona 70% dark cacao dusting.",
      price: 18.0,
      imageUrl: "/images/stitch/agnolotti-del-plin.jpg",
      originBadge: "Veneto, IT",
      isVeg: true,
      dietaryTags: ["vegetarian"],
      badges: ["V"],
      highlightNote: "Prepared Fresh",
      pairingNote: "Passito di Pantelleria",
      pairingPrice: 15,
      isAvailable: true,
      prepTimeMins: 6,
      station: "pastry",
      sortOrder: 1,
      customizations: [],
    },
  ]);

  const table14 = velouteTables.find((t) => t.tableNumber === "14")!;
  const table04 = velouteTables.find((t) => t.tableNumber === "04")!;
  const table09 = velouteTables.find((t) => t.tableNumber === "09")!;
  const table02 = velouteTables.find((t) => t.tableNumber === "02")!;
  const table07 = velouteTables.find((t) => t.tableNumber === "07")!;
  const table12 = velouteTables.find((t) => t.tableNumber === "12")!;
  const table01 = velouteTables.find((t) => t.tableNumber === "01")!;

  const dishTruffle = dishes.find((d) => d.slug === "truffle-tagliolini-al-burro")!;
  const dishBurrata = dishes.find((d) => d.slug === "burrata-pugliese-con-fichi")!;
  const dishWater = dishes.find((d) => d.slug === "san-pellegrino-sparkling-750ml")!;
  const dishBistecca = dishes.find((d) => d.slug === "bistecca-alla-fiorentina")!;
  const dishWine = dishes.find((d) => d.slug === "chianti-classico-riserva-2018")!;
  const dishAgnolotti = dishes.find((d) => d.slug === "agnolotti-del-plin")!;
  const dishBranzino = dishes.find((d) => d.slug === "branzino-in-crosta-di-sale")!;
  const dishWagyu = dishes.find((d) => d.slug === "carpaccio-di-manzo-wagyu")!;
  const dishScallops = dishes.find((d) => d.slug === "coquilles-saint-jacques")!;

  const now = Date.now();
  const minAgo = (m: number) => new Date(now - m * 60 * 1000);

  // Live Orders matching the Stitch Admin Floor Dashboard
  await Order.create([
    {
      restaurantId: veloute._id,
      tableId: table14._id,
      tableNumber: "14",
      tableZone: "Indoor Salon",
      orderNumber: "#ORD-2891",
      guestSessionId: "seed-guest-t14",
      guestLabel: "Verified Seated",
      courseBadge: "Chef's Signature Course",
      items: [
        {
          menuItemId: dishTruffle._id,
          name: dishTruffle.name,
          imageUrl: dishTruffle.imageUrl,
          unitPrice: 34.0,
          quantity: 1,
          selectedCustomizations: [
            {
              groupId: "truffle-shaving",
              groupName: "Black Winter Truffle Portion",
              optionId: "classic",
              optionLabel: "Standard Tableside Shave (4g)",
              priceDelta: 0,
            },
          ],
          addPairing: false,
          pairingPrice: 0,
          specialInstructions: "Extra shaved truffle, strictly no garlic",
          station: "pasta",
          itemStatus: "queued",
        },
        {
          menuItemId: dishBurrata._id,
          name: dishBurrata.name,
          imageUrl: dishBurrata.imageUrl,
          unitPrice: 22.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "cold",
          itemStatus: "queued",
        },
        {
          menuItemId: dishWater._id,
          name: dishWater.name,
          imageUrl: dishWater.imageUrl,
          unitPrice: 8.0,
          quantity: 2,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "bar",
          itemStatus: "queued",
        },
      ],
      subtotal: 72.0,
      taxAmount: 6.12,
      serviceCharge: 0,
      tipAmount: 0,
      totalAmount: 78.12,
      status: "pending",
      paymentStatus: "unpaid",
      estimatedPrepMins: 14,
      createdAt: minAgo(2),
    },
    {
      restaurantId: veloute._id,
      tableId: table04._id,
      tableNumber: "04",
      tableZone: "Patio Terrace",
      orderNumber: "#ORD-2890",
      guestSessionId: "seed-guest-t04",
      guestLabel: "VIP Host Guest",
      courseBadge: "Cellar & Grill Course",
      items: [
        {
          menuItemId: dishBistecca._id,
          name: "Bistecca alla Fiorentina (800g)",
          imageUrl: "/images/stitch/admin-bistecca-strip.jpg",
          unitPrice: 68.0,
          quantity: 2,
          selectedCustomizations: [
            {
              groupId: "doneness",
              groupName: "Ember Doneness",
              optionId: "med-rare",
              optionLabel: "Medium-Rare • Roasted shallot jus",
              priceDelta: 0,
            },
          ],
          addPairing: false,
          pairingPrice: 0,
          station: "grill",
          itemStatus: "queued",
        },
        {
          menuItemId: dishWine._id,
          name: dishWine.name,
          imageUrl: dishWine.imageUrl,
          unitPrice: 85.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          specialInstructions: "Sommelier Pairing Selection",
          station: "bar",
          itemStatus: "queued",
        },
      ],
      subtotal: 221.0,
      taxAmount: 18.79,
      serviceCharge: 0,
      tipAmount: 0,
      totalAmount: 239.79,
      status: "pending",
      paymentStatus: "unpaid",
      estimatedPrepMins: 22,
      createdAt: minAgo(4),
    },
    {
      restaurantId: veloute._id,
      tableId: table09._id,
      tableNumber: "09",
      tableZone: "Main Dining",
      orderNumber: "#ORD-2887",
      guestSessionId: "seed-guest-t09",
      guestLabel: "Verified Seated",
      courseBadge: "Tasting Progression",
      items: [
        {
          menuItemId: dishAgnolotti._id,
          name: "Agnolotti del Plin con Sugo",
          imageUrl: dishAgnolotti.imageUrl,
          unitPrice: 31.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "pasta",
          itemStatus: "plated",
        },
        {
          menuItemId: dishBranzino._id,
          name: dishBranzino.name,
          imageUrl: dishBranzino.imageUrl,
          unitPrice: 42.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "hot",
          itemStatus: "prepping",
        },
        {
          menuItemId: dishWagyu._id,
          name: dishWagyu.name,
          imageUrl: dishWagyu.imageUrl,
          unitPrice: 26.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "cold",
          itemStatus: "done",
        },
      ],
      subtotal: 99.0,
      taxAmount: 8.42,
      serviceCharge: 0,
      tipAmount: 0,
      totalAmount: 107.42,
      status: "preparing",
      paymentStatus: "unpaid",
      assignedChef: "Chef Marco V. (Station 2)",
      estimatedPrepMins: 15,
      acceptedAt: minAgo(11),
      preparingAt: minAgo(10),
      createdAt: minAgo(12),
    },
    {
      restaurantId: veloute._id,
      tableId: table02._id,
      tableNumber: "02",
      tableZone: "Cocktail Counter",
      orderNumber: "#ORD-2884",
      guestSessionId: "seed-guest-t02",
      guestLabel: "Expediter Tray #04",
      courseBadge: "Bar & Small Plates",
      items: [
        {
          menuItemId: dishScallops._id,
          name: dishScallops.name,
          imageUrl: dishScallops.imageUrl,
          unitPrice: 36.0,
          quantity: 2,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "hot",
          itemStatus: "done",
        },
        {
          menuItemId: dishWater._id,
          name: dishWater.name,
          imageUrl: dishWater.imageUrl,
          unitPrice: 8.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "bar",
          itemStatus: "done",
        },
      ],
      subtotal: 80.0,
      taxAmount: 6.8,
      serviceCharge: 0,
      tipAmount: 0,
      totalAmount: 86.8,
      status: "ready",
      paymentStatus: "unpaid",
      assignedChef: "Chef Marco V. (Station 2)",
      assignedRunner: "Runner: Leo M.",
      estimatedPrepMins: 12,
      acceptedAt: minAgo(15),
      preparingAt: minAgo(13),
      readyAt: minAgo(1),
      createdAt: minAgo(16),
    },
    {
      restaurantId: veloute._id,
      tableId: table01._id,
      tableNumber: "01",
      tableZone: "Indoor Salon",
      orderNumber: "#ORD-2881",
      guestSessionId: "seed-guest-t01",
      guestLabel: "Verified Seated",
      courseBadge: "Early Seating",
      items: [
        {
          menuItemId: dishTruffle._id,
          name: dishTruffle.name,
          imageUrl: dishTruffle.imageUrl,
          unitPrice: 34.0,
          quantity: 2,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "pasta",
          itemStatus: "done",
        },
        {
          menuItemId: dishBranzino._id,
          name: dishBranzino.name,
          imageUrl: dishBranzino.imageUrl,
          unitPrice: 42.0,
          quantity: 1,
          selectedCustomizations: [],
          addPairing: false,
          pairingPrice: 0,
          station: "hot",
          itemStatus: "done",
        },
      ],
      subtotal: 110.0,
      taxAmount: 9.35,
      serviceCharge: 0,
      tipAmount: 18.0,
      totalAmount: 137.35,
      status: "completed",
      paymentStatus: "paid",
      assignedChef: "Chef Marco V.",
      assignedRunner: "Leo M.",
      estimatedPrepMins: 14,
      acceptedAt: minAgo(58),
      preparingAt: minAgo(55),
      readyAt: minAgo(44),
      servedAt: minAgo(41),
      completedAt: minAgo(18),
      createdAt: minAgo(60),
    },
  ]);

  await Payment.create({
    restaurantId: veloute._id,
    tableId: table01._id,
    tableNumber: "01",
    orderIds: [],
    subtotal: 110.0,
    taxAmount: 9.35,
    tipAmount: 18.0,
    totalAmount: 137.35,
    method: "card_terminal",
    status: "completed",
    splitCount: 1,
    transactionRef: "TXN-VL-2881",
    paidAt: minAgo(18),
  });

  await ServiceRequest.create([
    {
      restaurantId: veloute._id,
      tableId: table07._id,
      tableNumber: "07",
      tableZone: "Terrace Salon",
      type: "waiter",
      note: "Table 07 • Terrace Salon requested Waiter & Still mineral water refill",
      status: "active",
      createdAt: minAgo(2),
    },
    {
      restaurantId: veloute._id,
      tableId: table12._id,
      tableNumber: "12",
      tableZone: "Indoor Salon",
      type: "turnover_clean",
      note: "Party of 4 departed, table reset required",
      status: "active",
      createdAt: minAgo(6),
    },
    {
      restaurantId: veloute._id,
      tableId: table14._id,
      tableNumber: "14",
      tableZone: "Indoor Salon",
      type: "bill",
      note: "Patron requested printed check & card terminal",
      status: "active",
      createdAt: minAgo(1),
    },
  ]);

  // =========================================================================
  // TENANT 2: Trattoria Sienna (Multi-Tenant Isolation Verification Tenant)
  // =========================================================================
  const sienna = await Restaurant.create({
    name: "Trattoria Sienna",
    slug: "trattoria-sienna",
    subtitle: "Wood-Fired Tuscan Osteria",
    branchCode: "#TS-4410",
    monogram: "S",
    cuisineType: "Rustic Tuscan Trattoria",
    address: "88 Piazza Nuova, Heritage Quarter",
    phone: "+1 (555) 412-8900",
    currency: "USD",
    currencySymbol: "$",
    taxRate: 0.08,
    serviceChargeRate: 0,
    isOpen: true,
    activeServiceSession: "Evening Osteria Service",
    sommelierQuote:
      "Hand-picked Tuscan Sangiovese and coastal Vermentino poured straight from our stone cellar.",
    sommelierCurator: "Curated by Nonna Giulia",
    sommelierName: "Ask for Sommelier Matteo",
    heroTitle: "Wood-Fired Tuscan Classics",
    heroSubtitle: "Chef Giulia Conti",
    heroImageUrl: "/images/stitch/bistecca-fiorentina.jpg",
  });

  await RestaurantSettings.create({
    restaurantId: sienna._id,
    themePreset: "tuscan-clay",
    primaryColor: "#BD4B2A",
    surfaceColor: "#FAF3EC",
    botanicalColor: "#526B4E",
    cardFinish: "subtle-cream",
    fontPairing: "playfair-jakarta",
    cardRadius: "elegant",
    photoFormat: "1-1",
    headerMode: "icon-text",
    standMaterial: "brass",
    embedMedallion: true,
    sequentialNumbers: true,
    includeWifiPasscode: false,
    wifiSsid: "Sienna_Guest",
    wifiPasscode: "Toscana26",
    enableSommelierPairings: true,
    enableDietaryFilter: true,
    enableWaiterBeacon: true,
    enableSplitBill: true,
    enableGratuity: true,
    audioChimeEnabled: true,
    defaultDarkMode: false,
  });

  await User.create({
    restaurantId: sienna._id,
    name: "Giulia Conti",
    email: "giulia@sienna.dining",
    passwordHash: siennaPasswordHash,
    role: "owner",
    title: "Owner & Chef",
    avatarUrl: "/images/stitch/manager-avatar.jpg",
  });

  await Table.create([
    {
      restaurantId: sienna._id,
      tableNumber: "01",
      label: "Table 01",
      zone: "Courtyard Pergola",
      capacity: 4,
      status: "available",
      qrToken: "ts-t01-courtyard-11aa22bb",
    },
    {
      restaurantId: sienna._id,
      tableNumber: "05",
      label: "Table 05",
      zone: "Hearth Room",
      capacity: 4,
      status: "available",
      qrToken: "ts-t05-hearth-55cc66dd",
    },
  ]);

  const siennaCat = await MenuCategory.create({
    restaurantId: sienna._id,
    name: "Osteria Classics",
    slug: "osteria-classics",
    subtitle: "Prepared over oak embers",
    sortOrder: 1,
  });

  await MenuItem.create([
    {
      restaurantId: sienna._id,
      categoryId: siennaCat._id,
      name: "Pici al Tartufo Nero",
      slug: "pici-al-tartufo-nero",
      description: "Thick hand-rolled Tuscan pici pasta with black truffle butter and pecorino.",
      price: 26.0,
      imageUrl: "/images/stitch/truffle-tagliolini.jpg",
      originBadge: "Siena, IT",
      isVeg: true,
      dietaryTags: ["vegetarian"],
      badges: ["V", "Tuscan"],
      isSpotlight: true,
      isAvailable: true,
      prepTimeMins: 14,
      station: "pasta",
      sortOrder: 1,
      customizations: [],
    },
    {
      restaurantId: sienna._id,
      categoryId: siennaCat._id,
      name: "Tagliata di Manzo",
      slug: "tagliata-di-manzo",
      description: "Sliced charred Tuscan beef over wild arugula and aged balsamic.",
      price: 44.0,
      imageUrl: "/images/stitch/bistecca-fiorentina.jpg",
      originBadge: "Tuscany, IT",
      isVeg: false,
      dietaryTags: ["gluten-free"],
      badges: ["GF"],
      isSpotlight: false,
      isAvailable: true,
      prepTimeMins: 18,
      station: "grill",
      sortOrder: 2,
      customizations: [],
    },
  ]);
}
