import { listPlans } from "@/server/services/plans";
import RestaurantsManager from "@/components/super-admin/RestaurantsManager";

export const dynamic = "force-dynamic";

export default async function RestaurantsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [plans, { new: openNew }] = await Promise.all([listPlans({ includeInactive: true }), searchParams]);
  return (
    <RestaurantsManager
      plans={plans.map((p) => ({ id: p.id, key: p.key, name: p.name, pricePaise: p.pricePaise, isActive: p.isActive }))}
      openNew={openNew === "1"}
    />
  );
}
