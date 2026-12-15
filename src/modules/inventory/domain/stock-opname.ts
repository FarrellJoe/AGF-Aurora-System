export type StockHealthStatus = "aman" | "menipis" | "selisih" | "minus";

export type StockZonaKode = "AGF-JADI" | "AUR-WIP" | "AUR-BAHAN";

export type OpnameSessionStatus =
  | "draft"
  | "menunggu_approval"
  | "disetujui"
  | "ditolak";

export interface OpnameAuditLog {
  id: string;
  waktu: string;
  akunId: number;
  akunNama: string;
  peranAktif: string;
  zonaKode: StockZonaKode;
  aksi: "buat_sesi" | "simpan_hitung" | "ajukan_koreksi" | "setujui_koreksi" | "tolak_koreksi";
  alasan: string;
  buktiRef: string | null;
  nilaiSebelum: Record<string, unknown>;
  nilaiSesudah: Record<string, unknown>;
}

export interface StockMutationEntry {
  id: string;
  sumberRef: string; // unik per sumber (mis. OPN-1:ITEM-7) untuk mencegah mutasi ganda
  waktu: string;
  zonaKode: StockZonaKode;
  itemId: number;
  sku: string;
  jenis: "opname_adj" | "terima_batch" | "po_masuk" | "promosi" | "disposisi_retur";
  delta: number;
  saldoSebelum: number;
  saldoSesudah: number;
  akunId: number;
  akunNama: string;
  peranAktif: string;
  alasan: string;
}

export type AgfSeries =
  | "ANKLE SERIES"
  | "ANKLE PLAIN SERIES"
  | "CASUAL PLAIN SERIES"
  | "CASUAL SERIES"
  | "MONOCHROME SERIES"
  | "WUDHU SERIES"
  | "PLAIN RIB SERIES"
  | "TAWAS";

export type AgfCategory =
  | "Ankle Motif"
  | "Ankle Plain"
  | "AGF True"
  | "Casual Plain"
  | "Casual Motif"
  | "Casual Motif - Monochrome"
  | "Wudhu"
  | "Plain Rib"
  | "Tawas 60ml"
  | "Tawas 100ml";

export interface StockKeluarBreakdown {
  shopee: number;
  tiktokTokped: number;
  waOffline: number;
  toco: number;
  promosi: number;
}

export interface StockItem {
  id: number;
  sku: string;
  nama: string;
  seri: AgfSeries;
  kategori: AgfCategory;
  vendor: string;
  zonaKode?: StockZonaKode;
  lokasiRak: string;
  hpp: number;
  hargaNormal: number;
  stokAwal: number;
  masukPo: number;
  keluar: StockKeluarBreakdown;
  adjustment: number;
  stokSistem: number;
  stokMinimum: number;
  terakhirOpnameAt: string;
  selisihTerakhir: number;
}

export interface PoMasukRecord {
  id: number;
  tanggal: string;
  noBatch: number;
  catatan: string;
  vendor: string;
  sku: string;
  namaArtikel: string;
  kategori: AgfCategory;
  hpp: number;
  qty: number;
  total: number;
}

export interface PromosiRecord {
  id: number;
  tanggal: string;
  no: number;
  deskripsi: string;
  sku: string;
  namaArtikel: string;
  kategori: AgfCategory;
  hpp: number;
  qty: number;
  total: number;
}

export interface OpnameLineRevision {
  waktu: string;
  akunNama: string;
  fisikSebelum: number;
  fisikSesudah: number;
  alasan: string;
}

export interface OpnameLine {
  itemId: number;
  sku: string;
  nama: string;
  seri: AgfSeries;
  kategori: AgfCategory;
  lokasiRak: string;
  kodeBatch?: string | null;
  hpp: number;
  stokSistem: number;
  stokFisik: number;
  selisih: number;
  catatan: string;
  versi?: number;
  riwayatRevisi?: OpnameLineRevision[];
}

export interface OpnameSession {
  id: number;
  kodeSesi: string;
  periode: string;
  zonaKode?: StockZonaKode;
  lokasi: string;
  dibuatOleh: string;
  dibuatOlehAccountId?: number;
  dibuatPada: string;
  status: OpnameSessionStatus;
  diajukanOlehAccountId?: number | null;
  diajukanOlehNama?: string | null;
  diajukanOlehPeran?: string | null;
  diajukanPada?: string | null;
  alasanPengajuan?: string | null;
  buktiRef?: string | null;
  catatanApproval: string | null;
  diputuskanOleh: string | null;
  diputuskanOlehAccountId?: number | null;
  diputuskanOlehPeran?: string | null;
  diputuskanPada: string | null;
  mutasiDibukukan?: boolean;
  mutasiLedgerIds?: string[];
  lines: OpnameLine[];
}

export function computeTotalKeluar(keluar: StockKeluarBreakdown): number {
  return (
    keluar.shopee +
    keluar.tiktokTokped +
    keluar.waOffline +
    keluar.toco +
    keluar.promosi
  );
}

/**
 * Rumus Kartu Stok AS-IS AGF:
 * Stok Akhir = Awal + Masuk (PO) - Keluar (Shopee + TikTok/Tokped + WA/Offline + Toco + Promosi) + Adj.
 */
export function computeStokAkhir(input: {
  stokAwal: number;
  masukPo: number;
  keluar: StockKeluarBreakdown;
  adjustment: number;
}): number {
  return (
    input.stokAwal +
    input.masukPo -
    computeTotalKeluar(input.keluar) +
    input.adjustment
  );
}

export function computeNilaiPersediaan(item: Pick<StockItem, "stokSistem" | "hpp">): number {
  return Math.max(0, item.stokSistem) * item.hpp;
}

export function evaluateStockHealth(item: {
  stokSistem: number;
  stokMinimum: number;
  selisihTerakhir?: number;
}): StockHealthStatus {
  if (item.stokSistem < 0) {
    return "minus";
  }
  if ((item.selisihTerakhir ?? 0) !== 0) {
    return "selisih";
  }
  if (item.stokSistem <= item.stokMinimum) {
    return "menipis";
  }
  return "aman";
}

export function computeOpnameSummary(lines: OpnameLine[]): {
  totalSku: number;
  cocok: number;
  selisihItem: number;
  totalSelisihUnit: number;
  dampakNilaiHpp: number;
} {
  let cocok = 0;
  let selisihItem = 0;
  let totalSelisihUnit = 0;
  let dampakNilaiHpp = 0;

  for (const line of lines) {
    const diff = line.stokFisik - line.stokSistem;
    if (diff === 0) {
      cocok += 1;
    } else {
      selisihItem += 1;
      totalSelisihUnit += diff;
      dampakNilaiHpp += diff * line.hpp;
    }
  }

  return {
    totalSku: lines.length,
    cocok,
    selisihItem,
    totalSelisihUnit,
    dampakNilaiHpp,
  };
}

export function canConductOpname(peran: string | readonly string[]): boolean {
  const list = typeof peran === "string" ? [peran] : peran;
  return list.some((r) => r === "warehouse" || r === "warehouse_staff" || r === "owner");
}

export function canApproveOpname(peran: string | readonly string[]): boolean {
  const list = typeof peran === "string" ? [peran] : peran;
  return list.includes("owner");
}
