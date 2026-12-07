import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getOrderRuntime } from "@/modules/order-management/services/factory";
import { errorResponse } from "@/shared/http/response";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token);

    const kanalRaw = request.nextUrl.searchParams.get("kanal");
    const kanal = kanalRaw
      ? kanalRaw
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : undefined;

    const { service } = getOrderRuntime();
    const summary = await service.getSummary(actor, kanal);
    return NextResponse.json(summary, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
