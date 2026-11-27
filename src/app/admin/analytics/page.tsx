import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { Order } from "@/models";
import AnalyticsDashboard from "@/components/admin/AnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");
  if (!["owner", "restaurant_admin", "manager"].includes(session.role)) {
    redirect("/admin");
  }

  await connectDB();

  const orders = await Order.find({
    restaurantId: session.restaurantId,
    status: { $in: ["served", "ready", "preparing", "accepted", "completed"] },
  })
    .select("items total totalAmount createdAt tableNumber status")
    .lean();

  const plainOrders = (orders as unknown as Record<string, unknown>[]).map((o) => ({
    _id: String(o._id),
    total: Number(o.totalAmount ?? o.total ?? 0),
    tableNumber: String(o.tableNumber ?? ""),
    status: String(o.status ?? ""),
    items: ((o.items as Record<string, unknown>[]) ?? []).map((it) => ({
      name: String(it.name ?? "Item"),
      quantity: Number(it.quantity ?? 1),
      unitPrice: Number(it.unitPrice ?? 0),
    })),
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt),
  }));

  return <AnalyticsDashboard orders={plainOrders} />;
}
