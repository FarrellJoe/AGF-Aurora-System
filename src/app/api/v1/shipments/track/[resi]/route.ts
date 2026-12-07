import { NextRequest, NextResponse } from "next/server";
import { getFulfillmentRuntime } from "@/modules/shipping-fulfillment/services/factory";
import { errorResponse } from "@/shared/http/response";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ resi: string }> },
): Promise<NextResponse> {
  try {
    const { resi } = await context.params;
    const { service } = getFulfillmentRuntime();
    const tracking = await service.trackByResi(resi);
    return NextResponse.json(tracking, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
