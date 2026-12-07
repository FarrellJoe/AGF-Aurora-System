import { describe, expect, it } from "vitest";
import { AppError } from "@/shared/errors/app-error";
import { Argon2PasswordHasher } from "../adapters/argon2-hasher";
import { JoseTokenSigner } from "../adapters/jwt-signer";
import { assertCanRunSimulatorOnToko } from "../domain/policies";
import type { AuditWriter, AuthRepository, Clock } from "../domain/ports";
import type {
  PenggunaEntity,
  PenugasanPeranEntity,
  SesiEntity,
  TokoSummary,
} from "../domain/types";
import { AuthService } from "../services/auth-service";

class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current.getTime());
  }
  advanceMs(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

class InMemoryAuthRepository implements AuthRepository, AuditWriter {
  public users: PenggunaEntity[] = [];
  public assignments: PenugasanPeranEntity[] = [];
  public sessions: SesiEntity[] = [];
  public failedLogins: Array<{ login: string; failedAt: Date }> = [];
  public tokoList: TokoSummary[] = [];
  public audits: Array<{
    pelakuId: number | null;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }> = [];
  private nextSesiId = 1;

  async findPenggunaByLogin(login: string): Promise<PenggunaEntity | null> {
    return this.users.find((u) => u.login === login) ?? null;
  }

  async findPenggunaById(id: number): Promise<PenggunaEntity | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async findPenugasanByPenggunaId(penggunaId: number): Promise<PenugasanPeranEntity[]> {
    return this.assignments.filter((a) => a.penggunaId === penggunaId);
  }

  async findRecentFailedLogins(login: string, since: Date): Promise<Date[]> {
    return this.failedLogins
      .filter((f) => f.login === login && f.failedAt.getTime() >= since.getTime())
      .map((f) => f.failedAt);
  }

  async recordFailedLogin(login: string, failedAt: Date): Promise<void> {
    this.failedLogins.push({ login, failedAt });
  }

  async clearFailedLogins(login: string): Promise<void> {
    this.failedLogins = this.failedLogins.filter((f) => f.login !== login);
  }

  async createSesi(input: {
    penggunaId: number;
    refreshHash: string;
    kedaluwarsaAt: Date;
  }): Promise<SesiEntity> {
    const entity: SesiEntity = {
      id: this.nextSesiId++,
      penggunaId: input.penggunaId,
      refreshHash: input.refreshHash,
      kedaluwarsaAt: input.kedaluwarsaAt,
      dicabutAt: null,
    };
    this.sessions.push(entity);
    return entity;
  }

  async findSesiByRefreshHash(refreshHash: string): Promise<SesiEntity | null> {
    return this.sessions.find((s) => s.refreshHash === refreshHash) ?? null;
  }

  async revokeSesiById(sesiId: number, revokedAt: Date): Promise<void> {
    const s = this.sessions.find((x) => x.id === sesiId);
    if (s && s.dicabutAt === null) s.dicabutAt = revokedAt;
  }

  async revokeAllSesiForPengguna(penggunaId: number, revokedAt: Date): Promise<void> {
    for (const s of this.sessions) {
      if (s.penggunaId === penggunaId && s.dicabutAt === null) {
        s.dicabutAt = revokedAt;
      }
    }
  }

  async listTokoByScope(
    tokoIds: number[] | null,
    onlyModeUji: boolean,
  ): Promise<TokoSummary[]> {
    return this.tokoList.filter((t) => {
      if (!t.aktif) return false;
      if (onlyModeUji && !t.modeUji) return false;
      if (tokoIds !== null && !tokoIds.includes(t.id)) return false;
      return true;
    });
  }

  async findTokoById(tokoId: number): Promise<TokoSummary | null> {
    return this.tokoList.find((t) => t.id === tokoId) ?? null;
  }

  async write(entry: {
    pelakuId: number | null;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void> {
    this.audits.push(entry);
  }
}

async function setupHarness() {
  const repo = new InMemoryAuthRepository();
  const hasher = new Argon2PasswordHasher();
  const signer = new JoseTokenSigner({
    secret: "test-jwt-secret-minimal-32-karakter-panjangnya-ya",
    issuer: "agf-omnichannel-test",
    accessTtlSeconds: 900,
  });
  const clock = new FakeClock(new Date("2026-12-07T02:00:00.000Z"));

  const hashIlham = await hasher.hash("SandiBenar#2026");
  const hashWimar = await hasher.hash("OwnerBenar#2026");
  const hashTester = await hasher.hash("TesterBenar#2026");

  repo.tokoList = [
    {
      id: 10,
      kanal: "shopee",
      kodeToko: "agf-official-shopee",
      nama: "AGF Official Shopee",
      aktif: true,
      modeUji: false,
    },
    {
      id: 20,
      kanal: "tiktok",
      kodeToko: "agf-official-tiktok",
      nama: "AGF Official TikTok",
      aktif: true,
      modeUji: false,
    },
    {
      id: 30,
      kanal: "shopee",
      kodeToko: "agf-sim-shopee",
      nama: "AGF Simulasi Shopee",
      aktif: true,
      modeUji: true,
    },
  ];

  repo.users = [
    { id: 1, login: "ilham@agf.id", nama: "Mas Ilham", hashSandi: hashIlham, status: "aktif" },
    { id: 2, login: "wimar@agf.id", nama: "Kak Wimar", hashSandi: hashWimar, status: "aktif" },
    {
      id: 3,
      login: "tester@agf.id",
      nama: "Demo Tester",
      hashSandi: hashTester,
      status: "aktif",
    },
  ];

  repo.assignments = [
    // Mas Ilham hanya punya scope toko 10 (bukan toko 20)
    { id: 1, penggunaId: 1, peran: "sales_admin", tokoId: 10 },
    { id: 2, penggunaId: 1, peran: "fulfillment", tokoId: 10 },
    // Kak Wimar adalah Owner (semua toko)
    { id: 3, penggunaId: 2, peran: "owner", tokoId: null },
    // Demo Tester hanya punya scope toko uji 30
    { id: 4, penggunaId: 3, peran: "demo_tester", tokoId: 30 },
  ];

  const service = new AuthService({
    repo,
    audit: repo,
    hasher,
    signer,
    clock,
    refreshTokenTtlDays: 7,
  });

  return { repo, hasher, signer, clock, service };
}

describe("auth-access · AuthService", () => {
  it("login gagal lima kali lalu percobaan keenam ditunda (429 RATE_LIMITED)", async () => {
    const { service, clock } = await setupHarness();

    for (let i = 0; i < 5; i++) {
      await expect(service.login("ilham@agf.id", "SandiSalah")).rejects.toMatchObject({
        statusCode: 401,
        code: "UNAUTHORIZED",
      });
    }

    // Percobaan ke-6 (bahkan dengan sandi yang benar) harus ditunda
    await expect(service.login("ilham@agf.id", "SandiBenar#2026")).rejects.toMatchObject({
      statusCode: 429,
      code: "RATE_LIMITED",
    });

    // Setelah 15 menit + 1 detik berlalu, login berhasil kembali
    clock.advanceMs(15 * 60 * 1000 + 1000);
    const res = await service.login("ilham@agf.id", "SandiBenar#2026");
    expect(res.actor.login).toBe("ilham@agf.id");
    expect(res.accessToken.length).toBeGreaterThan(20);
  });

  it("refresh token memutar sesi dan refresh token lama tidak bisa dipakai lagi", async () => {
    const { service, repo } = await setupHarness();

    const firstLogin = await service.login("ilham@agf.id", "SandiBenar#2026");
    const rotated = await service.refresh(firstLogin.refreshToken);

    expect(rotated.refreshToken).not.toBe(firstLogin.refreshToken);
    expect(rotated.accessToken.length).toBeGreaterThan(20);

    // Pakai ulang refresh token lama harus ditolak 401 dan mencabut semua sesi aktif
    await expect(service.refresh(firstLogin.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
    });

    // Sesi hasil rotasi juga ikut dicabut karena terdeteksi reuse
    await expect(service.refresh(rotated.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
    });

    const reuseAudit = repo.audits.find((a) => a.aksi === "auth.refresh_reuse_detected");
    expect(reuseAudit).toBeDefined();
  });

  it("logout mencabut refresh token sehingga tidak dapat di-refresh lagi", async () => {
    const { service } = await setupHarness();
    const loginRes = await service.login("ilham@agf.id", "SandiBenar#2026");

    await service.logout(loginRes.refreshToken);

    await expect(service.refresh(loginRes.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
    });
  });

  it("akun Admin tidak dapat mengakses toko di luar scope (404 NOT_FOUND)", async () => {
    const { service } = await setupHarness();
    const loginRes = await service.login("ilham@agf.id", "SandiBenar#2026");

    // Toko 10 berada dalam scope Mas Ilham → berhasil
    const actor = await service.authenticateFromBearer(loginRes.accessToken, {
      requiredRoles: ["sales_admin"],
      tokoId: 10,
    });
    expect(actor.penggunaId).toBe(1);

    // Toko 20 berada di luar scope Mas Ilham → ditolak 404 NOT_FOUND (UAT-10)
    await expect(
      service.authenticateFromBearer(loginRes.accessToken, {
        requiredRoles: ["sales_admin"],
        tokoId: 20,
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });

    // Daftar toko yang terlihat hanya toko dalam scope
    const visibleToko = await service.listAccessibleToko(actor);
    expect(visibleToko.map((t) => t.id)).toEqual([10]);
  });

  it("Owner dapat mengakses semua toko dan Demo Tester ditolak di toko produksi (403 FORBIDDEN_SCOPE)", async () => {
    const { service, repo } = await setupHarness();

    const ownerLogin = await service.login("wimar@agf.id", "OwnerBenar#2026");
    const ownerActor = await service.authenticateFromBearer(ownerLogin.accessToken, {
      tokoId: 20,
    });
    expect(ownerActor.tokoScope).toBeNull();

    const testerLogin = await service.login("tester@agf.id", "TesterBenar#2026");
    const testerActor = await service.authenticateFromBearer(testerLogin.accessToken);

    const tokoProduksi = repo.tokoList[0]!;
    const tokoUji = repo.tokoList[2]!;

    // Demo Tester di toko produksi → 403 FORBIDDEN_SCOPE (UAT-11)
    expect(() => assertCanRunSimulatorOnToko(testerActor, tokoProduksi)).toThrow(AppError);
    try {
      assertCanRunSimulatorOnToko(testerActor, tokoProduksi);
    } catch (err) {
      expect(err).toMatchObject({ statusCode: 403, code: "FORBIDDEN_SCOPE" });
    }

    // Demo Tester di toko uji → diizinkan
    expect(() => assertCanRunSimulatorOnToko(testerActor, tokoUji)).not.toThrow();

    // Owner di toko produksi → diizinkan
    expect(() => assertCanRunSimulatorOnToko(ownerActor, tokoProduksi)).not.toThrow();
  });

  it("perubahan peran/scope di database langsung berlaku tanpa menunggu JWT kedaluwarsa", async () => {
    const { service, repo } = await setupHarness();
    const loginRes = await service.login("ilham@agf.id", "SandiBenar#2026");

    // Cabut akses toko 10 dari DB setelah JWT diterbitkan
    repo.assignments = repo.assignments.filter((a) => a.penggunaId !== 1);

    await expect(
      service.authenticateFromBearer(loginRes.accessToken, {
        requiredRoles: ["sales_admin"],
        tokoId: 10,
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN_ROLE",
    });
  });

  it("access token JWT kedaluwarsa setelah 15 menit (401 UNAUTHORIZED)", async () => {
    const { service, clock } = await setupHarness();
    const loginRes = await service.login("ilham@agf.id", "SandiBenar#2026");

    clock.advanceMs(15 * 60 * 1000 + 1000);

    await expect(
      service.authenticateFromBearer(loginRes.accessToken),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "UNAUTHORIZED",
    });
  });
});
