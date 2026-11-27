import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { Table, Order } from "@/models";
import TableManager from "@/components/admin/TableManager";

export const dynamic = "force-dynamic";

export default async function TablesPage() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");

  await connectDB();

  const [tables, activeOrders] = await Promise.all([
    Table.find({ restaurantId: session.restaurantId }).sort({ tableNumber: 1 }).lean(),
    Order.find({
      restaurantId: session.restaurantId,
      status: { $in: ["pending", "accepted", "preparing", "ready"] },
    })
      .select("tableNumber status")
      .lean(),
  ]);

  const ordersByTable: Record<string, string> = {};
  for (const o of activeOrders as unknown as { tableNumber: string; status: string }[]) {
    if (!ordersByTable[o.tableNumber]) ordersByTable[o.tableNumber] = o.status;
  }

  const plainTables = (tables as unknown as Record<string, unknown>[]).map((t) => ({
    _id: String(t._id),
    tableNumber: String(t.tableNumber ?? ""),
    label: (t.label as string) ?? undefined,
    status: (t.status as string) ?? "available",
    capacity: Number(t.capacity ?? 4),
    zone: (t.zone as string) ?? undefined,
    activeOrderStatus: ordersByTable[String(t.tableNumber)] ?? undefined,
  }));

  return <TableManager tables={plainTables} />;
}
