import type {
  KanalSimulasi,
  SimSkenario,
} from "@/modules/channel-ingest/domain/entities";

export type SimRunStatus = "berjalan" | "selesai" | "gagal";

export interface SimRunRecord {
  id: number;
  tokoId: number;
  tokoKode: string;
  kanal: KanalSimulasi;
  dipicuOleh: number;
  skenario: SimSkenario;
  seed: number;
  jumlahBaru: number;
  jumlahDuplikat: number;
  jumlahTinjauan: number;
  jumlahGagal: number;
  status: SimRunStatus;
  mulaiAt: Date;
  selesaiAt: Date | null;
}

export interface StartSimulatorRunInput {
  kanal: KanalSimulasi;
  tokoKode: string;
  skenario: SimSkenario;
  jumlah: number;
  seed?: number;
}
