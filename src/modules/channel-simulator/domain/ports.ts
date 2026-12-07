import type { TokoSummary } from "@/modules/auth-access/domain/types";
import type {
  KanalSimulasi,
  SimSkenario,
} from "@/modules/channel-ingest/domain/entities";
import type { SimRunRecord, SimRunStatus } from "./types";

export interface IngestRunnerPort {
  tarikPesanan(params: {
    kanal: KanalSimulasi;
    tokoKode: string;
    runId: number | null;
    skenario: SimSkenario;
    jumlah: number;
    seed: number;
  }): Promise<{
    baru: number;
    duplikat: number;
    tinjauan: number;
    konflik: number;
    gagal: number;
  }>;
}

export interface SimulatorRepository {
  findTokoByKanalAndKode(kanal: KanalSimulasi, tokoKode: string): Promise<TokoSummary | null>;
  findRunningRunByTokoId(tokoId: number): Promise<SimRunRecord | null>;
  createSimRun(input: {
    tokoId: number;
    dipicuOleh: number;
    skenario: SimSkenario;
    seed: number;
    mulaiAt: Date;
  }): Promise<SimRunRecord>;
  completeSimRun(input: {
    runId: number;
    status: SimRunStatus;
    jumlahBaru: number;
    jumlahDuplikat: number;
    jumlahTinjauan: number;
    jumlahGagal: number;
    selesaiAt: Date;
  }): Promise<SimRunRecord>;
  findSimRunById(runId: number): Promise<SimRunRecord | null>;
  listSimRuns(tokoIds: number[] | null, onlyModeUji: boolean): Promise<SimRunRecord[]>;
  writeAudit(entry: {
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void>;
}
