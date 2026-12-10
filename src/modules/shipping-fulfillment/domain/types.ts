import type { KanalSimulasi } from "@/modules/channel-ingest/domain/entities";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";

export interface EkspedisiRecord {
  id: number;
  kode: string;
  nama: string;
  jenis: "reguler" | "instant" | "sameday";
  aktif: boolean;
}

export interface OrderForFulfillment {
  id: number;
  tokoId: number;
  kanal?: KanalSimulasi;
  ekspedisiDiminta?: string | null;
  status: StatusPesanan;
  batasKirim: Date | null;
  versi: number;
  hasOpenReview: boolean;
  items: Array<{ itemId: number | null; qty: number }>;
}

export interface ShipmentRecord {
  id: number;
  pesananId: number;
  tokoId: number;
  ekspedisiId: number;
  ekspedisiNama: string;
  resi: string;
  status: StatusPesanan;
  pesananStatus: StatusPesanan;
  pesananVersi: number;
  resiTerbitAt: Date | null;
  pickupAt: Date | null;
  selesaiAt: Date | null;
  items: Array<{ itemId: number | null; qty: number }>;
}

export interface AssignShipmentItemResult {
  pesanan_id: number;
  status: "berhasil" | "gagal";
  status_baru?: "menunggu_diresi";
  resi?: string;
  error?: { code: string; message: string };
}

export interface AssignShipmentsResult {
  ringkasan: { berhasil: number; gagal: number };
  hasil: AssignShipmentItemResult[];
}

export interface ScanResiResult {
  pesanan_id: number;
  status_sebelum: StatusPesanan;
  status_sesudah: StatusPesanan;
  perubahan: boolean;
}

export interface TrackPackageResult {
  resi: string;
  ekspedisi: string;
  status_saat_ini: StatusPesanan;
  riwayat: Array<{
    status: string;
    waktu: string;
    sumber: string;
  }>;
}
