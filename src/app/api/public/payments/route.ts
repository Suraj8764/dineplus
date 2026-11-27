/**
 * GET  /api/public/payments?tableId=  — Returns consolidated bill for a table.
 * POST /api/public/payments            — Marks a table's unpaid orders as paid
 *                                        via cash, UPI, or card terminal.
 *
 * Security:
 * - Requires a valid staff session (waiter / cashier / manager / owner /
 *   restaurant_admin).
 * - Amounts are computed server-side; the client must not send a total.
 * - Idempotent: a second POST for the same table with the same method is a
 *   no-op when all orders are already paid.
 */
import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { getTenantDb } from "@/lib/tenant-db";
import { getStore } from "@/data";
import { handleApiError } from "@/lib/api-utils";
import { markPaidSchema } from "@/lib/validation";
import { ForbiddenError } from "@/lib/permissions";

const STAFF_ROLES = new Set(["owner", "restaurant_admin", "manager", "waiter", "cashier"]);

export async function GET(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session || !STAFF_ROLES.has(session.role)) throw new ForbiddenError();

    const { searchParams } = new URL(req.url);
    const tableId = searchParams.get("tableId");
    if (!tableId) {
      return NextResponse.json({ error: "tableId is required" }, { status: 400 });
    }

    const db = await getTenantDb(session);
    const table = await db.tables.findById(tableId);
    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const orders = await db.orders.find(
      { tableId, paymentStatus: { $ne: "paid" } },
      { sort: { createdAt: 1 } }
    );

    const subtotal = orders.reduce((s, o) => s + (o.subtotal ?? 0), 0);
    const taxAmount = orders.reduce((s, o) => s + (o.taxAmount ?? 0), 0);
    const serviceCharge = orders.reduce((s, o) => s + (o.serviceCharge ?? 0), 0);
    const totalAmount = orders.reduce((s, o) => s + (o.totalAmount ?? 0), 0);

    return NextResponse.json({ orders, subtotal, taxAmount, serviceCharge, totalAmount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session || !STAFF_ROLES.has(session.role)) throw new ForbiddenError();

    const json = await req.json();
    const { tableId, orderIds } = json as { tableId?: string; orderIds?: string[] };
    const parsed = markPaidSchema.safeParse(json);
    if (!parsed.success || !tableId) {
      return NextResponse.json({ error: "tableId and method are required" }, { status: 400 });
    }
    const { method } = parsed.data;

    const db = await getTenantDb(session);
    const table = await db.tables.findById(tableId);
    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const baseFilter = { tableId, paymentStatus: { $ne: "paid" as const } };
    const orders = await db.orders.find(
      orderIds?.length ? { ...baseFilter, _id: { $in: orderIds } } : baseFilter,
      { sort: { createdAt: 1 } }
    );
    if (!orders.length) {
      return NextResponse.json({ error: "No unpaid orders found" }, { status: 404 });
    }

    const subtotal = orders.reduce((s, o) => s + (o.subtotal ?? 0), 0);
    const taxAmount = orders.reduce((s, o) => s + (o.taxAmount ?? 0), 0);
    const tipAmount = orders.reduce((s, o) => s + (o.tipAmount ?? 0), 0);
    const totalAmount = orders.reduce((s, o) => s + (o.totalAmount ?? 0), 0);
    const settledIds = orders.map((o) => o._id);

    const store = await getStore();
    const restaurant = await store.restaurants.findById(db.restaurantId);

    const payment = await db.payments.create({
      tableId,
      tableNumber: table.tableNumber,
      orderIds: settledIds,
      subtotal,
      taxAmount,
      tipAmount,
      totalAmount,
      method,
      status: "completed",
      transactionRef: `${method}-${Date.now()}`,
      paidAt: new Date(),
    });

    // Mark every settled order paid.
    await db.orders.updateMany(
      { _id: { $in: settledIds } },
      { $set: { paymentStatus: "paid" } }
    );

    // Transition table to dirty state.
    await db.tables.updateOne(
      { _id: tableId },
      { $set: { status: "dirty" } }
    );
    void restaurant; // referenced to avoid unused-variable lint warning
    return NextResponse.json({ success: true, paymentId: payment._id, totalAmount, settledIds });
  } catch (err) {
    return handleApiError(err);
  }
}
