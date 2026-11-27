"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { requireStaffSession } from "@/lib/auth";
import { emitMenuUpdated, emitTableUpdated } from "@/lib/realtime";
import { MenuItem, Table } from "@/models";
import type { TableStatus } from "@/models/Table";

export async function toggleDishAvailabilityAction(
  itemId: string,
  isAvailable: boolean
) {
  const session = await requireStaffSession(["owner", "manager"]);
  await connectDB();

  const updated = await MenuItem.findOneAndUpdate(
    { _id: itemId, restaurantId: session.restaurantId },
    { $set: { isAvailable } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new Error("Dish not found in your restaurant");
  }

  await emitMenuUpdated(session.restaurantId);
  revalidatePath("/admin");
  return { ok: true, isAvailable: updated.isAvailable };
}

export async function updateTableStatusAction(
  tableId: string,
  status: TableStatus
) {
  const session = await requireStaffSession(["owner", "manager", "waiter"]);
  await connectDB();

  const updated = await Table.findOneAndUpdate(
    { _id: tableId, restaurantId: session.restaurantId },
    {
      $set: {
        status,
        ...(status === "available" ? { currentGuestCount: 0 } : {}),
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    throw new Error("Table not found in your restaurant");
  }

  await emitTableUpdated(session.restaurantId, updated);
  revalidatePath("/admin");
  return { ok: true, status: updated.status };
}
