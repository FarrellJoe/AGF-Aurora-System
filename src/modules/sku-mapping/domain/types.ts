export interface SkuMappingRecord {
  id: number;
  tokoId: number;
  tokoKode: string;
  kanal: string;
  listingIdAsal: string;
  itemId: number;
  itemSku: string;
  itemNama: string;
  aktif: boolean;
}

export interface ReviewQueueItem {
  id: number;
  barisId: number | null;
  pesananId: number;
  tokoId: number;
  tokoKode: string;
  kanal: string;
  idAsal: string;
  listingIdAsal: string | null;
  alasan: string;
  status: "terbuka" | "selesai";
  pesananVersi: number;
}

export interface ResolveReviewOutput {
  reviewId: number;
  status: "selesai";
  pemetaanId: number | null;
  pesananDiperbarui: number[];
  pesananStatus: string;
}
