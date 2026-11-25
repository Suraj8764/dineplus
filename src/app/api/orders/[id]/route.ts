import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { emitOrderUpdated, emitTableUpdated } from "@/lib/realtime";
import { updateOrderSchema } from "@/lib/validation";
import { Order, Table } from "@/models";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    await connectDB();
    const { id } = await context.params;

    const order = await Order.findOne({
      _id: id,
      restaurantId: session.restaurantId,
    }).lean();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateOrderSchema.parse(body);

    const order = await Order.findOne({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Role checks
    if (session.role === "kitchen") {
      if (
        parsed.status &&
        !["preparing", "ready"].includes(parsed.status)
      ) {
        return NextResponse.json(
          { error: "Kitchen staff can only update preparation or ready status" },
          { status: 403 }
        );
      }
    }
    if (session.role === "waiter") {
      if (
        parsed.status &&
        !["served", "completed"].includes(parsed.status)
      ) {
        return NextResponse.json(
          { error: "Waiter staff can only mark ready orders as served or completed" },
          { status: 403 }
        );
      }
    }

    if (
      typeof parsed.itemIndex === "number" &&
      parsed.itemStatus &&
      order.items[parsed.itemIndex]
    ) {
      order.items[parsed.itemIndex].itemStatus = parsed.itemStatus;
      order.markModified("items");
      if (order.status === "accepted" && parsed.itemStatus === "prepping") {
        order.status = "preparing";
        order.preparingAt = order.preparingAt ?? new Date();
      }
    }

    let notifyKitchen = false;
    let notifyWaiterReady = false;

    if (parsed.status) {
      order.status = parsed.status;
      const now = new Date();
      if (parsed.status === "accepted") {
        order.acceptedAt = order.acceptedAt ?? now;
        order.assignedChef =
          parsed.assignedChef ?? order.assignedChef ?? "Chef Marco V. (Station 2)";
        notifyKitchen = true;
      } else if (parsed.status === "preparing") {
        order.acceptedAt = order.acceptedAt ?? now;
        order.preparingAt = order.preparingAt ?? now;
        order.assignedChef =
          parsed.assignedChef ?? order.assignedChef ?? session.name;
        order.items.forEach((item) => {
          if (item.itemStatus === "queued") item.itemStatus = "prepping";
        });
        order.markModified("items");
      } else if (parsed.status === "ready") {
        order.readyAt = now;
        order.assignedRunner =
          parsed.assignedRunner ?? order.assignedRunner ?? "Runner: Leo M.";
        order.items.forEach((item) => {
          item.itemStatus = "done";
        });
        order.markModified("items");
        notifyWaiterReady = true;
      } else if (parsed.status === "served") {
        order.servedAt = now;
        order.assignedRunner =
          parsed.assignedRunner ?? order.assignedRunner ?? session.name;
      } else if (parsed.status === "completed") {
        order.completedAt = now;
      } else if (parsed.status === "rejected") {
        order.rejectionReason =
          parsed.rejectionReason || "Item unavailable / modified by host";
      }
    }

    if (parsed.assignedChef) order.assignedChef = parsed.assignedChef;
    if (parsed.assignedRunner) order.assignedRunner = parsed.assignedRunner;

    await order.save();

    // Update table floor status cleanly based on active orders at that table
    const table = await Table.findOne({
      _id: order.tableId,
      restaurantId: session.restaurantId,
    });
    if (table) {
      const openOrders = await Order.find({
        restaurantId: session.restaurantId,
        tableId: table._id,
        status: { $in: ["pending", "accepted", "preparing", "ready"] },
      }).lean();

      if (openOrders.some((o) => o.status === "ready")) {
        table.status = "ready";
      } else if (openOrders.some((o) => o.status === "pending")) {
        table.status = "order_new";
      } else if (
        openOrders.some(
          (o) => o.status === "accepted" || o.status === "preparing"
        )
      ) {
        table.status = "preparing";
      } else if (order.status === "served") {
        table.status = "occupied";
      } else if (order.status === "completed") {
        table.status =
          order.paymentStatus === "paid" ? "dirty" : "occupied";
      } else if (order.status === "rejected" && openOrders.length === 0) {
        table.status = "occupied";
      }

      await table.save();
      emitTableUpdated(session.restaurantId, table.toObject());
    }

    const plainOrder = order.toObject();
    emitOrderUpdated(
      session.restaurantId,
      order.tableId.toString(),
      plainOrder,
      { notifyKitchen, notifyWaiterReady }
    );

    return NextResponse.json({ order: plainOrder });
  } catch (err) {
    return handleApiError(err);
  }
}
