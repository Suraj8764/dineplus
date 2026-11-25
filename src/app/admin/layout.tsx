import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyStaffToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/models";
import AdminShell from "@/components/admin/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("staff_token")?.value;

  if (!token) {
    redirect("/login");
  }

  let session = null;
  try {
    session = await verifyStaffToken(token);
  } catch {
    redirect("/login");
  }

  if (!session) {
    redirect("/login");
  }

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
