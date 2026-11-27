import React from "react";
import Link from "next/link";
import { getStore } from "@/data";
import type { Table } from "@/data/schema";
import { getTenantDbFromVerifiedSession } from "@/lib/tenant-db";
import { toPublicRestaurant, toPublicSettings, toPublicTable } from "@/lib/public-dto";
import { CustomerExperience } from "@/components/customer/CustomerExperience";

export const dynamic = "force-dynamic";

export default async function CustomerTablePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; tableNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug } = await params;
  const { token } = await searchParams;

  const store = await getStore();
  const restaurant = await store.restaurants.findOne({
    slug: slug.toLowerCase(),
  });

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/50 shadow-sm">
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Restaurant Not Found
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            We could not locate this dining establishment.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block px-5 py-2.5 rounded-full bg-primary text-on-primary font-label-md"
          >
            Return to Platform Directory
          </Link>
        </div>
      </div>
    );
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

  const db = await getTenantDbFromVerifiedSession(restaurant._id);
  // The QR token is the credential; a guessable table number alone must never open a table session.
  const table: Table | null = token
    ? await db.tables.findOne({ qrToken: token, isActive: true })
    : null;

  if (!table) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-surface-container-lowest p-8 rounded-2xl border border-outline-variant/50 shadow-sm">
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Invalid or Expired Table QR Code
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            Please scan the physical QR stand at your table or ask your host for a
            fresh seat token.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block px-5 py-2.5 rounded-full bg-primary text-on-primary font-label-md"
          >
            Explore Active Tables
          </Link>
        </div>
      </div>
    );
  }

  const [settings, categories, items] = await Promise.all([
    db.restaurantSettings.findOne({}),
    db.menuCategories.find({ isActive: true }, { sort: { sortOrder: 1 } }),
    db.menuItems.find({}, { sort: { sortOrder: 1, createdAt: 1 } }),
  ]);

  return (
    <CustomerExperience
      initialRestaurant={JSON.parse(JSON.stringify(toPublicRestaurant(restaurant)))}
      initialSettings={JSON.parse(JSON.stringify(toPublicSettings(settings)))}
      initialTable={JSON.parse(JSON.stringify(toPublicTable(table)))}
      initialCategories={JSON.parse(JSON.stringify(categories))}
      initialItems={JSON.parse(JSON.stringify(items))}
    />
  );
}
