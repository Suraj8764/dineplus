import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { emitOrderUpdated, emitServiceRequest, emitTableUpdated } from "@/lib/realtime";
import { paymentSettleSchema } from "@/lib/validation";
import { Order, Payment, Restaurant, ServiceRequest, Table } from "@/models";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const parsed = paymentSettleSchema.parse(body);

    if (!parsed.restaurantSlug || !parsed.tableToken) {
      return NextResponse.json(
        { error: "restaurantSlug and tableToken are required" },
        { status: 400 }
      );
    }

    const restaurant = await Restaurant.findOne({
      slug: parsed.restaurantSlug.toLowerCase(),
    });
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const table = await Table.findOne({
      restaurantId: restaurant._id,
      qrToken: parsed.tableToken,
      isActive: true,
    });
    if (!table) {
      return NextResponse.json({ error: "Invalid table token" }, { status: 403 });
    }

    const unpaidOrders = await Order.find({
      restaurantId: restaurant._id,
      tableId: table._id,
      paymentStatus: { $in: ["unpaid", "bill_requested"] },
      status: { $nin: ["rejected", "cancelled"] },
    });

    if (unpaidOrders.length === 0) {
      return NextResponse.json(
        { error: "No open orders to settle for this table" },
        { status: 400 }
      );
    }

    const subtotal = roundCurrency(
      unpaidOrders.reduce((sum, o) => sum + o.subtotal, 0)
    );
    const taxAmount = roundCurrency(
      unpaidOrders.reduce((sum, o) => sum + o.taxAmount, 0)
    );
    const existingTips = roundCurrency(
      unpaidOrders.reduce((sum, o) => sum + (o.tipAmount || 0), 0)
    );
    const extraTip = parsed.tipPercent
      ? roundCurrency(subtotal * (parsed.tipPercent / 100))
      : 0;
    const tipAmount = roundCurrency(existingTips + extraTip);
    const totalAmount = roundCurrency(subtotal + taxAmount + tipAmount);

    const txnRef = `TXN-${restaurant.monogram}-${Date.now().toString().slice(-6)}`;
    const payment = await Payment.create({
      restaurantId: restaurant._id,
      tableId: table._id,
      tableNumber: table.tableNumber,
      orderIds: unpaidOrders.map((o) => o._id),
      subtotal,
      taxAmount,
      tipAmount,
      totalAmount,
      method: parsed.method,
      status: "completed",
      splitCount: parsed.splitCount,
      transactionRef: txnRef,
      paidAt: new Date(),
    });

    await Order.updateMany(
      { _id: { $in: unpaidOrders.map((o) => o._id) } },
      {
        $set: {
          paymentStatus: "paid",
          status: "completed",
          completedAt: new Date(),
        },
      }
    );

    // Resolve any active bill requests for this table
    await ServiceRequest.updateMany(
      {
        restaurantId: restaurant._id,
        tableId: table._id,
        type: "bill",
        status: { $ne: "resolved" },
      },
      { $set: { status: "resolved", resolvedAt: new Date() } }
    );

    table.status = "dirty";
    await table.save();

    for (const o of unpaidOrders) {
      const updated = await Order.findById(o._id).lean();
      if (updated) {
        emitOrderUpdated(
          restaurant._id.toString(),
          table._id.toString(),
          updated
        );
      }
    }
    emitTableUpdated(restaurant._id.toString(), table.toObject());
    emitServiceRequest(
      restaurant._id.toString(),
      table._id.toString(),
      "service:updated",
      { tableId: table._id.toString(), paid: true }
    );

    return NextResponse.json({
      payment: payment.toObject(),
      perPersonAmount: roundCurrency(totalAmount / parsed.splitCount),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
