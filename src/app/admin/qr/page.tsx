import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { Table } from "@/models";
import { generateQrDataUrl } from "@/lib/qr";
import QRStudio from "@/components/admin/QRStudio";

export const dynamic = "force-dynamic";

export default async function QRPage() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");

  await connectDB();
  const tables = await Table.find({ restaurantId: session.restaurantId }).sort({ tableNumber: 1 }).lean();

  const tablesWithQr = await Promise.all(
    (tables as unknown as Record<string, unknown>[]).map(async (t) => {
      let qrDataUrl = "";
      try {
        const url = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/t/${t.qrToken as string}`;
        qrDataUrl = await generateQrDataUrl(url);
      } catch {}
      return {
        _id: String(t._id),
        number: String(t.tableNumber ?? ""),
        label: (t.label as string) ?? undefined,
        status: (t.status as string) ?? "available",
        qrToken: (t.qrToken as string) ?? "",
        qrDataUrl,
      };
    })
  );

  return <QRStudio tables={tablesWithQr} restaurantSlug={session.restaurantSlug} />;
}
