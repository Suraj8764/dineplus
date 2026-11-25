import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { emitOrderPlaced, emitTableUpdated } from "@/lib/realtime";
import { placeOrderSchema } from "@/lib/validation";
import {
  MenuItem,
  Order,
  Restaurant,
  ServiceRequest,
  Table,
} from "@/models";
import type { IOrderItem, ISelectedCustomization } from "@/models/Order";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    await ensureDatabaseSeeded();

    const { searchParams } = new URL(req.url);
    const restaurantSlug = searchParams.get("restaurantSlug");
    const tableToken = searchParams.get("tableToken");

    if (!restaurantSlug || !tableToken) {
      return NextResponse.json(
        { error: "restaurantSlug and tableToken are required" },
        { status: 400 }
      );
    }

    const restaurant = await Restaurant.findOne({
      slug: restaurantSlug.toLowerCase(),
    }).lean();
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const table = await Table.findOne({
      restaurantId: restaurant._id,
      qrToken: tableToken,
      isActive: true,
    }).lean();
    if (!table) {
      return NextResponse.json(
        { error: "Invalid table token" },
        { status: 403 }
      );
    }

    const [orders, serviceRequests] = await Promise.all([
      Order.find({
        restaurantId: restaurant._id,
        tableId: table._id,
      })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      ServiceRequest.find({
        restaurantId: restaurant._id,
        tableId: table._id,
        status: { $ne: "resolved" },
      })
        .sort({ createdAt: -1 })
        .lean(),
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
    await connectDB();
    await ensureDatabaseSeeded();

    const body = await req.json();
    const parsed = placeOrderSchema.parse(body);

    const restaurant = await Restaurant.findOne({
      slug: parsed.restaurantSlug.toLowerCase(),
    });
    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found" },
        { status: 404 }
      );
    }
    if (!restaurant.isOpen) {
      return NextResponse.json(
        { error: "Restaurant is currently paused for new orders" },
        { status: 400 }
      );
    }

    const table = await Table.findOne({
      restaurantId: restaurant._id,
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
    const dbMenuItems = await MenuItem.find({
      _id: { $in: menuItemIds },
      restaurantId: restaurant._id,
    }).lean();

    const itemMap = new Map(dbMenuItems.map((m) => [m._id.toString(), m]));

    const builtItems: IOrderItem[] = [];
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

      const verifiedCustomizations: ISelectedCustomization[] = [];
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

    const existingCount = await Order.countDocuments({
      restaurantId: restaurant._id,
    });
    const orderNumber = `#ORD-${2892 + existingCount}`;

    const order = await Order.create({
      restaurantId: restaurant._id,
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

    table.status = "order_new";
    table.lastActiveAt = new Date();
    if (table.currentGuestCount === 0) {
      table.currentGuestCount = Math.min(2, table.capacity);
    }
    await table.save();

    const plainOrder = order.toObject();
    const plainTable = table.toObject();

    emitOrderPlaced(
      restaurant._id.toString(),
      table._id.toString(),
      plainOrder
    );
    emitTableUpdated(restaurant._id.toString(), plainTable);

    return NextResponse.json({ order: plainOrder }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
