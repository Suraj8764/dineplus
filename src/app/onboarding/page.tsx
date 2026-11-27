import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/models";
import OnboardingLaunchpadView from "@/components/admin/OnboardingLaunchpadView";

export const metadata = {
  title: "Workspace Activated Launchpad | DinePlus",
  description: "Guided 4-step launchpad to configure digital menus, table floor plan, and kitchen displays.",
};

export default async function OnboardingPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (session.role === "super_admin") redirect("/super-admin");

  await connectDB();
  const restaurant = await Restaurant.findById(session.restaurantId).lean();
  if (!restaurant) redirect("/login");
  const restRec = restaurant as unknown as Record<string, unknown>;

  const tenantData = {
    name: String(restRec.name),
    slug: String(restRec.slug),
    tenantId: String(restRec.tenantId),
    plan: String(restRec.subscriptionPlan),
    mrr: Number(restRec.mrr ?? 0),
    ownerName: session.name || String(restRec.ownerName),
    ownerRole: session.title || "Restaurant Admin",
    tableCount: Number(restRec.tableCount ?? 0),
    onboardingStep: Number(restRec.onboardingStep ?? 1),
    onboardingCompleted: Boolean(restRec.onboardingCompleted ?? false),
  };

  return <OnboardingLaunchpadView tenant={tenantData} />;
}
