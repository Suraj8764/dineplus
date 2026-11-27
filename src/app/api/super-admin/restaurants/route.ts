import { NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, handleApiError, parseBody } from "@/lib/api-utils";
import { requirePermission } from "@/lib/auth";
import { provisionRestaurantSchema, restaurantListQuerySchema } from "@/lib/schemas";
import { listRestaurants } from "@/server/services/platform-stats";
import { provisionRestaurant } from "@/server/services/provisioning";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requirePermission("platform:manage");
    const query = restaurantListQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
    return NextResponse.json(await listRestaurants(query));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const session = await requirePermission("platform:manage");
    const input = await parseBody(req, provisionRestaurantSchema);
    const result = await provisionRestaurant({ userId: session.userId, role: session.role }, input, req);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
