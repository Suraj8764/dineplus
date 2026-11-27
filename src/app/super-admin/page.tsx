import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { getPlatformOverview, type PlatformOverview } from "@/server/services/platform-stats";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  "restaurant.create": "Restaurant created",
  "restaurant.update": "Restaurant updated",
  "restaurant.suspend": "Restaurant suspended",
  "restaurant.activate": "Restaurant activated",
  "restaurant.admin_reset": "Admin access reset",
  "restaurant.impersonate": "Support access used",
  "plan.change": "Plan changed",
  "plan.edit": "Plan edited",
  "auth.login_failed": "Failed sign-in",
  "auth.invite_accepted": "Invitation accepted",
};

function Kpi({ label, value, icon, hint }: { label: string; value: string; icon: string; hint?: string }) {
  return (
    <div className="rounded-lg bg-surface-container-lowest border border-surface-container shadow-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-label-md uppercase text-on-surface-variant">{label}</span>
        <span className="material-symbols-outlined text-primary text-[20px]">{icon}</span>
      </div>
      <p className="text-numeral-price text-[28px] leading-9 mt-2">{value}</p>
      {hint && <p className="text-body-sm text-on-surface-variant mt-1">{hint}</p>}
    </div>
  );
}

function GrowthChart({ data }: { data: PlatformOverview["growth"] }) {
  const max = Math.max(1, ...data.map((d) => d.totalRestaurants));
  return (
    <div className="flex items-end gap-2 h-44" role="img" aria-label="Total restaurants per month, last 12 months">
      {data.map((d) => (
        <div key={d.month} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
          <span className="text-label-sm text-on-surface-variant">{d.totalRestaurants}</span>
          <div
            className="w-full rounded-t bg-primary-container"
            style={{ height: `${Math.max(4, (d.totalRestaurants / max) * 100)}%` }}
            title={`${d.month}: ${d.newRestaurants} new, ${d.totalRestaurants} total`}
          />
          <span className="text-label-sm text-on-surface-variant">{d.month.slice(5)}</span>
        </div>
      ))}
    </div>
  );
}

export default async function SuperAdminOverviewPage() {
  let data: PlatformOverview;
  try {
    data = await getPlatformOverview();
  } catch (err) {
    console.error("[super-admin] overview failed", err);
    return (
      <div role="alert" className="rounded-lg bg-error-container text-on-error-container p-6">
        Could not load platform metrics. Check the database connection and refresh.
      </div>
    );
  }

  const { restaurants: r } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-xl-mobile lg:text-headline-xl">Platform overview</h1>
          <p className="text-body-md text-on-surface-variant">Live numbers across every restaurant on DinePlus.</p>
        </div>
        <Link
          href="/super-admin/restaurants?new=1"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-primary-container text-on-primary-container text-label-lg font-bold hover:bg-primary hover:text-on-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">add_business</span> Add restaurant
        </Link>
      </div>

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Key metrics">
        <Kpi label="Restaurants" value={String(r.total)} icon="store" hint={`${r.active} active · ${r.trial} on trial`} />
        <Kpi label="Inactive / suspended" value={String(r.inactive + r.suspended)} icon="block" hint={`${r.suspended} suspended`} />
        <Kpi label="Users" value={String(data.totalUsers)} icon="group" />
        <Kpi label="Orders" value={String(data.totalOrders)} icon="receipt_long" />
        <Kpi label="MRR" value={formatPaise(data.mrrPaise)} icon="trending_up" hint="Paying subscriptions only" />
        <Kpi label="Platform revenue" value={formatPaise(data.platformRevenuePaise)} icon="payments" hint="Subscription payments received" />
        <Kpi label="Active subscriptions" value={String(data.subscriptions.active)} icon="verified" hint={`${data.subscriptions.trialing} trialing`} />
        <Kpi label="Expired subscriptions" value={String(data.subscriptions.expired)} icon="event_busy" />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 rounded-lg bg-surface-container-lowest border border-surface-container shadow-card p-6">
          <h2 className="text-headline-sm">Restaurant growth</h2>
          <p className="text-body-sm text-on-surface-variant mb-4">Cumulative restaurants, last 12 months</p>
          {r.total === 0 ? (
            <p className="text-body-md text-on-surface-variant py-10 text-center">No restaurants yet. Add your first one to see growth here.</p>
          ) : (
            <GrowthChart data={data.growth} />
          )}
        </section>

        <section className="rounded-lg bg-surface-container-lowest border border-surface-container shadow-card p-6">
          <h2 className="text-headline-sm mb-4">Recent activity</h2>
          {data.recentActivity.length === 0 ? (
            <p className="text-body-md text-on-surface-variant">Nothing has happened yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.recentActivity.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-label-lg truncate">{ACTION_LABELS[a.action] ?? a.action}</p>
                    {a.restaurantName && <p className="text-body-sm text-on-surface-variant truncate">{a.restaurantName}</p>}
                  </div>
                  <time className="text-body-sm text-on-surface-variant shrink-0" dateTime={a.at}>
                    {new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
