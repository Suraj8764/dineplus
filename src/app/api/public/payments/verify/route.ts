/**
 * POST /api/public/payments/verify
 *
 * Verifies a Razorpay payment callback. The server validates the HMAC-SHA256
 * signature — no client-supplied amount is trusted. On success the payment
 * record is created with status "completed".
 */
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getStore } from "@/data";
import { handleApiError } from "@/lib/api-utils";
import { enforceRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const bodySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  orderId: z.string().min(1),
  restaurantSlug: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    await enforceRateLimit(req, "orderPlace");

    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
      restaurantSlug,
    } = parsed.data;

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        { error: "Online payment is not configured" },
        { status: 503 }
      );
    }

    // HMAC-SHA256 verification per Razorpay docs.
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (
      !crypto.timingSafeEqual(
        Buffer.from(expectedSignature, "hex"),
        Buffer.from(razorpay_signature, "hex")
      )
    ) {
      return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
    }

    const store = await getStore();
    const restaurant = await store.restaurants.findOne({
      slug: restaurantSlug.toLowerCase(),
    });
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const order = await store.orders.findOne({ _id: orderId });
    if (!order || order.restaurantId !== restaurant._id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Idempotency: return existing payment if already recorded.
    const existing = await store.payments.findOne({
      transactionRef: razorpay_payment_id,
    });
    if (existing) {
      return NextResponse.json({ success: true, paymentId: existing._id });
    }

    const payment = await store.payments.create({
      restaurantId: restaurant._id,
      tableId: order.tableId,
      tableNumber: order.tableNumber,
      orderIds: [orderId],
      subtotal: order.subtotal,
      taxAmount: order.taxAmount,
      tipAmount: order.tipAmount ?? 0,
      totalAmount: order.totalAmount,
      method: "upi",
      status: "completed",
      transactionRef: razorpay_payment_id,
      paidAt: new Date(),
    });

    // Mark the order as paid.
    await store.orders.updateOne(
      { _id: orderId },
      { $set: { paymentStatus: "paid" } }
    );

    return NextResponse.json({ success: true, paymentId: payment._id });
  } catch (err) {
    return handleApiError(err);
  }
}
