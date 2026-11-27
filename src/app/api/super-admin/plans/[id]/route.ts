import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, handleApiError, parseBody } from "@/lib/api-utils";
import { requirePermission } from "@/lib/auth";
import { objectIdSchema, updatePlanSchema } from "@/lib/schemas";
import { updatePlan } from "@/server/services/plans";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const session = await requirePermission("platform:manage");
    const id = objectIdSchema.parse((await params).id);
    const patch = await parseBody(req, updatePlanSchema);
    await updatePlan({ userId: session.userId, role: session.role }, id, patch, req);
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
