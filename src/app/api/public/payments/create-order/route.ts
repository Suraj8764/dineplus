import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/data";
import { getTenantDbFromVerifiedSession } from "@/lib/tenant-db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { createRazorpayOrderSchema } from "@/lib/validation";

const UNAVAILABLE_STATUSES: readonly string[] = ["suspended", "inactive"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createRazorpayOrderSchema.parse(body);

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
    const amountInPaise = Math.round(chargeAmount * 100);

    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: "INR",
          receipt: `rcpt_${table.tableNumber}_${Date.now().toString().slice(-6)}`,
          notes: {
            restaurantSlug: restaurant.slug,
            tableNumber: table.tableNumber,
            tableId: table._id,
            splitCount: parsed.splitCount,
          },
        }),
      });

      if (!rzRes.ok) {
        const errJson = await rzRes.json().catch(() => ({}));
        console.error("[Razorpay] order creation failed", errJson);
        return NextResponse.json(
          { error: "Could not create payment session with payment provider" },
          { status: 502 }
        );
      }

      const rzOrder = await rzRes.json();
      return NextResponse.json({
        razorpayOrderId: rzOrder.id,
        keyId,
        amount: rzOrder.amount,
        currency: "INR",
        restaurantName: restaurant.name,
        tableNumber: table.tableNumber,
        chargeAmount,
        totalAmount,
        demoMode: false,
      });
    }

    // Demo / Dev mode when Razorpay credentials are not yet configured in environment
    return NextResponse.json({
      razorpayOrderId: `order_demo_${Date.now()}`,
      keyId: "rzp_test_demo",
      amount: amountInPaise,
      currency: "INR",
      restaurantName: restaurant.name,
      tableNumber: table.tableNumber,
      chargeAmount,
      totalAmount,
      demoMode: true,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
