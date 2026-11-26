import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleApiError } from "@/lib/api-utils";
import { paymentSettleSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = paymentSettleSchema.parse(body);
    await enforceRateLimit(req, "orderPlace", parsed.tableToken || "unknown-table");

    return NextResponse.json(
      {
        error: "Public payment self-settlement is not supported. Ask staff to confirm payment.",
        code: "PAYMENT_VERIFICATION_REQUIRED",
      },
      { status: 409 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
