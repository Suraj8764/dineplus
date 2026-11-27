import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import SuperAdminShell from "@/components/super-admin/SuperAdminShell";

export const metadata = {
  title: "DinePlus Super Admin | Platform Command Center",
  description: "Restaurants, plans and platform metrics.",
};

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSession();
  if (!session || session.role !== "super_admin") redirect("/login");

  return <SuperAdminShell user={{ name: session.name, email: session.email }}>{children}</SuperAdminShell>;
}
