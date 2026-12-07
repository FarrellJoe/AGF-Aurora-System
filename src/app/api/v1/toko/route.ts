import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { errorResponse } from "@/shared/http/response";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const authService = getAuthService();
    const actor = await authService.authenticateFromBearer(token, {
      requiredRoles: ["owner", "sales_admin", "fulfillment", "warehouse", "demo_tester"],
    });
    const data = await authService.listAccessibleToko(actor);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
