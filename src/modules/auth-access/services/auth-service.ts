import { Errors } from "@/shared/errors/app-error";
import {
  assertHasRole,
  assertTokoAccess,
  deriveRoleAndScope,
  evaluateLoginRateLimit,
  LOGIN_WINDOW_MS,
} from "../domain/policies";
import { isDemoAccountEmail } from "../domain/portal-rbac";
import type {
  AuditWriter,
  AuthRepository,
  Clock,
  PasswordHasher,
  TokenSigner,
} from "../domain/ports";
import type {
  AuthenticatedActor,
  LoginResult,
  Peran,
  TokoSummary,
} from "../domain/types";

export interface AuthServiceDeps {
  repo: AuthRepository;
  hasher: PasswordHasher;
  signer: TokenSigner;
  clock: Clock;
  audit: AuditWriter;
  refreshTokenTtlDays: number;
}

export class AuthService {
  constructor(private readonly deps: AuthServiceDeps) {}

  async login(loginInput: string, sandi: string): Promise<LoginResult> {
    const login = loginInput.trim().toLowerCase();
    if (isDemoAccountEmail(login)) {
      throw Errors.forbiddenScope(
        "Akun demo tidak diizinkan masuk ke sistem live.",
      );
    }
    const now = this.deps.clock.now();
    const windowStart = new Date(now.getTime() - LOGIN_WINDOW_MS);

    const recentFailures = await this.deps.repo.findRecentFailedLogins(login, windowStart);
    const rateLimit = evaluateLoginRateLimit(recentFailures, now);
    if (rateLimit.blocked) {
      throw Errors.rateLimited(
        `Terlalu banyak percobaan login gagal. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
        rateLimit.retryAfterSeconds,
      );
    }

    const user = await this.deps.repo.findPenggunaByLogin(login);
    if (!user || user.status !== "aktif") {
      await this.deps.repo.recordFailedLogin(login, now);
      throw Errors.unauthorized("Login atau kata sandi salah.");
    }

    const validPassword = await this.deps.hasher.verify(user.hashSandi, sandi);
    if (!validPassword) {
      await this.deps.repo.recordFailedLogin(login, now);
      throw Errors.unauthorized("Login atau kata sandi salah.");
    }

    await this.deps.repo.clearFailedLogins(login);

    const assignments = await this.deps.repo.findPenugasanByPenggunaId(user.id);
    const { peran, tokoScope } = deriveRoleAndScope(assignments);
    if (peran.length === 0) {
      throw Errors.forbiddenRole("Akun belum memiliki penugasan peran.");
    }

    const actor: AuthenticatedActor = {
      penggunaId: user.id,
      login: user.login,
      nama: user.nama,
      peran,
      tokoScope,
    };

    const accessToken = await this.deps.signer.signAccessToken(
      {
        sub: String(user.id),
        nama: user.nama,
        peran,
        toko_scope: tokoScope,
      },
      now,
    );

    const { raw: refreshToken, hash: refreshHash } =
      this.deps.signer.generateRefreshToken();
    const refreshExpiresAt = new Date(
      now.getTime() + this.deps.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    );

    await this.deps.repo.createSesi({
      penggunaId: user.id,
      refreshHash,
      kedaluwarsaAt: refreshExpiresAt,
    });

    await this.deps.audit.write({
      pelakuId: user.id,
      aksi: "auth.login",
      ref: `pengguna:${user.id}`,
      perubahan: { peran },
      waktu: now,
    });

    return { accessToken, refreshToken, refreshExpiresAt, actor };
  }

  /**
   * Memutar refresh token (rotation):
   * - Token lama yang sudah dicabut jika dipakai ulang akan ditolak (401)
   *   dan memicu pencabutan seluruh sesi aktif akun tersebut (deteksi reuse).
   */
  async refresh(rawRefreshToken: string): Promise<LoginResult> {
    if (!rawRefreshToken) {
      throw Errors.unauthorized("Refresh token tidak ditemukan.");
    }

    const now = this.deps.clock.now();
    const hash = this.deps.signer.hashRefreshToken(rawRefreshToken);
    const existing = await this.deps.repo.findSesiByRefreshHash(hash);

    if (!existing) {
      throw Errors.unauthorized("Refresh token tidak valid.");
    }

    if (existing.dicabutAt !== null) {
      // Reuse terdeteksi: cabut semua sesi pengguna ini
      await this.deps.repo.revokeAllSesiForPengguna(existing.penggunaId, now);
      await this.deps.audit.write({
        pelakuId: existing.penggunaId,
        aksi: "auth.refresh_reuse_detected",
        ref: `sesi:${existing.id}`,
        perubahan: { tindakan: "revoke_all_sessions" },
        waktu: now,
      });
      throw Errors.unauthorized("Refresh token sudah tidak berlaku.");
    }

    if (existing.kedaluwarsaAt.getTime() <= now.getTime()) {
      await this.deps.repo.revokeSesiById(existing.id, now);
      throw Errors.unauthorized("Sesi telah kedaluwarsa. Silakan login kembali.");
    }

    const user = await this.deps.repo.findPenggunaById(existing.penggunaId);
    if (!user || user.status !== "aktif") {
      await this.deps.repo.revokeSesiById(existing.id, now);
      throw Errors.unauthorized("Akun tidak aktif.");
    }

    // Cabut sesi lama sebelum menerbitkan sesi baru
    await this.deps.repo.revokeSesiById(existing.id, now);

    const assignments = await this.deps.repo.findPenugasanByPenggunaId(user.id);
    const { peran, tokoScope } = deriveRoleAndScope(assignments);
    if (peran.length === 0) {
      throw Errors.forbiddenRole("Akun tidak memiliki penugasan peran aktif.");
    }

    const actor: AuthenticatedActor = {
      penggunaId: user.id,
      login: user.login,
      nama: user.nama,
      peran,
      tokoScope,
    };

    const accessToken = await this.deps.signer.signAccessToken(
      {
        sub: String(user.id),
        nama: user.nama,
        peran,
        toko_scope: tokoScope,
      },
      now,
    );

    const { raw: newRefreshToken, hash: newRefreshHash } =
      this.deps.signer.generateRefreshToken();
    const refreshExpiresAt = new Date(
      now.getTime() + this.deps.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    );

    await this.deps.repo.createSesi({
      penggunaId: user.id,
      refreshHash: newRefreshHash,
      kedaluwarsaAt: refreshExpiresAt,
    });

    return { accessToken, refreshToken: newRefreshToken, refreshExpiresAt, actor };
  }

  async logout(rawRefreshToken: string | null): Promise<void> {
    if (!rawRefreshToken) return;
    const now = this.deps.clock.now();
    const hash = this.deps.signer.hashRefreshToken(rawRefreshToken);
    const existing = await this.deps.repo.findSesiByRefreshHash(hash);
    if (!existing) return;

    await this.deps.repo.revokeSesiById(existing.id, now);
    await this.deps.audit.write({
      pelakuId: existing.penggunaId,
      aksi: "auth.logout",
      ref: `sesi:${existing.id}`,
      perubahan: { dicabut: true },
      waktu: now,
    });
  }

  /**
   * Verifikasi JWT dan memuat ulang peran + cakupan toko dari database (PRD 11.1).
   */
  async authenticateFromBearer(
    bearerToken: string,
    options?: {
      requiredRoles?: readonly Peran[];
      tokoId?: number;
      tokoAccessMode?: "not_found" | "forbidden";
    },
  ): Promise<AuthenticatedActor> {
    const claims = await this.deps.signer.verifyAccessToken(
      bearerToken,
      this.deps.clock.now(),
    );
    const userId = Number(claims.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw Errors.unauthorized("Identitas pengguna pada token tidak valid.");
    }

    const user = await this.deps.repo.findPenggunaById(userId);
    if (!user || user.status !== "aktif") {
      throw Errors.unauthorized("Akun tidak aktif atau tidak ditemukan.");
    }

    const assignments = await this.deps.repo.findPenugasanByPenggunaId(user.id);
    const { peran, tokoScope } = deriveRoleAndScope(assignments);
    const actor: AuthenticatedActor = {
      penggunaId: user.id,
      login: user.login,
      nama: user.nama,
      peran,
      tokoScope,
    };

    if (options?.requiredRoles && options.requiredRoles.length > 0) {
      assertHasRole(actor, options.requiredRoles);
    }
    if (options?.tokoId !== undefined) {
      assertTokoAccess(actor, options.tokoId, options.tokoAccessMode ?? "not_found");
    }

    return actor;
  }

  async listAccessibleToko(actor: AuthenticatedActor): Promise<TokoSummary[]> {
    const isOnlyDemoTester =
      actor.peran.length > 0 && actor.peran.every((r) => r === "demo_tester");
    return this.deps.repo.listTokoByScope(actor.tokoScope, isOnlyDemoTester);
  }
}
