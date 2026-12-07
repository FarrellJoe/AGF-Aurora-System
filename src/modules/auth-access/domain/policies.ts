import { AppError, Errors } from "@/shared/errors/app-error";
import type {
  AuthenticatedActor,
  PenugasanPeranEntity,
  Peran,
  TokoSummary,
} from "./types";

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 menit

export interface RateLimitEvaluation {
  blocked: boolean;
  retryAfterSeconds: number;
}

/**
 * Evaluasi rate limit login sesuai PRD 11.5:
 * 5 percobaan gagal dalam 15 menit per akun akan menunda login berikutnya.
 */
export function evaluateLoginRateLimit(
  recentFailedAt: Date[],
  now: Date,
): RateLimitEvaluation {
  const windowStartMs = now.getTime() - LOGIN_WINDOW_MS;
  const inWindow = recentFailedAt
    .filter((d) => d.getTime() >= windowStartMs)
    .sort((a, b) => a.getTime() - b.getTime());

  if (inWindow.length < MAX_FAILED_LOGIN_ATTEMPTS) {
    return { blocked: false, retryAfterSeconds: 0 };
  }

  const oldestInWindow = inWindow[inWindow.length - MAX_FAILED_LOGIN_ATTEMPTS];
  const unlockAtMs = (oldestInWindow?.getTime() ?? now.getTime()) + LOGIN_WINDOW_MS;
  const retryAfterSeconds = Math.max(1, Math.ceil((unlockAtMs - now.getTime()) / 1000));
  return { blocked: true, retryAfterSeconds };
}

/**
 * Hitung daftar peran unik dan cakupan toko dari penugasan_peran di database.
 * Jika salah satu penugasan memiliki peran 'owner' atau tokoId === null, tokoScope = null (semua toko).
 */
export function deriveRoleAndScope(assignments: PenugasanPeranEntity[]): {
  peran: Peran[];
  tokoScope: number[] | null;
} {
  const roles = Array.from(new Set(assignments.map((a) => a.peran)));
  const hasGlobal = assignments.some((a) => a.peran === "owner" || a.tokoId === null);
  if (hasGlobal) {
    return { peran: roles, tokoScope: null };
  }
  const tokoIds = Array.from(
    new Set(
      assignments
        .map((a) => a.tokoId)
        .filter((id): id is number => typeof id === "number"),
    ),
  ).sort((a, b) => a - b);
  return { peran: roles, tokoScope: tokoIds };
}

export function hasAnyRole(actor: AuthenticatedActor, allowed: readonly Peran[]): boolean {
  return actor.peran.some((role) => allowed.includes(role));
}

export function assertHasRole(
  actor: AuthenticatedActor,
  allowed: readonly Peran[],
  message?: string,
): void {
  if (!hasAnyRole(actor, allowed)) {
    throw Errors.forbiddenRole(message);
  }
}

export function isTokoInScope(actor: AuthenticatedActor, tokoId: number): boolean {
  if (actor.peran.includes("owner") || actor.tokoScope === null) {
    return true;
  }
  return actor.tokoScope.includes(tokoId);
}

/**
 * Sesuai UAT-10 & PRD 12.3:
 * Admin yang mencoba mengakses resource toko di luar cakupannya mendapat 404 NOT_FOUND
 * (atau 403 FORBIDDEN_SCOPE bila mode='forbidden' eksplisit diminta).
 */
export function assertTokoAccess(
  actor: AuthenticatedActor,
  tokoId: number,
  mode: "not_found" | "forbidden" = "not_found",
): void {
  if (!isTokoInScope(actor, tokoId)) {
    if (mode === "forbidden") {
      throw Errors.forbiddenScope("Anda tidak memiliki akses ke toko ini.");
    }
    throw Errors.notFound("Data tidak ditemukan dalam cakupan toko Anda.");
  }
}

/**
 * Sesuai UAT-11 & PRD 11.2:
 * - Owner boleh menjalankan simulator di toko produksi maupun toko uji.
 * - Demo Tester hanya boleh menjalankan simulator di toko uji (mode_uji = true);
 *   di toko produksi ditolak dengan 403 FORBIDDEN_SCOPE.
 * - Peran lain ditolak dengan 403 FORBIDDEN_ROLE.
 */
export function assertCanRunSimulatorOnToko(
  actor: AuthenticatedActor,
  toko: TokoSummary,
): void {
  if (actor.peran.includes("owner")) {
    return;
  }
  if (!actor.peran.includes("demo_tester")) {
    throw Errors.forbiddenRole("Hanya Owner atau Demo Tester yang dapat menjalankan simulator.");
  }
  if (!toko.modeUji) {
    throw Errors.forbiddenScope(
      "Demo Tester tidak diizinkan menjalankan simulator pada toko produksi.",
    );
  }
  assertTokoAccess(actor, toko.id, "forbidden");
}

export function canDecryptRecipientPii(actor: AuthenticatedActor): boolean {
  return hasAnyRole(actor, ["owner", "sales_admin", "fulfillment"]);
}

export function assertCanMutateProductionOrder(
  actor: AuthenticatedActor,
  toko: TokoSummary,
): void {
  if (actor.peran.includes("owner")) return;
  const isOnlyDemoTester =
    actor.peran.length > 0 && actor.peran.every((r) => r === "demo_tester");
  if (isOnlyDemoTester && !toko.modeUji) {
    throw new AppError(
      403,
      "FORBIDDEN_SCOPE",
      "Demo Tester tidak dapat mengubah pesanan produksi.",
    );
  }
}
