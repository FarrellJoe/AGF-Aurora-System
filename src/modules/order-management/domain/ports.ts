import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import type { OrderCursor } from "./cursor";
import type { BatasFilter } from "./types";

export interface RawOrderRecord {
  id: number;
  tokoId: number;
  tokoKode: string;
  tokoNama: string;
  tokoModeUji: boolean;
  kanal: string;
  idAsal: string;
  status: StatusPesanan;
  namaPenerimaEnc: Buffer;
  hpEnc: Buffer;
  alamatEnc: Buffer;
  kota: string;
  ekspedisiDiminta: string | null;
  total: number;
  metodeBayar: string;
  waktuOrder: Date;
  waktuBayar: Date | null;
  batasKirim: Date | null;
  versi: number;
  latestNote: string | null;
  hasOpenReview: boolean;
  baris: Array<{
    id: number;
    listingIdAsal: string;
    sku: string | null;
    nama: string | null;
    qty: number;
    harga: number;
    statusPemetaan: "terpetakan" | "tinjauan";
  }>;
}

export interface RawOrderDetailRecord extends RawOrderRecord {
  statusLog: Array<{
    id: number;
    dariStatus: string | null;
    keStatus: string;
    sumber: string;
    alasan: string | null;
    waktu: Date;
  }>;
  catatan: Array<{
    id: number;
    penulisNama: string;
    isi: string;
    dibuatAt: Date;
  }>;
}

export interface OrderListQueryInput {
  tokoIds: number[] | null;
  onlyModeUji: boolean;
  status?: StatusPesanan;
  kanal?: string[];
  tokoKode?: string;
  ekspedisi?: string;
  batas?: BatasFilter;
  q?: string;
  blindIndexTokens?: string[];
  cursor?: OrderCursor;
  limit: number;
  now: Date;
}

export interface OrderSummaryCounts {
  byStatus: Record<string, number>;
  terlambat: number;
}

export interface OrderRepository {
  listOrders(input: OrderListQueryInput): Promise<{
    rows: RawOrderRecord[];
    hasMore: boolean;
  }>;
  getSummaryCounts(input: {
    tokoIds: number[] | null;
    onlyModeUji: boolean;
    kanal?: string[];
    now: Date;
  }): Promise<OrderSummaryCounts>;
  findOrderDetailById(orderId: number): Promise<RawOrderDetailRecord | null>;
  addNote(input: {
    pesananId: number;
    penulisId: number;
    isi: string;
    now: Date;
  }): Promise<{ id: number; dibuatAt: Date }>;
  createReturnTicketTransaction?(input: {
    pesananId: number;
    alasan: string;
    pelakuId: number;
    expectedVersi: number;
    now: Date;
  }): Promise<{ ticketId: number; versiBaru: number }>;
  writeAudit(entry: {
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void>;
}

export interface PiiDecryptorPort {
  decrypt(blob: Buffer): { keyId: string; plaintext: string };
  computeBlindIndexTokens(value: string): string[];
}
