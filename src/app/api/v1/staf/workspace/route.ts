import { NextRequest, NextResponse } from "next/server";
import { buildPortalWorkspaceSummary } from "@/modules/auth-access/services/portal-summary-service";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import { errorResponse } from "@/shared/http/response";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    const summary = buildPortalWorkspaceSummary(session);
    return NextResponse.json({ session, summary }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
