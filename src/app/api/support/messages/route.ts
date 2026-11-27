import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore, type SupportMessageRow } from "@/data";
import { assertSameOrigin, handleApiError, parseBody } from "@/lib/api-utils";
import { getStaffSession } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { ForbiddenError, hasPermission, normalizeRole } from "@/lib/permissions";
import { emitSupportMessage } from "@/lib/pusher";
import { getTenantDb, getTenantDbForPlatform } from "@/lib/tenant-db";

export const dynamic = "force-dynamic";

const sendMessageSchema = z.object({
  message: z.string().trim().min(1, "Message cannot be empty").max(2000, "Message is too long"),
  restaurantId: z.string().trim().optional(),
});

export interface SerializedSupportMessage {
  _id: string;
  restaurantId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderSide: "restaurant" | "super_admin";
  message: string;
  readBySuperAdmin: boolean;
  readByAdmin: boolean;
  createdAt: string;
}

function serializeMessage(m: SupportMessageRow): SerializedSupportMessage {
  return {
    _id: String(m._id),
    restaurantId: String(m.restaurantId),
    senderId: String(m.senderId),
    senderName: m.senderName,
    senderRole: m.senderRole,
    senderSide: m.senderSide,
    message: m.message,
    readBySuperAdmin: Boolean(m.readBySuperAdmin),
    readByAdmin: Boolean(m.readByAdmin),
    createdAt: m.createdAt instanceof Date ? m.createdAt.toISOString() : String(m.createdAt),
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const role = normalizeRole(session.role);
    if (!role) throw new ForbiddenError();

    // Super Admin view: either a single restaurant thread or the full inbox list
    if (role === "super_admin") {
      const store = await getStore();
      const restaurantId = req.nextUrl.searchParams.get("restaurantId")?.trim();

      if (restaurantId) {
        const restaurant = await store.restaurants.findById(restaurantId, {
          select: ["name", "slug", "status", "monogram", "phone"],
        });
        if (!restaurant) {
          throw new HttpError(404, "Restaurant not found");
        }
        const db = await getTenantDbForPlatform(session, restaurantId);
        const rows = await db.supportMessages.find({}, { sort: { createdAt: 1 }, limit: 200 });
        return NextResponse.json({
          restaurant: {
            _id: restaurant._id,
            name: restaurant.name,
            slug: restaurant.slug,
            status: restaurant.status,
            monogram: restaurant.monogram,
            phone: restaurant.phone,
          },
          messages: rows.map(serializeMessage),
        });
      }

      const [restaurants, allMessages] = await Promise.all([
        store.restaurants.find(
          {},
          {
            select: ["name", "slug", "status", "monogram"],
            sort: { name: 1 },
          }
        ),
        store.supportMessages.find({}, { sort: { createdAt: -1 }, limit: 1000 }),
      ]);

      const latestByRestaurant = new Map<string, SupportMessageRow>();
      const unreadByRestaurant = new Map<string, number>();

      for (const msg of allMessages) {
        const rid = String(msg.restaurantId);
        if (!latestByRestaurant.has(rid)) {
          latestByRestaurant.set(rid, msg);
        }
        if (msg.senderSide === "restaurant" && !msg.readBySuperAdmin) {
          unreadByRestaurant.set(rid, (unreadByRestaurant.get(rid) ?? 0) + 1);
        }
      }

      const threads = restaurants.map((r) => {
        const rid = String(r._id);
        const last = latestByRestaurant.get(rid);
        return {
          restaurantId: rid,
          restaurantName: r.name,
          restaurantSlug: r.slug,
          status: r.status,
          monogram: r.monogram,
          lastMessage: last?.message ?? null,
          lastSenderName: last?.senderName ?? null,
          lastSenderSide: last?.senderSide ?? null,
          lastMessageAt: last
            ? last.createdAt instanceof Date
              ? last.createdAt.toISOString()
              : String(last.createdAt)
            : null,
          unreadCount: unreadByRestaurant.get(rid) ?? 0,
        };
      });

      threads.sort((a, b) => {
        if (a.unreadCount !== b.unreadCount && (a.unreadCount === 0 || b.unreadCount === 0)) {
          return b.unreadCount - a.unreadCount;
        }
        if (a.lastMessageAt && b.lastMessageAt) {
          return b.lastMessageAt.localeCompare(a.lastMessageAt);
        }
        if (a.lastMessageAt) return -1;
        if (b.lastMessageAt) return 1;
        return a.restaurantName.localeCompare(b.restaurantName);
      });

      const totalUnread = threads.reduce((sum, t) => sum + t.unreadCount, 0);
      return NextResponse.json({ threads, totalUnread });
    }

    // Restaurant Admin / Manager view: scoped strictly to their tenant
    if (!hasPermission(role, "settings:read")) {
      throw new ForbiddenError("Only restaurant admins and managers can access support chat");
    }

    const db = await getTenantDb(session);
    const rows = await db.supportMessages.find({}, { sort: { createdAt: 1 }, limit: 200 });
    const messages = rows.map(serializeMessage);
    const unreadCount = messages.filter(
      (m) => m.senderSide === "super_admin" && !m.readByAdmin
    ).length;

    return NextResponse.json({ messages, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const role = normalizeRole(session.role);
    if (!role) throw new ForbiddenError();

    const parsed = await parseBody(req, sendMessageSchema);

    if (role === "super_admin") {
      const targetRestaurantId = parsed.restaurantId;
      if (!targetRestaurantId) {
        throw new HttpError(400, "restaurantId is required for Super Admin replies");
      }
      const store = await getStore();
      const restaurant = await store.restaurants.findById(targetRestaurantId, { select: ["name"] });
      if (!restaurant) {
        throw new HttpError(404, "Restaurant not found");
      }

      const db = await getTenantDbForPlatform(session, targetRestaurantId);
      const created = await db.supportMessages.create({
        senderId: session.userId,
        senderName: session.name || "Super Admin",
        senderRole: role,
        senderSide: "super_admin",
        message: parsed.message,
        readBySuperAdmin: true,
        readByAdmin: false,
      });

      const serialized = serializeMessage(created);
      await emitSupportMessage(targetRestaurantId, serialized);
      return NextResponse.json({ message: serialized }, { status: 201 });
    }

    if (!hasPermission(role, "settings:read")) {
      throw new ForbiddenError("Only restaurant admins and managers can send support messages");
    }

    const db = await getTenantDb(session);
    const created = await db.supportMessages.create({
      senderId: session.userId,
      senderName: session.name || "Restaurant Admin",
      senderRole: role,
      senderSide: "restaurant",
      message: parsed.message,
      readBySuperAdmin: false,
      readByAdmin: true,
    });

    const serialized = serializeMessage(created);
    await emitSupportMessage(session.restaurantId, serialized);
    return NextResponse.json({ message: serialized }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
