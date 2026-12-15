/**
 * Domain Retur Fisik & Refund Dana (UC-19A–E dan UC-20A–B).
 *
 * Aturan Laporan Analisis AGF (§7.1, §8.6–8.8, Lampiran A.2):
 * - Status retur fisik dan status pengembalian dana DIPISAHKAN secara tegas.
 * - CS meninjau permohonan (UC-19E), tidak menyetujui atau membayar refund.
 * - Gudang menerima fisik barang retur ke karantina (UC-19B) — TIDAK menambah stok jual.
 * - QC menilai kelayakan fisik (UC-19C): layak jual vs cacat. Tidak memutuskan nilai refund.
 * - Gudang menjalankan disposisi fisik sesuai hasil QC (UC-19D): hanya qty layak jual
 *   yang masuk kembali ke stok tersedia (sekali saja).
 * - Owner memutuskan nilai refund dengan alasan wajib (UC-20A), dari akun berbeda bila merangkap.
 * - Finance memproses pembayaran refund HANYA setelah status dana `disetujui_owner` (UC-20B),
 *   dengan menyimpan referensi bukti transfer dana.
 *
 * File ini murni: tanpa ORM, Next.js, React, atau SDK eksternal.
 */

export type StatusReturFisik =
  | "diajukan"
  | "menunggu_barang"
  | "diterima_gudang"
  | "diinspeksi_qc"
  | "disposisi_selesai"
  | "ditolak_cs";

export type StatusRefundDana =
  | "menunggu_inspeksi"
  | "menunggu_keputusan_owner"
  | "disetujui_owner"
  | "ditolak_owner"
  | "selesai_dibayar"
  | "ditahan_klarifikasi";

export const STATUS_FISIK_LABEL: Record<StatusReturFisik, string> = {
  diajukan: "Diajukan pelanggan",
  menunggu_barang: "Menunggu barang kembali",
  diterima_gudang: "Diterima karantina Gudang",
  diinspeksi_qc: "Sudah diperiksa QC",
  disposisi_selesai: "Disposisi fisik selesai",
  ditolak_cs: "Ditutup / butuh klarifikasi CS",
};

export const STATUS_DANA_LABEL: Record<StatusRefundDana, string> = {
  menunggu_inspeksi: "Menunggu hasil pemeriksaan fisik",
  menunggu_keputusan_owner: "Menunggu keputusan Owner",
  disetujui_owner: "Disetujui Owner (siap dibayar Finance)",
  ditolak_owner: "Refund ditolak Owner",
  selesai_dibayar: "Refund selesai dibayar",
  ditahan_klarifikasi: "Dana ditahan untuk klarifikasi",
};

export interface ReturnAuditEntry {
  id: string;
  waktu: string;
  akunId: number;
  akunNama: string;
  peranAktif: string;
  aksi:
    | "cs_tinjau"
    | "gudang_terima_fisik"
    | "qc_inspeksi"
    | "gudang_disposisi"
    | "owner_putuskan_refund"
    | "finance_proses_refund";
  alasan: string;
  buktiRef: string | null;
  nilaiSebelum: Record<string, unknown>;
  nilaiSesudah: Record<string, unknown>;
}

export interface ReturnCase {
  id: number;
  kodeRetur: string;
  noPesanan: string;
  kanal: "shopee" | "tiktok" | "tokopedia" | "website";
  namaPelangganMask: string;
  itemId: number;
  sku: string;
  namaArtikel: string;
  qtyDiminta: number;
  nominalDiminta: number;
  alasanPelanggan: string;
  fotoBuktiRef: string;
  dibuatPada: string;

  // Status dipisahkan tegas
  statusFisik: StatusReturFisik;
  statusDana: StatusRefundDana;

  // Tahap CS (UC-19E)
  catatanCs: string | null;
  ditinjauCsOleh: string | null;

  // Tahap Gudang terima fisik (UC-19B)
  qtyDiterimaFisik: number | null;
  diterimaGudangOleh: string | null;
  diterimaGudangPada: string | null;

  // Tahap QC (UC-19C)
  qtyLayakJual: number | null;
  qtyCacat: number | null;
  catatanQc: string | null;
  diinspeksiQcOleh: string | null;

  // Tahap Gudang disposisi (UC-19D)
  disposisiDibukukan: boolean;
  disposisiOleh: string | null;
  disposisiPada: string | null;

  // Tahap Owner keputusan refund (UC-20A)
  nominalDisetujui: number | null;
  alasanKeputusanOwner: string | null;
  diputuskanOwnerAccountId: number | null;
  diputuskanOwnerOleh: string | null;
  diputuskanOwnerPada: string | null;

  // Tahap Finance proses pembayaran (UC-20B)
  referensiTransfer: string | null;
  diprosesFinanceOleh: string | null;
  diprosesFinancePada: string | null;

  audit: ReturnAuditEntry[];
}

export function canFinancePayRefund(rc: Pick<ReturnCase, "statusDana">): boolean {
  return rc.statusDana === "disetujui_owner";
}

export function canOwnerDecideRefund(
  rc: Pick<ReturnCase, "statusFisik" | "statusDana">,
): boolean {
  if (rc.statusDana === "selesai_dibayar") return false;
  return (
    rc.statusFisik === "diinspeksi_qc" ||
    rc.statusFisik === "disposisi_selesai" ||
    rc.statusDana === "menunggu_keputusan_owner" ||
    rc.statusDana === "ditahan_klarifikasi"
  );
}
