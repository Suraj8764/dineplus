import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { User, Restaurant } from "@/models";
import StaffSettings from "@/components/admin/StaffSettings";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");
  if (!["owner", "restaurant_admin", "manager"].includes(session.role)) {
    redirect("/admin");
  }

  await connectDB();

  const [staff, restaurant] = await Promise.all([
    User.find({ restaurantId: session.restaurantId }).select("-passwordHash").lean(),
    Restaurant.findById(session.restaurantId).lean(),
  ]);

  const plainStaff = (staff as unknown as Record<string, unknown>[]).map((u) => ({
    _id: String(u._id),
    name: String(u.name ?? ""),
    email: String(u.email ?? ""),
    role: String(u.role ?? "waiter"),
    title: (u.title as string) ?? undefined,
    isActive: Boolean(u.isActive ?? true),
  }));

  const r = restaurant as unknown as Record<string, unknown> | null;
  const plainRestaurant = r
    ? {
        _id: String(r._id),
        name: String(r.name ?? ""),
        email: String(r.ownerEmail ?? r.email ?? ""),
        phone: String(r.phone ?? ""),
      }
    : null;

  return <StaffSettings staff={plainStaff} restaurant={plainRestaurant} currentUserRole={session.role} />;
}
