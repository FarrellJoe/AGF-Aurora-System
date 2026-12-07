import type {
  AlasanTinjauan,
  HasilIngest,
  KanalSimulasi,
  NormalizedChannelOrder,
  Pesanan,
  SimSkenario,
} from "./entities";
import type { StatusPesanan } from "./order-status";

export interface FetchPayloadRequest {
  tokoKode: string;
  skenario: SimSkenario;
  jumlah: number;
  seed: number;
  referenceTime: Date;
}

/**
 * Port keluar untuk sumber pesanan kanal (PRD Bagian 5.1).
 * Implementasi simulasi dan API resmi di masa depan mengimplementasikan port ini.
 */
export interface ChannelOrderSource {
  readonly kanal: KanalSimulasi;
  ambilPayload(request: FetchPayloadRequest): Promise<NormalizedChannelOrder[]>;
}

export interface SkuLookupPort {
  findActiveItemId(tokoId: number, listingIdAsal: string): Promise<number | null>;
}

export interface StatusMappingPort {
  resolveInternalStatus(kanal: KanalSimulasi, statusKanal: string): Promise<StatusPesanan | null>;
}

export interface PiiEncryptorPort {
  encrypt(plaintext: string): Buffer;
  computeBlindIndexTokens(value: string): string[];
}

export interface Clock {
  now(): Date;
}

export interface IngestEventInsert {
  runId: number | null;
  tokoId: number;
  idAsal: string;
  payloadHash: string;
  payload: Record<string, unknown>;
  hasil: HasilIngest;
  diterimaAt: Date;
}

export interface CreateOrderTransactionInput {
  tokoId: number;
  simRunId: number | null;
  idAsal: string;
  status: StatusPesanan;
  namaPenerimaEnc: Buffer;
  hpEnc: Buffer;
  alamatEnc: Buffer;
  namaPenerimaBidx: string[];
  kota: string;
  ekspedisiDiminta: string | null;
  total: number;
  metodeBayar: string;
  waktuOrder: Date;
  waktuBayar: Date | null;
  batasKirim: Date | null;
  baris: Array<{
    itemId: number | null;
    listingIdAsal: string;
    qty: number;
    harga: number;
    statusPemetaan: "terpetakan" | "tinjauan";
    alasanTinjauan?: AlasanTinjauan;
  }>;
  pesananAlasanTinjauan?: AlasanTinjauan;
  now: Date;
}

export interface IngestTransactionContext {
  insertIngestEventIfAbsent(
    input: IngestEventInsert,
  ): Promise<{ inserted: boolean; id?: number }>;
  updateIngestEventHasil(id: number, hasil: HasilIngest): Promise<void>;
  findPesananByTokoAndIdAsal(tokoId: number, idAsal: string): Promise<Pesanan | null>;
  createPesananWithLinesAndLog(
    input: CreateOrderTransactionInput,
  ): Promise<{ pesananId: number; status: StatusPesanan; barisTinjauan: number }>;
  createOrderLevelReview(input: {
    pesananId: number;
    alasan: AlasanTinjauan;
  }): Promise<void>;
}

export interface IngestRepository {
  findTokoByKanalAndKode(
    kanal: KanalSimulasi,
    tokoKode: string,
  ): Promise<{ id: number; aktif: boolean; modeUji: boolean } | null>;
  withTransaction<T>(fn: (tx: IngestTransactionContext) => Promise<T>): Promise<T>;
  recordFailedIngestEvent(input: IngestEventInsert): Promise<void>;
}
