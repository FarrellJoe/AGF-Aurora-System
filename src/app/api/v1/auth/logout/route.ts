import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import {
  clearRefreshCookie,
  clearStaffSessionCookie,
  REFRESH_COOKIE_NAME,
} from "@/modules/auth-access/services/http-auth";
import { errorResponse } from "@/shared/http/response";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value ?? null;
    if (refreshToken) {
      try {
        await getAuthService().logout(refreshToken);
      } catch {
        // Jika DB live tidak aktif (mis. sesi demo), tetap bersihkan cookie sesi
      }
    }

    const response = NextResponse.json({ status: "keluar" }, { status: 200 });
    clearRefreshCookie(response);
    clearStaffSessionCookie(response);
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
