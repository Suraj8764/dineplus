import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/models";
import AdminShell from "@/components/admin/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (session.role === "super_admin") redirect("/super-admin");

  // Get restaurant name
  await connectDB();
  const restaurant = await Restaurant.findById(session.restaurantId).select("name").lean();
  const restaurantName = (restaurant as { name?: string } | null)?.name ?? session.restaurantSlug;

  return (
    <AdminShell session={{ ...session, restaurantName }}>
      {children}
    </AdminShell>
  );
}
