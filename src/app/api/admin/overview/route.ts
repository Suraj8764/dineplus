import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import {
  MenuCategory,
  MenuItem,
  Order,
  Payment,
  Restaurant,
  RestaurantSettings,
  ServiceRequest,
  Table,
  User,
} from "@/models";

export async function GET() {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    await connectDB();

    const restaurantId = session.restaurantId;

    const [
      restaurant,
      settings,
      tables,
      categories,
      menuItems,
      orders,
      serviceRequests,
      payments,
      staff,
    ] = await Promise.all([
      Restaurant.findById(restaurantId).lean(),
      RestaurantSettings.findOne({ restaurantId }).lean(),
      Table.find({ restaurantId }).sort({ tableNumber: 1 }).lean(),
      MenuCategory.find({ restaurantId }).sort({ sortOrder: 1 }).lean(),
      MenuItem.find({ restaurantId }).sort({ sortOrder: 1 }).lean(),
      Order.find({ restaurantId }).sort({ createdAt: -1 }).limit(80).lean(),
      ServiceRequest.find({
        restaurantId,
        status: { $ne: "resolved" },
      })
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find({ restaurantId, status: "completed" })
        .sort({ paidAt: -1 })
        .limit(100)
        .lean(),
      User.find({ restaurantId })
        .select("-passwordHash")
        .sort({ createdAt: 1 })
        .lean(),
    ]);

    const newCount = orders.filter((o) => o.status === "pending").length;
    const prepCount = orders.filter(
      (o) => o.status === "accepted" || o.status === "preparing"
    ).length;
    const readyCount = orders.filter((o) => o.status === "ready").length;
    const liveActiveCount = newCount + prepCount + readyCount;

    const activeTables = tables.filter(
      (t) => t.status !== "available" && t.status !== "dirty"
    ).length;

    const orderRevenue = orders
      .filter((o) => o.status !== "rejected" && o.status !== "cancelled")
      .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

    const closedTickets = orders.filter(
      (o) => o.status === "completed" || o.status === "served"
    );

    const prepDurations = orders
      .filter((o) => o.readyAt && o.acceptedAt)
      .map(
        (o) =>
          (new Date(o.readyAt!).getTime() - new Date(o.acceptedAt!).getTime()) /
          60000
      );
    const avgPrepMins =
      prepDurations.length > 0
        ? roundCurrency(
            prepDurations.reduce((a, b) => a + b, 0) / prepDurations.length
          )
        : 14.2;

    return NextResponse.json({
      session,
      restaurant,
      settings,
      tables,
      categories,
      menuItems,
      orders,
      serviceRequests,
      payments,
      staff,
      kpis: {
        liveActiveOrders: liveActiveCount,
        newCount,
        prepCount,
        readyCount,
        activeTables,
        totalTables: tables.length,
        occupancyPercent:
          tables.length > 0
            ? Math.round((activeTables / tables.length) * 100)
            : 0,
        revenueTotal: roundCurrency(orderRevenue),
        closedTicketsCount: closedTickets.length,
        avgTicketValue:
          orders.length > 0 ? roundCurrency(orderRevenue / orders.length) : 0,
        avgPrepMins,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
