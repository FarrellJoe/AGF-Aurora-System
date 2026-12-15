import { NextRequest, NextResponse } from "next/server";
import {
  isDemoModeEnabled,
  resolveStaffSessionFromRequest,
} from "@/modules/auth-access/services/staff-session-service";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveStaffSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      {
        authenticated: false,
        session: null,
        demoModeEnabled: isDemoModeEnabled(),
      },
      { status: 401 },
    );
  }
  return NextResponse.json(
    {
      authenticated: true,
      session,
      demoModeEnabled: isDemoModeEnabled(),
    },
    { status: 200 },
  );
}
