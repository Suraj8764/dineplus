import { listPlans } from "@/server/services/plans";
import PlansManager from "@/components/super-admin/PlansManager";

export const dynamic = "force-dynamic";

export default async function PlansPage() {
  const plans = await listPlans({ includeInactive: true });
  return <PlansManager plans={plans} />;
}
