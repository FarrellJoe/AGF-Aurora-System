import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isDemoAccountEmail } from "@/modules/auth-access/domain/portal-rbac";
import { getAuthService } from "@/modules/auth-access/services/factory";
import {
  setRefreshCookie,
  setStaffSessionCookie,
} from "@/modules/auth-access/services/http-auth";
import {
  buildLiveStaffSession,
  signStaffSessionToken,
} from "@/modules/auth-access/services/staff-session-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const loginBodySchema = z
  .object({
    login: z.string().min(1, "Login wajib diisi.").max(120),
    sandi: z.string().min(1, "Kata sandi wajib diisi.").max(255),
    preferred_assignment_id: z.string().max(120).optional(),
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
    if (isDemoAccountEmail(body.login)) {
      throw Errors.forbiddenScope(
        "Akun demo tidak diizinkan masuk ke sistem live.",
      );
    }

    const result = await getAuthService().login(body.login, body.sandi);
    const liveSession = buildLiveStaffSession(
      result.actor,
      body.preferred_assignment_id,
    );
    const signedSession = await signStaffSessionToken(liveSession);

    const response = NextResponse.json(
      {
        access_token: result.accessToken,
        token_type: "Bearer",
        session: liveSession,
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
    setStaffSessionCookie(response, signedSession.token, signedSession.expiresAt);
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
