import { redirect } from "next/navigation";
import Link from "next/link";
import { getStore } from "@/data";

export const dynamic = "force-dynamic";

export default async function QrTokenEntryPage({
  params,
}: {
  params: Promise<{ qrToken: string }>;
}) {
  const { qrToken } = await params;
  const store = await getStore();

  const table = await store.tables.findOne({
    qrToken,
    isActive: true,
  });

  if (!table) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/50 shadow-sm">
          <h1 className="font-headline-md text-headline-md text-on-surface">
            QR Token Expired
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            This table QR token is no longer active. Please scan the current
            tabletop stand.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block px-5 py-2.5 rounded-full bg-primary text-on-primary font-label-md"
          >
            Back to Directory
          </Link>
        </div>
      </div>
    );
  }

  const restaurant = await store.restaurants.findById(table.restaurantId);
  if (!restaurant) {
    redirect("/");
  }

  if (restaurant.status === "suspended" || restaurant.status === "inactive") {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/50 shadow-sm">
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Temporarily Unavailable
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            This restaurant is not accepting digital orders right now. Please
            ask your host for assistance.
          </p>
        </div>
      </div>
    );
  }

  redirect(
    `/r/${encodeURIComponent(restaurant.slug)}/table/${encodeURIComponent(
      table.tableNumber
    )}?token=${encodeURIComponent(table.qrToken)}`
  );
}
