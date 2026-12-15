/**
 * Domain Keuangan & Rekonsiliasi Payout AGF (Basis Akrual).
 *
 * Acuan:
 * - Google Sheets AS-IS AGF: tab `Recap PL`, `Sales Shopee`, `Sales TikTok-Tokopedia`,
 *   `Dana Cair Bulan Ini/Depan`, `Income TikTok Bulan Ini/Depan`, `Sales WhatsApp/Offline`.
 * - Laporan Analisis AGF: pemisahan data keuangan — hanya Owner yang boleh melihat
 *   HPP, margin, potongan marketplace, dan laporan laba rugi.
 *
 * File ini murni: tanpa ORM, Next.js, React, atau SDK eksternal.
 */

export const KANAL_KEUANGAN = [
  "shopee",
  "tiktok_tokopedia",
  "whatsapp_offline",
  "toco",
] as const;

export type KanalKeuangan = (typeof KANAL_KEUANGAN)[number];

export const KANAL_KEUANGAN_LABEL: Record<KanalKeuangan, string> = {
  shopee: "Shopee",
  tiktok_tokopedia: "TikTok Shop / Tokopedia",
  whatsapp_offline: "WhatsApp / Offline",
  toco: "Toco",
};

export type StatusPencairan =
  | "cair_bulan_ini"
  | "pending_bulan_depan"
  | "belum_cocok"
  | "hilang_tanpa_kompensasi";

export const STATUS_PENCAIRAN_LABEL: Record<StatusPencairan, string> = {
  cair_bulan_ini: "Dicairkan bulan ini",
  pending_bulan_depan: "Pending (cair bulan depan)",
  belum_cocok: "Belum masuk laporan cair",
  hilang_tanpa_kompensasi: "Hilang tanpa kompensasi",
};

/**
 * Rincian potongan marketplace (bernilai negatif untuk potongan/biaya, positif untuk subsidi).
 * Mengikuti kolom `Sales Shopee` & `Sales TikTok-Tokopedia` pada spreadsheet AS-IS.
 */
export interface PotonganMarketplace {
  biayaAdminKomisi: number;
  biayaLayananDanXtra: number;
  biayaProsesPesanan: number;
  biayaIklanDanAms: number;
  selisihOngkirDanSubsidi: number;
  voucherDanLainnya: number;
}

export interface PayoutEntry {
  id: number;
  noPesanan: string;
  kanal: KanalKeuangan;
  periode: string; // YYYY-MM
  tanggalOrder: string; // YYYY-MM-DD
  tanggalCair: string | null;
  statusPencairan: StatusPencairan;
  ringkasanItem: string;
  grossSales: number;
  potongan: PotonganMarketplace;
  nettDiterima: number;
  hpp: number;
  kerugianHilang: number;
  catatan: string;
}

export interface RecapBucket {
  jumlahOrder: number;
  grossSales: number;
  biayaAdminKomisi: number;
  biayaLayananDanXtra: number;
  biayaProsesPesanan: number;
  biayaIklanDanAms: number;
  selisihOngkirDanSubsidi: number;
  voucherDanLainnya: number;
  totalPotongan: number;
  nettDiterima: number;
  nettCocok: boolean;
  hpp: number;
  kerugianHilang: number;
  grossProfit: number;
  marginPersen: number;
}

export interface ChannelRecapSummary {
  kanal: KanalKeuangan;
  /** Semua order bulan berjalan yang sudah masuk laporan (cair bulan ini + pending bulan depan + hilang). */
  orderBulanIni: RecapBucket;
  dicairkanBulanIni: RecapBucket;
  pendingBulanDepan: RecapBucket;
  belumCocokCount: number;
  belumCocokGross: number;
}

export interface CombinedRecapSummary {
  orderBulanIni: RecapBucket;
  dicairkanBulanIni: RecapBucket;
  pendingBulanDepan: RecapBucket;
  belumCocokCount: number;
  belumCocokGross: number;
  perKanal: ChannelRecapSummary[];
}

export type StatusMutasiBank = "belum_cocok" | "cocok";

export interface BankMutationEntry {
  id: number;
  tanggal: string;
  rekening: string;
  referensiBank: string;
  deskripsi: string;
  nominal: number;
  status: StatusMutasiBank;
  payoutEntryId: number | null;
  dicocokkanOleh: string | null;
  dicocokkanPada: string | null;
}

export interface ExpenseEntry {
  id: number;
  tanggal: string;
  periode: string;
  kategori: "operasional" | "packing" | "iklan" | "obras_makloon" | "lainnya";
  deskripsi: string;
  nominal: number;
  buktiRef: string;
  dicatatOleh: string;
  dicatatOlehAccountId: number;
}

export type StatusPeriode = "terbuka" | "tertutup";

export interface PeriodAuditEntry {
  waktu: string;
  aksi: "tutup_periode" | "buka_periode";
  akunId: number;
  akunNama: string;
  peranAktif: string;
  alasan: string;
  statusSebelum: StatusPeriode;
  statusSesudah: StatusPeriode;
}

export interface AccountingPeriod {
  periode: string; // YYYY-MM
  label: string;
  status: StatusPeriode;
  diubahTerakhirAt: string;
  diubahOleh: string;
  riwayat: PeriodAuditEntry[];
}

export interface PayoutOpsEntry {
  id: number;
  noPesanan: string;
  kanal: KanalKeuangan;
  periode: string;
  tanggalOrder: string;
  tanggalCair: string | null;
  statusPencairan: StatusPencairan;
  ringkasanItem: string;
  grossSales: number;
  potongan: PotonganMarketplace;
  nettDiterima: number;
  catatan: string;
}

/** Pemisahan data keuangan: hanya Owner yang berhak melihat HPP, margin, dan Recap P/L lengkap. */
export function canViewFinance(peran: readonly string[]): boolean {
  return peran.includes("owner");
}

/** Finance & Owner dapat mengakses ruang rekonsiliasi payout, mutasi bank, beban, dan refund disetujui. */
export function canAccessFinanceReconciliation(peran: readonly string[]): boolean {
  return peran.includes("owner") || peran.includes("finance");
}

export function computeTotalPotongan(p: PotonganMarketplace): number {
  return (
    p.biayaAdminKomisi +
    p.biayaLayananDanXtra +
    p.biayaProsesPesanan +
    p.biayaIklanDanAms +
    p.selisihOngkirDanSubsidi +
    p.voucherDanLainnya
  );
}

export function computeExpectedNett(entry: Pick<PayoutEntry, "grossSales" | "potongan">): number {
  return entry.grossSales + computeTotalPotongan(entry.potongan);
}

/** Validasi silang AS-IS: `cek: Gross + Potongan = NETT`. */
export function isNettBalanced(entry: Pick<PayoutEntry, "grossSales" | "potongan" | "nettDiterima">): boolean {
  return computeExpectedNett(entry) === entry.nettDiterima;
}

/** Gross Profit = NETT Dana Diterima − HPP − Kerugian Barang Hilang tanpa kompensasi. */
export function computeGrossProfit(
  entry: Pick<PayoutEntry, "nettDiterima" | "hpp" | "kerugianHilang">,
): number {
  return entry.nettDiterima - entry.hpp - entry.kerugianHilang;
}

function summarizeBucket(entries: readonly PayoutEntry[]): RecapBucket {
  let grossSales = 0;
  let biayaAdminKomisi = 0;
  let biayaLayananDanXtra = 0;
  let biayaProsesPesanan = 0;
  let biayaIklanDanAms = 0;
  let selisihOngkirDanSubsidi = 0;
  let voucherDanLainnya = 0;
  let nettDiterima = 0;
  let hpp = 0;
  let kerugianHilang = 0;

  for (const e of entries) {
    grossSales += e.grossSales;
    biayaAdminKomisi += e.potongan.biayaAdminKomisi;
    biayaLayananDanXtra += e.potongan.biayaLayananDanXtra;
    biayaProsesPesanan += e.potongan.biayaProsesPesanan;
    biayaIklanDanAms += e.potongan.biayaIklanDanAms;
    selisihOngkirDanSubsidi += e.potongan.selisihOngkirDanSubsidi;
    voucherDanLainnya += e.potongan.voucherDanLainnya;
    nettDiterima += e.nettDiterima;
    hpp += e.hpp;
    kerugianHilang += e.kerugianHilang;
  }

  const totalPotongan =
    biayaAdminKomisi +
    biayaLayananDanXtra +
    biayaProsesPesanan +
    biayaIklanDanAms +
    selisihOngkirDanSubsidi +
    voucherDanLainnya;
  const grossProfit = nettDiterima - hpp - kerugianHilang;
  const marginPersen = grossSales > 0 ? Math.round((grossProfit / grossSales) * 1000) / 10 : 0;

  return {
    jumlahOrder: entries.length,
    grossSales,
    biayaAdminKomisi,
    biayaLayananDanXtra,
    biayaProsesPesanan,
    biayaIklanDanAms,
    selisihOngkirDanSubsidi,
    voucherDanLainnya,
    totalPotongan,
    nettDiterima,
    nettCocok: grossSales + totalPotongan === nettDiterima,
    hpp,
    kerugianHilang,
    grossProfit,
    marginPersen,
  };
}

export function computeChannelRecap(
  allEntries: readonly PayoutEntry[],
  kanal: KanalKeuangan,
): ChannelRecapSummary {
  const byChannel = allEntries.filter((e) => e.kanal === kanal);
  const belumCocok = byChannel.filter((e) => e.statusPencairan === "belum_cocok");
  const cairIni = byChannel.filter(
    (e) => e.statusPencairan === "cair_bulan_ini" || e.statusPencairan === "hilang_tanpa_kompensasi",
  );
  const pendingDepan = byChannel.filter((e) => e.statusPencairan === "pending_bulan_depan");
  const resmi = [...cairIni, ...pendingDepan];

  return {
    kanal,
    orderBulanIni: summarizeBucket(resmi),
    dicairkanBulanIni: summarizeBucket(cairIni),
    pendingBulanDepan: summarizeBucket(pendingDepan),
    belumCocokCount: belumCocok.length,
    belumCocokGross: belumCocok.reduce((acc, e) => acc + e.grossSales, 0),
  };
}

export function computeCombinedRecap(allEntries: readonly PayoutEntry[]): CombinedRecapSummary {
  const perKanal = KANAL_KEUANGAN.map((k) => computeChannelRecap(allEntries, k));
  const belumCocok = allEntries.filter((e) => e.statusPencairan === "belum_cocok");
  const cairIni = allEntries.filter(
    (e) => e.statusPencairan === "cair_bulan_ini" || e.statusPencairan === "hilang_tanpa_kompensasi",
  );
  const pendingDepan = allEntries.filter((e) => e.statusPencairan === "pending_bulan_depan");
  const resmi = [...cairIni, ...pendingDepan];

  return {
    orderBulanIni: summarizeBucket(resmi),
    dicairkanBulanIni: summarizeBucket(cairIni),
    pendingBulanDepan: summarizeBucket(pendingDepan),
    belumCocokCount: belumCocok.length,
    belumCocokGross: belumCocok.reduce((acc, e) => acc + e.grossSales, 0),
    perKanal,
  };
}

function csvCell(value: string | number | null): string {
  const str = value === null ? "" : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildFinanceCsvExport(entries: readonly PayoutEntry[]): string {
  const header = [
    "No Pesanan",
    "Kanal",
    "Tanggal Order",
    "Tanggal Cair",
    "Status Pencairan",
    "Ringkasan Item",
    "Gross Sales",
    "Total Potongan",
    "NETT Diterima",
    "HPP",
    "Kerugian Hilang",
    "Gross Profit",
    "Cek Balance",
  ];
  const rows = entries.map((e) => [
    e.noPesanan,
    KANAL_KEUANGAN_LABEL[e.kanal],
    e.tanggalOrder,
    e.tanggalCair ?? "",
    STATUS_PENCAIRAN_LABEL[e.statusPencairan],
    e.ringkasanItem,
    e.grossSales,
    computeTotalPotongan(e.potongan),
    e.nettDiterima,
    e.hpp,
    e.kerugianHilang,
    computeGrossProfit(e),
    isNettBalanced(e) ? "COCOK" : "SELISIH",
  ]);
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
}

/**
 * Ekspor CSV operasional khusus peran Finance (tanpa kolom HPP, Kerugian HPP, atau Gross Profit/Margin).
 */
export function buildFinanceOpsCsvExport(entries: readonly PayoutOpsEntry[]): string {
  const header = [
    "No Pesanan",
    "Kanal",
    "Tanggal Order",
    "Tanggal Cair",
    "Status Pencairan",
    "Ringkasan Item",
    "Gross Sales",
    "Total Potongan",
    "NETT Diterima",
    "Cek Balance",
  ];
  const rows = entries.map((e) => [
    e.noPesanan,
    KANAL_KEUANGAN_LABEL[e.kanal],
    e.tanggalOrder,
    e.tanggalCair ?? "",
    STATUS_PENCAIRAN_LABEL[e.statusPencairan],
    e.ringkasanItem,
    e.grossSales,
    computeTotalPotongan(e.potongan),
    e.nettDiterima,
    isNettBalanced(e) ? "COCOK" : "SELISIH",
  ]);
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
}
