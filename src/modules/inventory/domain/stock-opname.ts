import type { Peran } from "@/modules/auth-access/domain/types";

export type StockHealthStatus = "stok_aman" | "stok_menipis" | "selisih";

export type OpnameSessionStatus =
  | "berjalan"
  | "menunggu_approval"
  | "disetujui"
  | "ditolak";

export interface StockProductItem {
  id: number;
  sku: string;
  nama: string;
  kategori: string;
  lokasiRak: string;
  stokSistem: number;
  stokMinimum: number;
  selisihTerakhir: number;
  terakhirOpnameAt: string | null;
}

export interface OpnameLine {
  itemId: number;
  sku: string;
  nama: string;
  lokasiRak: string;
  stokSistem: number;
  stokFisik: number | null;
  selisih: number | null;
  catatan: string;
}

export interface OpnameSession {
  id: number;
  kodeSesi: string;
  lokasi: string;
  status: OpnameSessionStatus;
  dibuatOleh: string;
  disetujuiOleh: string | null;
  catatanApproval: string | null;
  mulaiAt: string;
  selesaiAt: string | null;
  baris: OpnameLine[];
}

export interface OpnameSummaryMetrics {
  totalSku: number;
  sudahDihitung: number;
  cocok: number;
  selisihLebih: number;
  selisihKurang: number;
  totalSelisihUnit: number;
  semuaTerhitung: boolean;
}

/**
 * Mengikuti pola status AGF Style Guide Bagian 09 & 11:
 * - Selisih (Red): ada selisih opname belum disesuaikan atau stok negatif
 * - Stok Menipis (Yellow): stok <= stokMinimum
 * - Stok Aman (Emerald): stok > stokMinimum dan tidak ada selisih
 */
export function evaluateStockHealth(item: {
  stokSistem: number;
  stokMinimum: number;
  selisihTerakhir: number;
}): { status: StockHealthStatus; label: string } {
  if (item.selisihTerakhir !== 0 || item.stokSistem < 0) {
    return { status: "selisih", label: "Selisih" };
  }
  if (item.stokSistem <= item.stokMinimum) {
    return { status: "stok_menipis", label: "Stok Menipis" };
  }
  return { status: "stok_aman", label: "Stok Aman" };
}

export function computeOpnameSummary(lines: readonly OpnameLine[]): OpnameSummaryMetrics {
  let sudahDihitung = 0;
  let cocok = 0;
  let selisihLebih = 0;
  let selisihKurang = 0;
  let totalSelisihUnit = 0;

  for (const line of lines) {
    if (line.stokFisik === null) continue;
    sudahDihitung += 1;
    const diff = line.stokFisik - line.stokSistem;
    totalSelisihUnit += diff;
    if (diff === 0) cocok += 1;
    else if (diff > 0) selisihLebih += 1;
    else selisihKurang += 1;
  }

  return {
    totalSku: lines.length,
    sudahDihitung,
    cocok,
    selisihLebih,
    selisihKurang,
    totalSelisihUnit,
    semuaTerhitung: lines.length > 0 && sudahDihitung === lines.length,
  };
}

/**
 * Pemisahan wewenang (Separation of Duties):
 * - Warehouse & Owner boleh menjalankan perhitungan fisik & mengajukan opname.
 * - HANYA Owner yang boleh menyetujui atau menolak penyesuaian saldo stok.
 */
export function canConductOpname(peran: readonly Peran[]): boolean {
  return peran.includes("owner") || peran.includes("warehouse");
}

export function canApproveOpname(peran: readonly Peran[]): boolean {
  return peran.includes("owner");
}
