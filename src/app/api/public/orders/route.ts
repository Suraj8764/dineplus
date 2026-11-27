import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/data";
import type { OrderItem, SelectedCustomization } from "@/data/schema";
import { getTenantDbFromVerifiedSession } from "@/lib/tenant-db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { emitOrderPlaced, emitTableUpdated } from "@/lib/realtime";
import { placeOrderSchema } from "@/lib/validation";

const UNAVAILABLE_STATUSES: readonly string[] = ["suspended", "inactive"];

export async function GET(req: NextRequest) {
  try {
    await enforceRateLimit(req, "publicRead");

    const { searchParams } = new URL(req.url);
    const restaurantSlug = searchParams.get("restaurantSlug");
    const tableToken = searchParams.get("tableToken");

    if (!restaurantSlug || !tableToken) {
      return NextResponse.json(
        { error: "restaurantSlug and tableToken are required" },
        { status: 400 }
      );
    }

    const store = await getStore();
    const restaurant = await store.restaurants.findOne({
      slug: restaurantSlug.toLowerCase(),
    });
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }
    if (UNAVAILABLE_STATUSES.includes(restaurant.status)) {
      return NextResponse.json(
        { error: "This restaurant is temporarily unavailable" },
        { status: 503 }
      );
    }

    const db = await getTenantDbFromVerifiedSession(restaurant._id);
    const table = await db.tables.findOne({
      qrToken: tableToken,
      isActive: true,
    });
    if (!table) {
      return NextResponse.json(
        { error: "Invalid table token" },
        { status: 403 }
      );
    }

    const [orders, serviceRequests] = await Promise.all([
      db.orders.find(
        { tableId: table._id },
        { sort: { createdAt: -1 }, limit: 30 }
      ),
      db.serviceRequests.find(
        { tableId: table._id, status: { $ne: "resolved" } },
        { sort: { createdAt: -1 } }
      ),
    ]);

    return NextResponse.json({
      orders,
      serviceRequests,
      tableStatus: table.status,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = placeOrderSchema.parse(body);

    await enforceRateLimit(req, "orderPlace", parsed.tableToken);

    const store = await getStore();
    const restaurant = await store.restaurants.findOne({
      slug: parsed.restaurantSlug.toLowerCase(),
    });
    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found" },
        { status: 404 }
      );
    }
    if (UNAVAILABLE_STATUSES.includes(restaurant.status)) {
      return NextResponse.json(
        { error: "This restaurant is temporarily unavailable" },
        { status: 503 }
      );
    }
    if (!restaurant.isOpen) {
      return NextResponse.json(
        { error: "Restaurant is currently paused for new orders" },
        { status: 400 }
      );
    }

    const db = await getTenantDbFromVerifiedSession(restaurant._id);
    const table = await db.tables.findOne({
      qrToken: parsed.tableToken,
      isActive: true,
    });
    if (!table) {
      return NextResponse.json(
        { error: "Invalid or unauthorized QR table token" },
        { status: 403 }
      );
    }

    const menuItemIds = parsed.items.map((item) => item.menuItemId);
    const dbMenuItems = await db.menuItems.find({
      _id: { $in: menuItemIds },
    });

    const itemMap = new Map(dbMenuItems.map((m) => [m._id, m]));

    const builtItems: OrderItem[] = [];
    let subtotal = 0;
    let maxPrepTime = 10;

    for (const reqItem of parsed.items) {
      const dbItem = itemMap.get(reqItem.menuItemId);
      if (!dbItem) {
        return NextResponse.json(
          { error: `Menu item ${reqItem.menuItemId} does not belong to this restaurant` },
          { status: 400 }
        );
      }
      if (!dbItem.isAvailable) {
        return NextResponse.json(
          { error: `"${dbItem.name}" is currently sold out` },
          { status: 400 }
        );
      }

      const verifiedCustomizations: SelectedCustomization[] = [];
      let customizationDelta = 0;

      for (const sel of reqItem.selectedCustomizations) {
        const group = dbItem.customizations.find((g) => g.id === sel.groupId);
        if (!group) continue;
        const opt = group.options.find((o) => o.id === sel.optionId);
        if (!opt) continue;
        verifiedCustomizations.push({
          groupId: group.id,
          groupName: group.name,
          optionId: opt.id,
          optionLabel: opt.label,
          priceDelta: opt.priceDelta,
        });
        customizationDelta += opt.priceDelta;
      }

      // Check required customization groups
      for (const group of dbItem.customizations) {
        if (group.required) {
          const hasSelection = verifiedCustomizations.some(
            (s) => s.groupId === group.id
          );
          if (!hasSelection && group.options.length > 0) {
            const fallbackOpt = group.options[0];
            verifiedCustomizations.push({
              groupId: group.id,
              groupName: group.name,
              optionId: fallbackOpt.id,
              optionLabel: fallbackOpt.label,
              priceDelta: fallbackOpt.priceDelta,
            });
            customizationDelta += fallbackOpt.priceDelta;
          }
        }
      }

      const pairingPrice =
        reqItem.addPairing && dbItem.pairingPrice ? dbItem.pairingPrice : 0;
      const effectiveUnitPrice = roundCurrency(
        dbItem.price + customizationDelta + pairingPrice
      );

      subtotal = roundCurrency(subtotal + effectiveUnitPrice * reqItem.quantity);
      if (dbItem.prepTimeMins > maxPrepTime) {
        maxPrepTime = dbItem.prepTimeMins;
      }

      builtItems.push({
        menuItemId: dbItem._id,
        name: dbItem.name,
        imageUrl: dbItem.imageUrl,
        unitPrice: effectiveUnitPrice,
        quantity: reqItem.quantity,
        selectedCustomizations: verifiedCustomizations,
        addPairing: Boolean(reqItem.addPairing && dbItem.pairingPrice),
        pairingNote:
          reqItem.addPairing && dbItem.pairingNote
            ? dbItem.pairingNote
            : undefined,
        pairingPrice,
        specialInstructions: reqItem.specialInstructions?.trim() || undefined,
        station: dbItem.station,
        itemStatus: "queued",
      });
    }

    const taxAmount = roundCurrency(subtotal * restaurant.taxRate);
    const serviceCharge = roundCurrency(subtotal * restaurant.serviceChargeRate);
    const tipAmount = parsed.tipPercent
      ? roundCurrency(subtotal * (parsed.tipPercent / 100))
      : 0;
    const totalAmount = roundCurrency(
      subtotal + taxAmount + serviceCharge + tipAmount
    );

    const existingCount = await db.orders.count();
    const orderNumber = `#ORD-${2892 + existingCount}`;

    const order = await db.orders.create({
      tableId: table._id,
      tableNumber: table.tableNumber,
      tableZone: table.zone,
      orderNumber,
      guestSessionId: parsed.guestSessionId,
      guestLabel: parsed.guestLabel || "Verified Seated",
      courseBadge:
        builtItems.some((i) => i.station === "grill")
          ? "Cellar & Grill Course"
          : "Chef's Curated Course",
      items: builtItems,
      subtotal,
      taxAmount,
      serviceCharge,
      tipAmount,
      totalAmount,
      status: "pending",
      paymentStatus: "unpaid",
      estimatedPrepMins: maxPrepTime,
    });

    const updatedTable =
      (await db.tables.updateOne(
        { _id: table._id },
        {
          $set: {
            status: "order_new",
            lastActiveAt: new Date(),
            ...(table.currentGuestCount === 0
              ? { currentGuestCount: Math.min(2, table.capacity) }
              : {}),
          },
        }
      )) ?? table;

    await emitOrderPlaced(restaurant._id, table._id, order);
    await emitTableUpdated(restaurant._id, updatedTable);

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
