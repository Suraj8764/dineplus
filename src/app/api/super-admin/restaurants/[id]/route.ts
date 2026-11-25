import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { Restaurant } from "@/models";
import { handleApiError } from "@/lib/api-utils";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getStaffSession();
    if (!session || session.role !== "super_admin") {
      return NextResponse.json({ error: "Unauthorized Super Admin access" }, { status: 403 });
    }

    const { id } = await params;
    await connectDB();
    const body = await req.json();

    const allowedUpdates = ["status", "subscriptionPlan", "mrr", "tableCount", "isOpen", "name", "cuisineType"];
    const updateObj: Record<string, unknown> = {};

    for (const key of allowedUpdates) {
      if (body[key] !== undefined) {
        updateObj[key] = body[key];
      }
    }

    const updated = await Restaurant.findByIdAndUpdate(id, updateObj, { new: true });
    if (!updated) {
      return NextResponse.json({ error: "Restaurant tenant not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      restaurant: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
