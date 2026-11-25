import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError, roundCurrency } from "@/lib/api-utils";
import { MenuCategory, MenuItem, Order, Payment, Table } from "@/models";

export async function GET() {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();

    const restaurantId = session.restaurantId;
    const [orders, payments, items, categories, tables] = await Promise.all([
      Order.find({
        restaurantId,
        status: { $nin: ["rejected", "cancelled"] },
      })
        .sort({ createdAt: -1 })
        .lean(),
      Payment.find({ restaurantId, status: "completed" }).lean(),
      MenuItem.find({ restaurantId }).lean(),
      MenuCategory.find({ restaurantId }).lean(),
      Table.find({ restaurantId }).lean(),
    ]);

    const totalRevenue = roundCurrency(
      orders.reduce((s, o) => s + (o.totalAmount || 0), 0)
    );
    const totalTips = roundCurrency(
      payments.reduce((s, p) => s + (p.tipAmount || 0), 0)
    );
    const paidOrdersCount = orders.filter(
      (o) => o.paymentStatus === "paid"
    ).length;

    // Top dishes aggregation
    const dishStats = new Map<
      string,
      { name: string; quantity: number; revenue: number; imageUrl: string }
    >();
    const categoryStats = new Map<
      string,
      { name: string; revenue: number; count: number }
    >();

    const itemCategoryMap = new Map(
      items.map((i) => [i._id.toString(), i.categoryId.toString()])
    );
    const categoryNameMap = new Map(
      categories.map((c) => [c._id.toString(), c.name])
    );

    for (const o of orders) {
      for (const line of o.items) {
        const key = line.menuItemId?.toString() || line.name;
        const curr = dishStats.get(key) ?? {
          name: line.name,
          quantity: 0,
          revenue: 0,
          imageUrl: line.imageUrl,
        };
        curr.quantity += line.quantity;
        curr.revenue = roundCurrency(
          curr.revenue + line.unitPrice * line.quantity
        );
        dishStats.set(key, curr);

        const catId = itemCategoryMap.get(key);
        const catName = (catId && categoryNameMap.get(catId)) || "Curated Courses";
        const catEntry = categoryStats.get(catName) ?? {
          name: catName,
          revenue: 0,
          count: 0,
        };
        catEntry.revenue = roundCurrency(
          catEntry.revenue + line.unitPrice * line.quantity
        );
        catEntry.count += line.quantity;
        categoryStats.set(catName, catEntry);
      }
    }

    // Table turnover / revenue
    const tableStats = new Map<
      string,
      { tableNumber: string; zone: string; orders: number; revenue: number }
    >();
    for (const o of orders) {
      const curr = tableStats.get(o.tableNumber) ?? {
        tableNumber: o.tableNumber,
        zone: o.tableZone,
        orders: 0,
        revenue: 0,
      };
      curr.orders += 1;
      curr.revenue = roundCurrency(curr.revenue + o.totalAmount);
      tableStats.set(o.tableNumber, curr);
    }

    // Status funnel
    const statusBreakdown = {
      pending: orders.filter((o) => o.status === "pending").length,
      accepted: orders.filter((o) => o.status === "accepted").length,
      preparing: orders.filter((o) => o.status === "preparing").length,
      ready: orders.filter((o) => o.status === "ready").length,
      served: orders.filter((o) => o.status === "served").length,
      completed: orders.filter((o) => o.status === "completed").length,
    };

    const paymentMethods = payments.reduce<Record<string, number>>((acc, p) => {
      acc[p.method] = roundCurrency((acc[p.method] || 0) + p.totalAmount);
      return acc;
    }, {});

    return NextResponse.json({
      summary: {
        totalRevenue,
        totalOrders: orders.length,
        avgOrderValue:
          orders.length > 0 ? roundCurrency(totalRevenue / orders.length) : 0,
        totalTips,
        paidOrdersCount,
        totalTables: tables.length,
      },
      topDishes: Array.from(dishStats.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
      categoryBreakdown: Array.from(categoryStats.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      tablePerformance: Array.from(tableStats.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8),
      statusBreakdown,
      paymentMethods,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
