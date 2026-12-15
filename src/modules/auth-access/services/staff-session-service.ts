import { jwtVerify, SignJWT } from "jose";
import type { NextRequest } from "next/server";
import { getEnv } from "@/shared/config/env";
import { Errors } from "@/shared/errors/app-error";
import {
  DEMO_ACCOUNTS,
  PERAN_LABEL,
  getActiveAssignment,
} from "../domain/portal-rbac";
import {
  ZONA_LABEL,
  type AuthenticatedActor,
  type StaffAssignment,
  type StaffSession,
} from "../domain/types";
import { STAFF_SESSION_COOKIE_NAME } from "./http-auth";

const SESSION_ISSUER = "agf-staf-session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 jam kerja

function getSecretBytes(): Uint8Array {
  return new TextEncoder().encode(getEnv().JWT_SECRET);
}

/**
 * Mode prototipe/demo aktif hanya ketika NEXT_PUBLIC_DEMO_MODE tidak disetel ke "false".
 * Pada deployment produksi live, set NEXT_PUBLIC_DEMO_MODE="false" untuk mematikan endpoint demo-login.
 */
export function isDemoModeEnabled(): boolean {
  return (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true").toLowerCase() !== "false";
}

export function authenticateDemoAccount(
  emailInput: string,
  password: string,
): StaffSession {
  if (!isDemoModeEnabled()) {
    throw Errors.forbiddenScope("Mode demo dinonaktifkan pada lingkungan ini.");
  }
  const normalizedEmail = emailInput.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalizedEmail);
  if (!account || account.password !== password) {
    throw Errors.unauthorized("Email atau kata sandi akun demo tidak cocok.");
  }
  const firstActive = account.assignments.find((a) => a.aktif);
  if (!firstActive) {
    throw Errors.forbiddenRole("Akun demo tidak memiliki penugasan aktif.");
  }
  return {
    accountId: account.accountId,
    login: account.email,
    nama: account.nama,
    mode: "demo",
    activeAssignmentId: firstActive.id,
    assignments: account.assignments.map((a) => ({ ...a })),
  };
}

export function buildLiveStaffSession(
  actor: AuthenticatedActor,
  preferredAssignmentId?: string | null,
): StaffSession {
  const assignments: StaffAssignment[] = actor.peran.map((peran) => ({
    id: `live-${actor.penggunaId}-${peran}`,
    peran,
    labelPeran: PERAN_LABEL[peran] ?? peran,
    zonaKode: peran === "warehouse" || peran === "fulfillment" ? "AGF-JADI" : null,
    zonaLabel:
      peran === "warehouse" || peran === "fulfillment"
        ? ZONA_LABEL["AGF-JADI"]
        : peran === "owner"
          ? "Semua zona"
          : null,
    tokoScope: actor.tokoScope,
    aktif: true,
  }));

  const preferred = preferredAssignmentId
    ? assignments.find((a) => a.id === preferredAssignmentId && a.aktif)
    : undefined;

  return {
    accountId: actor.penggunaId,
    login: actor.login,
    nama: actor.nama,
    mode: "live",
    activeAssignmentId: preferred?.id ?? assignments[0]?.id ?? "",
    assignments,
  };
}

export function switchSessionAssignment(
  session: StaffSession,
  assignmentId: string,
): StaffSession {
  const target = session.assignments.find((a) => a.id === assignmentId && a.aktif);
  if (!target) {
    throw Errors.forbiddenRole(
      "Penugasan yang dipilih tidak terdaftar atau tidak aktif pada akun Anda.",
    );
  }
  return {
    ...session,
    // Identitas akun (accountId, login, mode) tetap tidak berubah saat ganti peran
    activeAssignmentId: target.id,
  };
}

export async function signStaffSessionToken(
  session: StaffSession,
  now: Date = new Date(),
): Promise<{ token: string; expiresAt: Date }> {
  const iat = Math.floor(now.getTime() / 1000);
  const exp = iat + SESSION_TTL_SECONDS;
  const token = await new SignJWT({
    login: session.login,
    nama: session.nama,
    mode: session.mode,
    activeAssignmentId: session.activeAssignmentId,
    assignments: session.assignments,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(SESSION_ISSUER)
    .setSubject(String(session.accountId))
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(getSecretBytes());

  return { token, expiresAt: new Date(exp * 1000) };
}

export async function verifyStaffSessionToken(
  token: string,
  now?: Date,
): Promise<StaffSession | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretBytes(), {
      issuer: SESSION_ISSUER,
      algorithms: ["HS256"],
      currentDate: now,
    });
    const accountId = Number(payload.sub);
    if (!Number.isInteger(accountId) || accountId <= 0) return null;

    const mode = payload.mode === "live" ? "live" : payload.mode === "demo" ? "demo" : null;
    if (!mode) return null;
    if (mode === "demo" && !isDemoModeEnabled()) return null;

    const assignments = Array.isArray(payload.assignments)
      ? (payload.assignments as StaffAssignment[])
      : [];
    const activeAssignmentId =
      typeof payload.activeAssignmentId === "string" ? payload.activeAssignmentId : "";

    const session: StaffSession = {
      accountId,
      login: typeof payload.login === "string" ? payload.login : "",
      nama: typeof payload.nama === "string" ? payload.nama : "",
      mode,
      activeAssignmentId,
      assignments,
    };

    if (!getActiveAssignment(session)) return null;
    return session;
  } catch {
    return null;
  }
}

export async function resolveStaffSessionFromRequest(
  request: NextRequest,
): Promise<StaffSession | null> {
  const rawCookie = request.cookies.get(STAFF_SESSION_COOKIE_NAME)?.value;
  if (!rawCookie) return null;
  return verifyStaffSessionToken(rawCookie);
}

export async function requireStaffSession(request: NextRequest): Promise<StaffSession> {
  const session = await resolveStaffSessionFromRequest(request);
  if (!session) {
    throw Errors.unauthorized("Sesi staf tidak ditemukan atau telah berakhir. Silakan masuk kembali.");
  }
  return session;
}
