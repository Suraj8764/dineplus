import { getStore, type SupportMessageRow } from "@/data";
import SupportInbox from "@/components/super-admin/SupportInbox";

export const dynamic = "force-dynamic";

export default async function SuperAdminSupportPage() {
  const store = await getStore();
  const [restaurants, allMessages] = await Promise.all([
    store.restaurants.find(
      {},
      { select: ["name", "slug", "status", "monogram"], sort: { name: 1 } }
    ),
    store.supportMessages.find({}, { sort: { createdAt: -1 }, limit: 1000 }),
  ]);

  const latestByRestaurant = new Map<string, SupportMessageRow>();
  const unreadByRestaurant = new Map<string, number>();

  for (const msg of allMessages) {
    const rid = String(msg.restaurantId);
    if (!latestByRestaurant.has(rid)) latestByRestaurant.set(rid, msg);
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
    if (a.lastMessageAt && b.lastMessageAt) return b.lastMessageAt.localeCompare(a.lastMessageAt);
    if (a.lastMessageAt) return -1;
    if (b.lastMessageAt) return 1;
    return a.restaurantName.localeCompare(b.restaurantName);
  });

  return <SupportInbox initialThreads={threads} />;
}
