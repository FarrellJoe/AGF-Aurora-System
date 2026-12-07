import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { setRefreshCookie } from "@/modules/auth-access/services/http-auth";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const loginBodySchema = z
  .object({
    login: z.string().min(1, "Login wajib diisi.").max(120),
    sandi: z.string().min(1, "Kata sandi wajib diisi.").max(255),
  })
  .strict();

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }

    const body = loginBodySchema.parse(rawBody);
    const result = await getAuthService().login(body.login, body.sandi);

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
    return errorResponse(err);
  }
}
