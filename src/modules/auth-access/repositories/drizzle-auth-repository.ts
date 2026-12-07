import { and, eq, gte, inArray, isNull } from "drizzle-orm";
import type { AppDb } from "@/shared/db/client";
import {
  audit,
  loginAttempts,
  pengguna,
  penugasanPeran,
  sesi,
  toko,
} from "@/shared/db/schema";
import type { AuditWriter, AuthRepository } from "../domain/ports";
import type {
  KanalToko,
  PenggunaEntity,
  PenugasanPeranEntity,
  Peran,
  SesiEntity,
  StatusPengguna,
  TokoSummary,
} from "../domain/types";

export class DrizzleAuthRepository implements AuthRepository, AuditWriter {
  constructor(private readonly db: AppDb) {}

  async findPenggunaByLogin(login: string): Promise<PenggunaEntity | null> {
    const rows = await this.db
      .select()
      .from(pengguna)
      .where(eq(pengguna.login, login))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      login: row.login,
      nama: row.nama,
      hashSandi: row.hashSandi,
      status: row.status as StatusPengguna,
    };
  }

  async findPenggunaById(id: number): Promise<PenggunaEntity | null> {
    const rows = await this.db
      .select()
      .from(pengguna)
      .where(eq(pengguna.id, id))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      login: row.login,
      nama: row.nama,
      hashSandi: row.hashSandi,
      status: row.status as StatusPengguna,
    };
  }

  async findPenugasanByPenggunaId(penggunaId: number): Promise<PenugasanPeranEntity[]> {
    const rows = await this.db
      .select()
      .from(penugasanPeran)
      .where(eq(penugasanPeran.penggunaId, penggunaId));
    return rows.map((r) => ({
      id: r.id,
      penggunaId: r.penggunaId,
      peran: r.peran as Peran,
      tokoId: r.tokoId,
    }));
  }

  async findRecentFailedLogins(login: string, since: Date): Promise<Date[]> {
    const rows = await this.db
      .select({ gagalAt: loginAttempts.gagalAt })
      .from(loginAttempts)
      .where(and(eq(loginAttempts.login, login), gte(loginAttempts.gagalAt, since)));
    return rows.map((r) => r.gagalAt);
  }

  async recordFailedLogin(login: string, failedAt: Date): Promise<void> {
    await this.db.insert(loginAttempts).values({ login, gagalAt: failedAt });
  }

  async clearFailedLogins(login: string): Promise<void> {
    await this.db.delete(loginAttempts).where(eq(loginAttempts.login, login));
  }

  async createSesi(input: {
    penggunaId: number;
    refreshHash: string;
    kedaluwarsaAt: Date;
  }): Promise<SesiEntity> {
    const rows = await this.db
      .insert(sesi)
      .values({
        penggunaId: input.penggunaId,
        refreshHash: input.refreshHash,
        kedaluwarsaAt: input.kedaluwarsaAt,
      })
      .returning();
    const row = rows[0];
    if (!row) {
      throw new Error("Gagal membuat sesi baru.");
    }
    return {
      id: row.id,
      penggunaId: row.penggunaId,
      refreshHash: row.refreshHash,
      kedaluwarsaAt: row.kedaluwarsaAt,
      dicabutAt: row.dicabutAt,
    };
  }

  async findSesiByRefreshHash(refreshHash: string): Promise<SesiEntity | null> {
    const rows = await this.db
      .select()
      .from(sesi)
      .where(eq(sesi.refreshHash, refreshHash))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      penggunaId: row.penggunaId,
      refreshHash: row.refreshHash,
      kedaluwarsaAt: row.kedaluwarsaAt,
      dicabutAt: row.dicabutAt,
    };
  }

  async revokeSesiById(sesiId: number, revokedAt: Date): Promise<void> {
    await this.db
      .update(sesi)
      .set({ dicabutAt: revokedAt })
      .where(and(eq(sesi.id, sesiId), isNull(sesi.dicabutAt)));
  }

  async revokeAllSesiForPengguna(penggunaId: number, revokedAt: Date): Promise<void> {
    await this.db
      .update(sesi)
      .set({ dicabutAt: revokedAt })
      .where(and(eq(sesi.penggunaId, penggunaId), isNull(sesi.dicabutAt)));
  }

  async listTokoByScope(
    tokoIds: number[] | null,
    onlyModeUji: boolean,
  ): Promise<TokoSummary[]> {
    const conditions = [eq(toko.aktif, true)];
    if (onlyModeUji) {
      conditions.push(eq(toko.modeUji, true));
    }
    if (tokoIds !== null) {
      if (tokoIds.length === 0) return [];
      conditions.push(inArray(toko.id, tokoIds));
    }

    const rows = await this.db
      .select()
      .from(toko)
      .where(and(...conditions));

    return rows.map((r) => ({
      id: r.id,
      kanal: r.kanal as KanalToko,
      kodeToko: r.kodeToko,
      nama: r.nama,
      aktif: r.aktif,
      modeUji: r.modeUji,
    }));
  }

  async findTokoById(tokoId: number): Promise<TokoSummary | null> {
    const rows = await this.db
      .select()
      .from(toko)
      .where(eq(toko.id, tokoId))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      kanal: row.kanal as KanalToko,
      kodeToko: row.kodeToko,
      nama: row.nama,
      aktif: row.aktif,
      modeUji: row.modeUji,
    };
  }

  async write(entry: {
    pelakuId: number | null;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void> {
    await this.db.insert(audit).values({
      pelakuId: entry.pelakuId,
      aksi: entry.aksi,
      ref: entry.ref,
      perubahan: entry.perubahan,
      waktu: entry.waktu,
    });
  }
}
