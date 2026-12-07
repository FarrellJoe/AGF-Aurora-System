import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import {
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
  setRefreshCookie,
} from "@/modules/auth-access/services/http-auth";
import { errorResponse } from "@/shared/http/response";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value ?? "";
    const result = await getAuthService().refresh(refreshToken);

    const response = NextResponse.json(
      {
        access_token: result.accessToken,
        token_type: "Bearer",
        pengguna: {
          id: result.actor.penggunaId,
          login: result.actor.login,
          nama: result.actor.nama,
          peran: result.actor.peran,
          toko_scope: result.actor.tokoScope,
        },
      },
      { status: 200 },
    );

    setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
    return response;
  } catch (err) {
    const response = errorResponse(err);
    clearRefreshCookie(response);
    return response;
  }
}
