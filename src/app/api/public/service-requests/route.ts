import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/data";
import type { TableStatus } from "@/data/schema";
import { getTenantDbFromVerifiedSession } from "@/lib/tenant-db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/api-utils";
import { emitServiceRequest, emitTableUpdated } from "@/lib/realtime";
import { createServiceRequestSchema } from "@/lib/validation";

const UNAVAILABLE_STATUSES: readonly string[] = ["suspended", "inactive"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createServiceRequestSchema.parse(body);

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

    const serviceRequest = await db.serviceRequests.create({
      tableId: table._id,
      tableNumber: table.tableNumber,
      tableZone: table.zone,
      guestSessionId: parsed.guestSessionId,
      type: parsed.type,
      note: parsed.note,
      status: "active",
    });

    let nextStatus: TableStatus | undefined;
    if (parsed.type === "bill") {
      nextStatus = "bill_requested";
      await db.orders.updateMany(
        {
          tableId: table._id,
          paymentStatus: "unpaid",
          status: { $nin: ["rejected", "cancelled"] },
        },
        { $set: { paymentStatus: "bill_requested" } }
      );
    } else if (parsed.type === "waiter" || parsed.type === "sommelier") {
      nextStatus = "call_waiter";
    }
    const updatedTable =
      (await db.tables.updateOne(
        { _id: table._id },
        { $set: { ...(nextStatus ? { status: nextStatus } : {}), lastActiveAt: new Date() } }
      )) ?? table;

    await emitServiceRequest(restaurant._id, table._id, "service:requested", serviceRequest);
    await emitTableUpdated(restaurant._id, updatedTable);

    return NextResponse.json({ serviceRequest }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
