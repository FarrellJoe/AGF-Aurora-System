import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setStaffSessionCookie } from "@/modules/auth-access/services/http-auth";
import {
  requireStaffSession,
  signStaffSessionToken,
  switchSessionAssignment,
} from "@/modules/auth-access/services/staff-session-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const switchSchema = z
  .object({
    assignmentId: z.string().min(1, "ID penugasan wajib diisi."),
  })
  .strict();

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const current = await requireStaffSession(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak valid.");
    }
    const body = switchSchema.parse(raw);
    const updated = switchSessionAssignment(current, body.assignmentId);
    const signed = await signStaffSessionToken(updated);

    const response = NextResponse.json({ session: updated }, { status: 200 });
    setStaffSessionCookie(response, signed.token, signed.expiresAt);
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
