import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyStaffToken } from "@/lib/auth";

export const metadata = {
  title: "DinePlus Super Admin | Platform Command Center",
  description: "Centralized SaaS telemetry, tenant orchestration, and provisioning engine.",
};

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("staff_token")?.value;

  if (!token) {
    redirect("/login?super_admin=true");
  }

  try {
    const session = await verifyStaffToken(token);
    if (!session || session.role !== "super_admin") {
      redirect("/login?super_admin=true");
    }
  } catch {
    redirect("/login?super_admin=true");
  }

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased">
      {children}
    </div>
  );
}
