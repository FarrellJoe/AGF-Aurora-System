export const STATUS_PESANAN_LIST = [
  "belum_dibayar",
  "diproses_admin",
  "menunggu_diresi",
  "sudah_diresi",
  "menunggu_pickup",
  "dikirim",
  "selesai",
  "retur",
  "dibatalkan",
] as const;

export type StatusPesanan = (typeof STATUS_PESANAN_LIST)[number];

/**
 * Aturan transisi status maju persis Diagram 4.1 PRD.
 */
const FORWARD_TRANSITIONS: Readonly<Record<StatusPesanan, readonly StatusPesanan[]>> = {
  belum_dibayar: ["diproses_admin", "dibatalkan"],
  diproses_admin: ["menunggu_diresi", "dibatalkan"],
  menunggu_diresi: ["sudah_diresi", "dibatalkan"],
  sudah_diresi: ["menunggu_pickup"],
  menunggu_pickup: ["dikirim"],
  dikirim: ["selesai", "retur"],
  selesai: [],
  retur: [],
  dibatalkan: [],
};

/**
 * Urutan progres utama untuk memvalidasi perubahan mundur oleh Owner.
 * Pesanan `dibatalkan` dan `selesai` bersifat terminal (tidak boleh dihidupkan kembali).
 */
const STAGE_ORDER: Readonly<Partial<Record<StatusPesanan, number>>> = {
  belum_dibayar: 0,
  diproses_admin: 1,
  menunggu_diresi: 2,
  sudah_diresi: 3,
  menunggu_pickup: 4,
  dikirim: 5,
};

export function isTerminalStatus(status: StatusPesanan): boolean {
  return status === "selesai" || status === "dibatalkan";
}

export function canTransitionForward(from: StatusPesanan, to: StatusPesanan): boolean {
  return FORWARD_TRANSITIONS[from].includes(to);
}

/**
 * Perubahan status mundur hanya diperbolehkan untuk Owner pada tahap operasional
 * (bukan dari `dibatalkan` atau `selesai`) dengan alasan tertulis.
 */
export function canOwnerRevertStatus(from: StatusPesanan, to: StatusPesanan): boolean {
  if (isTerminalStatus(from) || to === "dibatalkan" || to === "retur") {
    return false;
  }
  const fromOrder = STAGE_ORDER[from];
  const toOrder = STAGE_ORDER[to];
  if (fromOrder === undefined || toOrder === undefined) return false;
  return toOrder < fromOrder;
}

/**
 * Pemetaan status bawaan kanal ke status internal (FR-2.4).
 * Status yang tidak dikenal mengembalikan null sehingga masuk antrean tinjauan.
 */
const DEFAULT_STATUS_MAP: Readonly<Record<string, StatusPesanan>> = {
  // Shopee
  UNPAID: "belum_dibayar",
  READY_TO_SHIP: "diproses_admin",
  PROCESSED: "diproses_admin",
  SHIPPED: "dikirim",
  COMPLETED: "selesai",
  CANCELLED: "dibatalkan",
  IN_CANCEL: "dibatalkan",
  // TikTok Shop
  AWAITING_PAYMENT: "belum_dibayar",
  AWAITING_SHIPMENT: "diproses_admin",
  AWAITING_COLLECTION: "menunggu_pickup",
  IN_TRANSIT: "dikirim",
  DELIVERED: "selesai",
  CANCELED: "dibatalkan",
  // Tokopedia
  WAITING_PAYMENT: "belum_dibayar",
  ORDER_CONFIRMED: "diproses_admin",
  IN_SHIPPING: "dikirim",
  ORDER_FINISHED: "selesai",
  ORDER_REJECTED: "dibatalkan",
  // Retur ringkas
  RETURN_REQUESTED: "retur",
};

export function normalizeChannelStatusDefault(statusKanal: string): StatusPesanan | null {
  const key = statusKanal.trim().toUpperCase();
  return DEFAULT_STATUS_MAP[key] ?? null;
}
