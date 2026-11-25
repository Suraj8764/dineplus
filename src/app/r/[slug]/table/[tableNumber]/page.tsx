import React from "react";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import {
  MenuCategory,
  MenuItem,
  Restaurant,
  RestaurantSettings,
  Table,
} from "@/models";
import { CustomerExperience } from "@/components/customer/CustomerExperience";

export const dynamic = "force-dynamic";

export default async function CustomerTablePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; tableNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug, tableNumber } = await params;
  const { token } = await searchParams;

  await connectDB();
  await ensureDatabaseSeeded();

  const restaurant = await Restaurant.findOne({
    slug: slug.toLowerCase(),
  }).lean();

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

  const paddedTable = tableNumber.padStart(2, "0");
  const table = token
    ? await Table.findOne({
        restaurantId: restaurant._id,
        qrToken: token,
        isActive: true,
      }).lean()
    : await Table.findOne({
        restaurantId: restaurant._id,
        $or: [{ tableNumber }, { tableNumber: paddedTable }],
        isActive: true,
      }).lean();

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
    RestaurantSettings.findOne({ restaurantId: restaurant._id }).lean(),
    MenuCategory.find({ restaurantId: restaurant._id, isActive: true })
      .sort({ sortOrder: 1 })
      .lean(),
    MenuItem.find({ restaurantId: restaurant._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean(),
  ]);

  return (
    <CustomerExperience
      initialRestaurant={JSON.parse(JSON.stringify(restaurant))}
      initialSettings={JSON.parse(JSON.stringify(settings))}
      initialTable={JSON.parse(JSON.stringify(table))}
      initialCategories={JSON.parse(JSON.stringify(categories))}
      initialItems={JSON.parse(JSON.stringify(items))}
    />
  );
}
