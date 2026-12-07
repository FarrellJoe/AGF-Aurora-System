import { and, desc, eq, inArray } from "drizzle-orm";
import type { KanalToko, TokoSummary } from "@/modules/auth-access/domain/types";
import type {
  KanalSimulasi,
  SimSkenario,
} from "@/modules/channel-ingest/domain/entities";
import type { AppDb } from "@/shared/db/client";
import { audit, simRun, toko } from "@/shared/db/schema";
import type { SimulatorRepository } from "../domain/ports";
import type { SimRunRecord, SimRunStatus } from "../domain/types";

export class DrizzleSimulatorRepository implements SimulatorRepository {
  constructor(private readonly db: AppDb) {}

  async findTokoByKanalAndKode(
    kanal: KanalSimulasi,
    tokoKode: string,
  ): Promise<TokoSummary | null> {
    const [row] = await this.db
      .select()
      .from(toko)
      .where(and(eq(toko.kanal, kanal), eq(toko.kodeToko, tokoKode)))
      .limit(1);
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

  async findRunningRunByTokoId(tokoId: number): Promise<SimRunRecord | null> {
    const rows = await this.db
      .select({
        id: simRun.id,
        tokoId: simRun.tokoId,
        tokoKode: toko.kodeToko,
        kanal: toko.kanal,
        dipicuOleh: simRun.dipicuOleh,
        skenario: simRun.skenario,
        seed: simRun.seed,
        jumlahBaru: simRun.jumlahBaru,
        jumlahDuplikat: simRun.jumlahDuplikat,
        jumlahTinjauan: simRun.jumlahTinjauan,
        jumlahGagal: simRun.jumlahGagal,
        status: simRun.status,
        mulaiAt: simRun.mulaiAt,
        selesaiAt: simRun.selesaiAt,
      })
      .from(simRun)
      .innerJoin(toko, eq(toko.id, simRun.tokoId))
      .where(and(eq(simRun.tokoId, tokoId), eq(simRun.status, "berjalan")))
      .limit(1);
    const r = rows[0];
    return r ? this.mapRow(r) : null;
  }

  async createSimRun(input: {
    tokoId: number;
    dipicuOleh: number;
    skenario: SimSkenario;
    seed: number;
    mulaiAt: Date;
  }): Promise<SimRunRecord> {
    const [created] = await this.db
      .insert(simRun)
      .values({
        tokoId: input.tokoId,
        dipicuOleh: input.dipicuOleh,
        skenario: input.skenario,
        seed: input.seed,
        status: "berjalan",
        mulaiAt: input.mulaiAt,
      })
      .returning({ id: simRun.id });

    if (!created) throw new Error("Gagal membuat sim_run.");
    const full = await this.findSimRunById(created.id);
    if (!full) throw new Error("sim_run tidak ditemukan setelah dibuat.");
    return full;
  }

  async completeSimRun(input: {
    runId: number;
    status: SimRunStatus;
    jumlahBaru: number;
    jumlahDuplikat: number;
    jumlahTinjauan: number;
    jumlahGagal: number;
    selesaiAt: Date;
  }): Promise<SimRunRecord> {
    await this.db
      .update(simRun)
      .set({
        status: input.status,
        jumlahBaru: input.jumlahBaru,
        jumlahDuplikat: input.jumlahDuplikat,
        jumlahTinjauan: input.jumlahTinjauan,
        jumlahGagal: input.jumlahGagal,
        selesaiAt: input.selesaiAt,
      })
      .where(eq(simRun.id, input.runId));

    const full = await this.findSimRunById(input.runId);
    if (!full) throw new Error("sim_run tidak ditemukan.");
    return full;
  }

  async findSimRunById(runId: number): Promise<SimRunRecord | null> {
    const rows = await this.db
      .select({
        id: simRun.id,
        tokoId: simRun.tokoId,
        tokoKode: toko.kodeToko,
        kanal: toko.kanal,
        dipicuOleh: simRun.dipicuOleh,
        skenario: simRun.skenario,
        seed: simRun.seed,
        jumlahBaru: simRun.jumlahBaru,
        jumlahDuplikat: simRun.jumlahDuplikat,
        jumlahTinjauan: simRun.jumlahTinjauan,
        jumlahGagal: simRun.jumlahGagal,
        status: simRun.status,
        mulaiAt: simRun.mulaiAt,
        selesaiAt: simRun.selesaiAt,
      })
      .from(simRun)
      .innerJoin(toko, eq(toko.id, simRun.tokoId))
      .where(eq(simRun.id, runId))
      .limit(1);
    const r = rows[0];
    return r ? this.mapRow(r) : null;
  }

  async listSimRuns(
    tokoIds: number[] | null,
    onlyModeUji: boolean,
  ): Promise<SimRunRecord[]> {
    if (tokoIds !== null && tokoIds.length === 0) return [];
    const conditions = [];
    if (tokoIds !== null) conditions.push(inArray(simRun.tokoId, tokoIds));
    if (onlyModeUji) conditions.push(eq(toko.modeUji, true));

    const rows = await this.db
      .select({
        id: simRun.id,
        tokoId: simRun.tokoId,
        tokoKode: toko.kodeToko,
        kanal: toko.kanal,
        dipicuOleh: simRun.dipicuOleh,
        skenario: simRun.skenario,
        seed: simRun.seed,
        jumlahBaru: simRun.jumlahBaru,
        jumlahDuplikat: simRun.jumlahDuplikat,
        jumlahTinjauan: simRun.jumlahTinjauan,
        jumlahGagal: simRun.jumlahGagal,
        status: simRun.status,
        mulaiAt: simRun.mulaiAt,
        selesaiAt: simRun.selesaiAt,
      })
      .from(simRun)
      .innerJoin(toko, eq(toko.id, simRun.tokoId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(simRun.mulaiAt))
      .limit(50);

    return rows.map((r) => this.mapRow(r));
  }

  async writeAudit(entry: {
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void> {
    await this.db.insert(audit).values(entry);
  }

  private mapRow(r: {
    id: number;
    tokoId: number;
    tokoKode: string;
    kanal: string;
    dipicuOleh: number;
    skenario: string;
    seed: number;
    jumlahBaru: number;
    jumlahDuplikat: number;
    jumlahTinjauan: number;
    jumlahGagal: number;
    status: string;
    mulaiAt: Date;
    selesaiAt: Date | null;
  }): SimRunRecord {
    return {
      ...r,
      kanal: r.kanal as KanalSimulasi,
      skenario: r.skenario as SimSkenario,
      status: r.status as SimRunStatus,
    };
  }
}
