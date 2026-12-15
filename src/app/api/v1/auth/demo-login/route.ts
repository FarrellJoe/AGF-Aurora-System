import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setStaffSessionCookie } from "@/modules/auth-access/services/http-auth";
import {
  authenticateDemoAccount,
  signStaffSessionToken,
} from "@/modules/auth-access/services/staff-session-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const demoLoginSchema = z
  .object({
    email: z.string().min(1, "Email wajib diisi.").max(120),
    password: z.string().min(1, "Kata sandi wajib diisi.").max(255),
  })
  .strict();

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak valid.");
    }
    const body = demoLoginSchema.parse(raw);
    const session = authenticateDemoAccount(body.email, body.password);
    const signed = await signStaffSessionToken(session);

    const response = NextResponse.json({ session }, { status: 200 });
    setStaffSessionCookie(response, signed.token, signed.expiresAt);
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
