import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { requirePermission } from "@/lib/auth";
import { getPlatformOverview } from "@/server/services/platform-stats";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requirePermission("platform:manage");
    return NextResponse.json(await getPlatformOverview());
  } catch (err) {
    return handleApiError(err);
  }
}
