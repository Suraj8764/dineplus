/**
 * POST /api/public/payments/create-order
 *
 * Creates a Razorpay order for online payment. Amount is calculated
 * server-side from DB records — the client cannot supply a custom amount.
 * Returns 503 when Razorpay credentials are absent so the client gracefully
 * falls back to in-person (cash/UPI) settlement.
 */
import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/data";
import { handleApiError } from "@/lib/api-utils";
import { enforceRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const bodySchema = z.object({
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
    const { orderId, restaurantSlug } = parsed.data;

    // Razorpay is optional — return 503 when not configured.
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Online payment is not configured for this restaurant" },
        { status: 503 }
      );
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

    // Idempotency: reject if a payment record already exists.
    const existingPayment = await store.payments.findOne({
      tableId: order.tableId,
      status: { $in: ["pending", "completed"] },
    });
    if (existingPayment) {
      return NextResponse.json(
        { error: "A payment is already in progress for this table" },
        { status: 409 }
      );
    }

    const amountPaise = Math.round((order.totalAmount ?? 0) * 100);

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Razorpay = require("razorpay");
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: restaurant.currency ?? "INR",
      receipt: orderId.slice(-16),
    });

    return NextResponse.json({
      razorpayOrderId: rzpOrder.id,
      amount: amountPaise,
      currency: rzpOrder.currency,
      keyId,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
