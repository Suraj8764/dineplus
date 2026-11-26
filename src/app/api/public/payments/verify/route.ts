import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/data";
import { getTenantDbFromVerifiedSession } from "@/lib/tenant-db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { emitOrderUpdated, emitServiceRequest, emitTableUpdated } from "@/lib/realtime";
import { verifyRazorpayPaymentSchema } from "@/lib/validation";

const UNAVAILABLE_STATUSES: readonly string[] = ["suspended", "inactive"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifyRazorpayPaymentSchema.parse(body);

    await enforceRateLimit(req, "orderPlace", parsed.tableToken);

    const store = await getStore();
    const restaurant = await store.restaurants.findOne({
      slug: parsed.restaurantSlug.toLowerCase(),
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

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (!parsed.demoMode) {
      if (!parsed.razorpay_order_id || !parsed.razorpay_payment_id || !parsed.razorpay_signature) {
        return NextResponse.json(
          { error: "Missing required Razorpay payment credentials" },
          { status: 400 }
        );
      }
      if (!keySecret) {
        return NextResponse.json(
          { error: "Payment verification configuration is missing on server" },
          { status: 500 }
        );
      }

      const generatedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${parsed.razorpay_order_id}|${parsed.razorpay_payment_id}`)
        .digest("hex");

      if (generatedSignature !== parsed.razorpay_signature) {
        console.error("[Razorpay] Signature mismatch", {
          expected: generatedSignature,
          received: parsed.razorpay_signature,
        });
        return NextResponse.json(
          { error: "Cryptographic payment verification failed" },
          { status: 400 }
        );
      }
    } else {
      if (process.env.NODE_ENV === "production" && keySecret) {
        return NextResponse.json(
          { error: "Demo payment mode is disabled in production" },
          { status: 403 }
        );
      }
    }

    const db = await getTenantDbFromVerifiedSession(restaurant._id);
    const table = await db.tables.findOne({
      qrToken: parsed.tableToken,
      isActive: true,
    });
    if (!table) {
      return NextResponse.json({ error: "Invalid table token" }, { status: 403 });
    }

    const unpaidOrders = await db.orders.find({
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
    const chargeAmount =
      parsed.splitCount > 1
        ? roundCurrency(totalAmount / parsed.splitCount)
        : totalAmount;

    const txnRef =
      parsed.razorpay_payment_id ||
      `TXN-DEMO-${restaurant.monogram}-${Date.now().toString().slice(-6)}`;
    const orderIds = unpaidOrders.map((o) => o._id);

    const payment = await db.payments.create({
      tableId: table._id,
      tableNumber: table.tableNumber,
      orderIds,
      subtotal,
      taxAmount,
      tipAmount,
      totalAmount: chargeAmount,
      method: "razorpay",
      status: "completed",
      splitCount: parsed.splitCount,
      transactionRef: txnRef,
      paidAt: new Date(),
    });

    await db.orders.updateMany(
      { _id: { $in: orderIds } },
      {
        $set: {
          paymentStatus: "paid",
          status: "completed",
          completedAt: new Date(),
        },
      }
    );

    await db.serviceRequests.updateMany(
      {
        tableId: table._id,
        type: "bill",
        status: { $ne: "resolved" },
      },
      { $set: { status: "resolved", resolvedAt: new Date() } }
    );

    const updatedTable =
      (await db.tables.updateOne({ _id: table._id }, { $set: { status: "dirty" } })) ??
      { ...table, status: "dirty" as const };

    const updatedOrders = await db.orders.find({ _id: { $in: orderIds } });
    for (const updated of updatedOrders) {
      emitOrderUpdated(restaurant._id, table._id, updated);
    }
    emitTableUpdated(restaurant._id, updatedTable);
    emitServiceRequest(restaurant._id, table._id, "service:updated", {
      tableId: table._id,
      paid: true,
    });

    return NextResponse.json({
      success: true,
      payment,
      receipt: {
        transactionRef: txnRef,
        totalAmount: chargeAmount,
        method: "razorpay",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
