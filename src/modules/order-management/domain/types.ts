import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";

export const SUMMARY_STAGES = [
  { kode: "diproses_admin", label: "Diproses Admin", keterangan: "Atur pengiriman" },
  { kode: "menunggu_diresi", label: "Menunggu Diresi", keterangan: "Cetak dan tempel resi" },
  { kode: "sudah_diresi", label: "Sudah Diresi", keterangan: "Tunggu packing" },
  { kode: "menunggu_pickup", label: "Menunggu Pickup", keterangan: "Tunggu kurir" },
  { kode: "dikirim", label: "Dikirim", keterangan: "Dibawa kurir" },
  { kode: "selesai", label: "Selesai", keterangan: "Sudah diterima" },
] as const;

export const STATUS_LABELS: Readonly<Record<StatusPesanan, string>> = {
  belum_dibayar: "Belum Dibayar",
  diproses_admin: "Diproses Admin",
  menunggu_diresi: "Menunggu Diresi",
  sudah_diresi: "Sudah Diresi",
  menunggu_pickup: "Menunggu Pickup",
  dikirim: "Dikirim",
  selesai: "Selesai",
  retur: "Retur",
  dibatalkan: "Dibatalkan",
};

export type BatasFilter = "kurang_24_jam" | "sudah_lewat" | "ada_catatan";

export interface OrderListFilter {
  status?: StatusPesanan;
  kanal?: string[];
  tokoKode?: string;
  ekspedisi?: string;
  batas?: BatasFilter;
  q?: string;
  limit: number;
  cursor?: string;
}

export interface OrderLineSummaryDto {
  id: number;
  listing_id_asal: string;
  sku: string | null;
  nama: string | null;
  qty: number;
  harga: number;
  status_pemetaan: "terpetakan" | "tinjauan";
}

export interface OrderCardDto {
  id: number;
  id_asal: string;
  kanal: string;
  toko: { id: number; kode: string; nama: string; mode_uji: boolean };
  status: StatusPesanan;
  status_label: string;
  batas_kirim: string | null;
  terlambat: boolean;
  lewat_jam: number | null;
  versi: number;
  ada_tinjauan_terbuka: boolean;
  catatan_tim: string | null;
  pembayaran: { metode: string; total: number };
  penerima: { kota: string; nama: string; hp: string; alamat?: string };
  pengiriman: {
    ekspedisi: string | null;
    status: string;
    resi: string | null;
    diatur_oleh?: "marketplace" | "internal";
  };
  baris: OrderLineSummaryDto[];
  waktu: { order: string; dibayar: string | null };
}

export interface OrderDetailDto extends OrderCardDto {
  pii_terbuka: boolean;
  status_log: Array<{
    id: number;
    dari_status: string | null;
    ke_status: string;
    sumber: string;
    alasan: string | null;
    waktu: string;
  }>;
  catatan: Array<{
    id: number;
    penulis_nama: string;
    isi: string;
    dibuat_at: string;
  }>;
}

export interface OrderSummaryDto {
  tahap: Array<{
    kode: string;
    label: string;
    keterangan: string;
    jumlah: number;
  }>;
  belum_dibayar: number;
  terlambat: number;
  dibuat_pada: string;
  cache_detik: number;
}
