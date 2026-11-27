import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, handleApiError } from "@/lib/api-utils";
import { requirePermission } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { objectIdSchema } from "@/lib/schemas";
import { resetRestaurantAdmin } from "@/server/services/provisioning";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const session = await requirePermission("platform:manage");
    const id = objectIdSchema.parse((await params).id);
    await enforceRateLimit(req, "inviteAccept", id);
    const result = await resetRestaurantAdmin({ userId: session.userId, role: session.role }, id, req);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
