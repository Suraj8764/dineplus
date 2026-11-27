import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { getTenantDb } from "@/lib/tenant-db";
import { getStore } from "@/data";

export async function GET() {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    const db = await getTenantDb(session);
    const store = await getStore();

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
      store.restaurants.findById(db.restaurantId),
      db.restaurantSettings.findOne({}),
      db.tables.find({}, { sort: { tableNumber: 1 } }),
      db.menuCategories.find({}, { sort: { sortOrder: 1 } }),
      db.menuItems.find({}, { sort: { sortOrder: 1 } }),
      db.orders.find({}, { sort: { createdAt: -1 }, limit: 80 }),
      db.serviceRequests.find(
        { status: { $ne: "resolved" } },
        { sort: { createdAt: -1 } }
      ),
      db.payments.find(
        { status: "completed" },
        { sort: { paidAt: -1 }, limit: 100 }
      ),
      db.users.find({}, { omit: ["passwordHash"], sort: { createdAt: 1 } }),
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
        : 0;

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
