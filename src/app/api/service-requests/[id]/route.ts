import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { emitServiceRequest, emitTableUpdated } from "@/lib/realtime";
import { updateServiceRequestSchema } from "@/lib/validation";
import { ServiceRequest, Table } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession(["owner", "manager", "waiter"]);
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateServiceRequestSchema.parse(body);

    const sr = await ServiceRequest.findOne({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!sr) {
      return NextResponse.json(
        { error: "Service request not found" },
        { status: 404 }
      );
    }

    sr.status = parsed.status;
    sr.acknowledgedBy = session.name;
    if (parsed.status === "resolved") {
      sr.resolvedAt = new Date();
    }
    await sr.save();

    if (parsed.status === "resolved") {
      const table = await Table.findOne({
        _id: sr.tableId,
        restaurantId: session.restaurantId,
      });
      if (table) {
        if (sr.type === "turnover_clean") {
          table.status = "available";
          table.currentGuestCount = 0;
        } else if (
          table.status === "call_waiter" ||
          (sr.type === "bill" && table.status === "bill_requested")
        ) {
          table.status = "occupied";
        }
        await table.save();
        emitTableUpdated(session.restaurantId, table.toObject());
      }
    }

    const plain = sr.toObject();
    emitServiceRequest(
      session.restaurantId,
      sr.tableId.toString(),
      "service:updated",
      plain
    );

    return NextResponse.json({ serviceRequest: plain });
  } catch (err) {
    return handleApiError(err);
  }
}
