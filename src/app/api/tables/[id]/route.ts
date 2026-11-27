import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import {
  buildTableQrUrl,
  generateQrDataUrl,
  generateQrSvg,
  generateTableQrToken,
} from "@/lib/qr";
import { emitTableUpdated } from "@/lib/realtime";
import { tableUpdateSchema } from "@/lib/validation";
import { Restaurant, Table } from "@/models";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession(["owner", "manager", "waiter"]);
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = tableUpdateSchema.parse(body);

    const table = await Table.findOne({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    const restaurant = await Restaurant.findById(session.restaurantId).lean();

    if (parsed.label) table.label = parsed.label;
    if (parsed.zone) table.zone = parsed.zone;
    if (parsed.capacity) table.capacity = parsed.capacity;
    if (parsed.status) table.status = parsed.status;
    if (typeof parsed.isActive === "boolean") table.isActive = parsed.isActive;
    if (parsed.regenerateQr && restaurant) {
      table.qrToken = generateTableQrToken(restaurant.slug, table.tableNumber);
    }

    await table.save();

    const origin = new URL(req.url).origin;
    const qrUrl = restaurant
      ? buildTableQrUrl(
          restaurant.slug,
          table.tableNumber,
          table.qrToken,
          origin
        )
      : "";
    const [qrSvg, qrDataUrl] = qrUrl
      ? await Promise.all([generateQrSvg(qrUrl), generateQrDataUrl(qrUrl)])
      : ["", ""];

    const enriched = { ...table.toObject(), qrUrl, qrSvg, qrDataUrl };
    await emitTableUpdated(session.restaurantId, enriched);

    return NextResponse.json({ table: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();
    const { id } = await context.params;

    const deleted = await Table.findOneAndDelete({
      _id: id,
      restaurantId: session.restaurantId,
    });
    if (!deleted) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
