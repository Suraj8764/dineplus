import { redirect } from "next/navigation";
import Link from "next/link";
import { connectDB } from "@/lib/db";
import { ensureDatabaseSeeded } from "@/lib/seed";
import { Restaurant, Table } from "@/models";

export const dynamic = "force-dynamic";

export default async function QrTokenEntryPage({
  params,
}: {
  params: Promise<{ qrToken: string }>;
}) {
  const { qrToken } = await params;
  await connectDB();
  await ensureDatabaseSeeded();

  const table = await Table.findOne({
    qrToken,
    isActive: true,
  }).lean();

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

  const restaurant = await Restaurant.findById(table.restaurantId).lean();
  if (!restaurant) {
    redirect("/");
  }

  redirect(
    `/r/${encodeURIComponent(restaurant.slug)}/table/${encodeURIComponent(
      table.tableNumber
    )}?token=${encodeURIComponent(table.qrToken)}`
  );
}
