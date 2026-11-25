import type { Server as SocketIOServer } from "socket.io";

declare global {
  var __velouteIO: SocketIOServer | undefined;
}

export function getRealtimeIO(): SocketIOServer | undefined {
  return globalThis.__velouteIO;
}

export function restaurantRoom(restaurantId: string): string {
  return `restaurant:${restaurantId}`;
}

export function staffRoom(restaurantId: string): string {
  return `restaurant:${restaurantId}:staff`;
}

export function kitchenRoom(restaurantId: string): string {
  return `restaurant:${restaurantId}:kitchen`;
}

export function waiterRoom(restaurantId: string): string {
  return `restaurant:${restaurantId}:waiter`;
}

export function tableRoom(restaurantId: string, tableId: string): string {
  return `restaurant:${restaurantId}:table:${tableId}`;
}

export function emitOrderPlaced(restaurantId: string, tableId: string, order: unknown) {
  const io = getRealtimeIO();
  if (!io) return;
  io.to(staffRoom(restaurantId)).emit("order:new", order);
  io.to(tableRoom(restaurantId, tableId)).emit("order:updated", order);
}

export function emitOrderUpdated(
  restaurantId: string,
  tableId: string,
  order: unknown,
  options?: { notifyKitchen?: boolean; notifyWaiterReady?: boolean }
) {
  const io = getRealtimeIO();
  if (!io) return;
  io.to(staffRoom(restaurantId)).emit("order:updated", order);
  io.to(tableRoom(restaurantId, tableId)).emit("order:updated", order);

  if (options?.notifyKitchen) {
    io.to(kitchenRoom(restaurantId)).emit("kitchen:order", order);
  } else {
    io.to(kitchenRoom(restaurantId)).emit("order:updated", order);
  }

  if (options?.notifyWaiterReady) {
    io.to(waiterRoom(restaurantId)).emit("waiter:ready", order);
    io.to(staffRoom(restaurantId)).emit("waiter:ready", order);
  }
}

export function emitServiceRequest(
  restaurantId: string,
  tableId: string,
  event: "service:requested" | "service:updated",
  payload: unknown
) {
  const io = getRealtimeIO();
  if (!io) return;
  io.to(staffRoom(restaurantId)).emit(event, payload);
  io.to(waiterRoom(restaurantId)).emit(event, payload);
  io.to(tableRoom(restaurantId, tableId)).emit(event, payload);
}

export function emitTableUpdated(restaurantId: string, table: unknown) {
  const io = getRealtimeIO();
  if (!io) return;
  io.to(staffRoom(restaurantId)).emit("table:updated", table);
  io.to(waiterRoom(restaurantId)).emit("table:updated", table);
}

export function emitSettingsUpdated(restaurantId: string, settings: unknown) {
  const io = getRealtimeIO();
  if (!io) return;
  io.to(restaurantRoom(restaurantId)).emit("settings:updated", settings);
  io.to(staffRoom(restaurantId)).emit("settings:updated", settings);
}

export function emitMenuUpdated(restaurantId: string) {
  const io = getRealtimeIO();
  if (!io) return;
  io.to(restaurantRoom(restaurantId)).emit("menu:updated", { restaurantId });
  io.to(staffRoom(restaurantId)).emit("menu:updated", { restaurantId });
}
