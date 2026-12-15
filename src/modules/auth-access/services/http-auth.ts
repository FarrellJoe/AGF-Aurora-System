import type { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/shared/config/env";
import { Errors } from "@/shared/errors/app-error";

export const REFRESH_COOKIE_NAME = "agf_refresh_token";
export const STAFF_SESSION_COOKIE_NAME = "agf_staf_session";

export function extractBearerToken(request: NextRequest): string {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw Errors.unauthorized("Header Authorization Bearer diperlukan.");
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw Errors.unauthorized("Token akses kosong.");
  }
  return token;
}

export function setRefreshCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date,
): void {
  const env = getEnv();
  response.cookies.set(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "strict",
    path: "/api/v1/auth",
    expires: expiresAt,
  });
}

export function clearRefreshCookie(response: NextResponse): void {
  const env = getEnv();
  response.cookies.set(REFRESH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "strict",
    path: "/api/v1/auth",
    maxAge: 0,
  });
}

export function setStaffSessionCookie(
  response: NextResponse,
  signedToken: string,
  expiresAt: Date,
): void {
  const env = getEnv();
  response.cookies.set(STAFF_SESSION_COOKIE_NAME, signedToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearStaffSessionCookie(response: NextResponse): void {
  const env = getEnv();
  response.cookies.set(STAFF_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
