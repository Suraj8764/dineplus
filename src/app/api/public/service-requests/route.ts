import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { handleApiError } from "@/lib/api-utils";
import { emitServiceRequest, emitTableUpdated } from "@/lib/realtime";
import { createServiceRequestSchema } from "@/lib/validation";
import { Order, Restaurant, ServiceRequest, Table } from "@/models";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    await ensureDatabaseSeeded();

    const body = await req.json();
    const parsed = createServiceRequestSchema.parse(body);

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

    const requestDoc = await ServiceRequest.create({
      restaurantId: restaurant._id,
      tableId: table._id,
      tableNumber: table.tableNumber,
      tableZone: table.zone,
      guestSessionId: parsed.guestSessionId,
      type: parsed.type,
      note: parsed.note,
      status: "active",
    });

    if (parsed.type === "bill") {
      table.status = "bill_requested";
      await Order.updateMany(
        {
          restaurantId: restaurant._id,
          tableId: table._id,
          paymentStatus: "unpaid",
          status: { $nin: ["rejected", "cancelled"] },
        },
        { $set: { paymentStatus: "bill_requested" } }
      );
    } else if (parsed.type === "waiter" || parsed.type === "sommelier") {
      table.status = "call_waiter";
    }
    table.lastActiveAt = new Date();
    await table.save();

    const plainReq = requestDoc.toObject();
    emitServiceRequest(
      restaurant._id.toString(),
      table._id.toString(),
      "service:requested",
      plainReq
    );
    emitTableUpdated(restaurant._id.toString(), table.toObject());

    return NextResponse.json({ serviceRequest: plainReq }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
