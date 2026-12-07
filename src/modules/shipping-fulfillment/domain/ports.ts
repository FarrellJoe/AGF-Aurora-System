import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import type {
  EkspedisiRecord,
  OrderForFulfillment,
  ShipmentRecord,
} from "./types";

export interface FulfillmentRepository {
  findActiveEkspedisiByKode(kode: string): Promise<EkspedisiRecord | null>;
  findOrderForFulfillment(pesananId: number): Promise<OrderForFulfillment | null>;
  assignSingleOrderTransaction(input: {
    pesananId: number;
    ekspedisiId: number;
    resi: string;
    expectedVersi: number;
    pelakuId: number;
    alasan: string | null;
    now: Date;
  }): Promise<{ shipmentId: number; versiBaru: number }>;
  findShipmentByResi(resi: string): Promise<ShipmentRecord | null>;
  findShipmentById(shipmentId: number): Promise<ShipmentRecord | null>;
  findShipmentByPesananId(pesananId: number): Promise<ShipmentRecord | null>;
  transitionOrderAndShipmentTransaction(input: {
    pesananId: number;
    shipmentId?: number;
    dariStatus: StatusPesanan;
    keStatus: StatusPesanan;
    expectedVersi: number;
    pelakuId: number | null;
    sumber: "staf" | "simulator" | "sistem";
    alasan: string | null;
    setPickupAt?: Date;
    setSelesaiAt?: Date;
    now: Date;
  }): Promise<{ versiBaru: number; statusLogId: number }>;
  getTrackingHistoryByResi(resi: string): Promise<{
    resi: string;
    ekspedisiNama: string;
    statusSaatIni: StatusPesanan;
    riwayat: Array<{ status: string; waktu: Date; sumber: string }>;
  } | null>;
  writeAudit(entry: {
    pelakuId: number | null;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void>;
}
