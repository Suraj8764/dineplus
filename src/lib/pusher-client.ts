"use client";

import Pusher from "pusher-js";

let pusherInstance: Pusher | null = null;

/**
 * Browser-side Pusher singleton.
 * Returns null when NEXT_PUBLIC_PUSHER_KEY / NEXT_PUBLIC_PUSHER_CLUSTER are unset,
 * allowing UI screens to fall back cleanly to polling.
 */
export function getPusherClient(): Pusher | null {
  if (typeof window === "undefined") return null;
  const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
  if (!key || !cluster) return null;

  if (!pusherInstance) {
    pusherInstance = new Pusher(key, {
      cluster,
      channelAuthorization: {
        endpoint: "/api/pusher/auth",
        transport: "ajax",
      },
    });
  }
  return pusherInstance;
}

/** Client-side channel name helpers — must stay in sync with src/lib/pusher.ts. */
export const pusherChannels = {
  restaurant: (restaurantId: string) => `private-restaurant-${restaurantId}`,
  kitchen: (restaurantId: string) => `private-kitchen-${restaurantId}`,
  waiter: (restaurantId: string) => `private-waiter-${restaurantId}`,
  public: (restaurantId: string) => `restaurant-${restaurantId}-public`,
  table: (restaurantId: string, tableId: string) => `restaurant-${restaurantId}-table-${tableId}`,
  supportSuperAdmin: () => `private-support-superadmin`,
  supportRestaurant: (restaurantId: string) => `private-support-${restaurantId}`,
};
