import { createHash } from "node:crypto";
import type { StatusPesanan } from "./order-status";

export const KANAL_SIMULASI_LIST = ["shopee", "tiktok", "tokopedia"] as const;
export type KanalSimulasi = (typeof KANAL_SIMULASI_LIST)[number];

export const SIM_SKENARIO_LIST = [
  "normal",
  "duplikat",
  "sku_tak_dikenal",
  "batal",
  "belum_dibayar",
  "instant_sameday",
  "konflik_payload",
] as const;
export type SimSkenario = (typeof SIM_SKENARIO_LIST)[number];

export type AlasanTinjauan =
  | "sku_tak_dikenal"
  | "konflik_payload"
  | "status_tak_dikenal"
  | "harga_tidak_valid";

export type HasilIngest = "baru" | "duplikat" | "konflik" | "tinjauan" | "gagal";

export interface NormalizedOrderLine {
  listingIdAsal: string;
  qty: number;
  harga: number;
}

export interface NormalizedRecipient {
  nama: string;
  hp: string;
  alamat: string;
  kota: string;
}

/**
 * Model perantara hasil terjemahan adapter kanal.
 * Domain Pesanan/BarisPesanan tidak pernah mengenal format asli Shopee/TikTok/Tokopedia.
 */
export interface NormalizedChannelOrder {
  idAsal: string;
  statusKanal: string;
  waktuOrder: Date;
  waktuBayar: Date | null;
  batasKirim: Date | null;
  ekspedisiKanal: string | null;
  metodeBayar: string;
  total: number;
  penerima: NormalizedRecipient;
  baris: NormalizedOrderLine[];
  rawPayload: Record<string, unknown>;
}

export interface BarisPesanan {
  id: number;
  pesananId: number;
  itemId: number | null;
  listingIdAsal: string;
  qty: number;
  harga: number;
  statusPemetaan: "terpetakan" | "tinjauan";
}

export interface Pesanan {
  id: number;
  tokoId: number;
  simRunId: number | null;
  idAsal: string;
  status: StatusPesanan;
  kota: string;
  ekspedisiDiminta: string | null;
  total: number;
  metodeBayar: string;
  waktuOrder: Date;
  waktuBayar: Date | null;
  batasKirim: Date | null;
  versi: number;
}

function canonicalizeJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (value instanceof Date) {
    return JSON.stringify(value.toISOString());
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalizeJson(v)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalizeJson(v)}`)
    .join(",")}}`;
}

/**
 * Menghasilkan SHA-256 (64 karakter hex) deterministik atas payload pesanan.
 */
export function computePayloadHash(payload: unknown): string {
  return createHash("sha256").update(canonicalizeJson(payload)).digest("hex");
}

/**
 * Fallback perhitungan batas kirim (FR-6.2):
 * reguler = +2 hari kerja, instant/sameday = +1 hari kerja dari waktu_bayar (atau waktu_order).
 */
export function computeDefaultBatasKirim(
  baseTime: Date,
  ekspedisiKanal: string | null,
): Date {
  const lower = (ekspedisiKanal ?? "").toLowerCase();
  const isFast = lower.includes("instant") || lower.includes("sameday") || lower.includes("same day");
  let remainingBusinessDays = isFast ? 1 : 2;
  const cursor = new Date(baseTime.getTime());

  while (remainingBusinessDays > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      remainingBusinessDays -= 1;
    }
  }
  return cursor;
}
