import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requirePermission } from "@/lib/auth";
import { listPlans } from "@/server/services/plans";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requirePermission("platform:manage");
    return NextResponse.json({ plans: await listPlans({ includeInactive: true }) });
  } catch (err) {
    return handleApiError(err);
  }
}
