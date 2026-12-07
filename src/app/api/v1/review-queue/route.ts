import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getSkuMappingRuntime } from "@/modules/sku-mapping/services/factory";
import { errorResponse } from "@/shared/http/response";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "sales_admin"],
    });

    const { service } = getSkuMappingRuntime();
    const data = await service.listOpenReviewQueue(actor);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
