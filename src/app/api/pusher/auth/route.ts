import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth";
import { hasPermission, normalizeRole } from "@/lib/permissions";
import { getPusher } from "@/lib/pusher";

export const dynamic = "force-dynamic";

/**
 * Authorizes Pusher private channels for authenticated staff and super admins.
 * Tenant isolation and role permissions are enforced strictly from the signed session cookie.
 */
export async function POST(req: NextRequest) {
  const pusher = getPusher();
  if (!pusher) {
    return NextResponse.json({ error: "Realtime is not configured" }, { status: 503 });
  }

  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const role = normalizeRole(session.role);
  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let socketId = "";
  let channelName = "";
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await req.json().catch(() => ({}))) as {
      socket_id?: unknown;
      channel_name?: unknown;
    };
    socketId = typeof body.socket_id === "string" ? body.socket_id : "";
    channelName = typeof body.channel_name === "string" ? body.channel_name : "";
  } else {
    const text = await req.text();
    const params = new URLSearchParams(text);
    socketId = params.get("socket_id") ?? "";
    channelName = params.get("channel_name") ?? "";
  }

  if (!socketId || !channelName) {
    return NextResponse.json({ error: "Missing socket_id or channel_name" }, { status: 400 });
  }

  let authorized = false;

  if (channelName === "private-support-superadmin") {
    authorized = role === "super_admin";
  } else if (channelName.startsWith("private-support-")) {
    const rid = channelName.slice("private-support-".length);
    authorized =
      role === "super_admin" ||
      (session.restaurantId === rid && hasPermission(role, "settings:read"));
  } else if (channelName.startsWith("private-restaurant-")) {
    const rid = channelName.slice("private-restaurant-".length);
    authorized =
      role !== "super_admin" &&
      session.restaurantId === rid &&
      hasPermission(role, "orders:read");
  } else if (channelName.startsWith("private-kitchen-")) {
    const rid = channelName.slice("private-kitchen-".length);
    authorized =
      role !== "super_admin" &&
      session.restaurantId === rid &&
      hasPermission(role, "kitchen:view");
  } else if (channelName.startsWith("private-waiter-")) {
    const rid = channelName.slice("private-waiter-".length);
    authorized =
      role !== "super_admin" &&
      session.restaurantId === rid &&
      hasPermission(role, "floor:view");
  }

  if (!authorized) {
    return NextResponse.json({ error: "Forbidden channel" }, { status: 403 });
  }

  const authResponse = pusher.authorizeChannel(socketId, channelName);
  return NextResponse.json(authResponse);
}
