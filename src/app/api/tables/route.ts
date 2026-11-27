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
import { tableCreateSchema } from "@/lib/validation";
import { Restaurant, Table } from "@/models";

export async function GET(req: NextRequest) {
  try {
    const session = await requireStaffSession([
      "owner",
      "manager",
      "kitchen",
      "waiter",
    ]);
    await connectDB();

    const origin = new URL(req.url).origin;
    const [restaurant, tables] = await Promise.all([
      Restaurant.findById(session.restaurantId).lean(),
      Table.find({ restaurantId: session.restaurantId })
        .sort({ tableNumber: 1 })
        .lean(),
    ]);

    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found" },
        { status: 404 }
      );
    }

    const enriched = await Promise.all(
      tables.map(async (t) => {
        const qrUrl = buildTableQrUrl(
          restaurant.slug,
          t.tableNumber,
          t.qrToken,
          origin
        );
        const [qrSvg, qrDataUrl] = await Promise.all([
          generateQrSvg(qrUrl),
          generateQrDataUrl(qrUrl),
        ]);
        return {
          ...t,
          qrUrl,
          qrSvg,
          qrDataUrl,
        };
      })
    );

    return NextResponse.json({ tables: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireStaffSession(["owner", "manager"]);
    await connectDB();

    const body = await req.json();
    const parsed = tableCreateSchema.parse(body);

    const padded = parsed.tableNumber.trim().padStart(2, "0");
    const existing = await Table.findOne({
      restaurantId: session.restaurantId,
      tableNumber: padded,
    });
    if (existing) {
      return NextResponse.json(
        { error: `Table ${padded} already exists` },
        { status: 409 }
      );
    }

    const restaurant = await Restaurant.findById(session.restaurantId).lean();
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const table = await Table.create({
      restaurantId: session.restaurantId,
      tableNumber: padded,
      label: parsed.label?.trim() || `Table ${padded}`,
      zone: parsed.zone,
      capacity: parsed.capacity,
      status: "available",
      qrToken: generateTableQrToken(restaurant.slug, padded),
    });

    const origin = new URL(req.url).origin;
    const qrUrl = buildTableQrUrl(
      restaurant.slug,
      table.tableNumber,
      table.qrToken,
      origin
    );
    const [qrSvg, qrDataUrl] = await Promise.all([
      generateQrSvg(qrUrl),
      generateQrDataUrl(qrUrl),
    ]);

    const enriched = { ...table.toObject(), qrUrl, qrSvg, qrDataUrl };
    await emitTableUpdated(session.restaurantId, enriched);

    return NextResponse.json({ table: enriched }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
