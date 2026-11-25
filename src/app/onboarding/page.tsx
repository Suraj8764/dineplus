import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyStaffToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/models";
import OnboardingLaunchpadView from "@/components/admin/OnboardingLaunchpadView";

export const metadata = {
  title: "Workspace Activated Launchpad | DinePlus",
  description: "Guided 4-step launchpad to configure digital menus, table floor plan, and kitchen displays.",
};

export default async function OnboardingPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("staff_token")?.value;

  if (!token) {
    redirect("/login");
  }

  let session: { userId: string; restaurantId: string; restaurantSlug: string; role: string; name: string; title: string; email: string; avatarUrl?: string } | null = null;
  try {
    session = await verifyStaffToken(token);
  } catch {
    redirect("/login");
  }

  if (!session) {
    redirect("/login");
  }

  await connectDB();
  const restaurant = await Restaurant.findById(session.restaurantId).lean();
  const restRec = (restaurant as unknown as Record<string, unknown>) || {};

  const tenantData = {
    name: String(restRec.name || "The Copper Pan Bistro"),
    slug: String(restRec.slug || session.restaurantSlug || "copper-pan"),
    tenantId: String(restRec.tenantId || "CPB-2025-884"),
    plan: String(restRec.subscriptionPlan || "growth"),
    mrr: Number(restRec.mrr || 199),
    ownerName: session.name || String(restRec.ownerName || "Jennifer Miller"),
    ownerRole: session.title || "Tenant Admin",
    tableCount: Number(restRec.tableCount || 12),
  };

  return <OnboardingLaunchpadView tenant={tenantData} />;
}
