import type { ResolveReviewOutput, ReviewQueueItem, SkuMappingRecord } from "./types";

export interface SkuMappingRepository {
  listSkuMappings(tokoIds: number[] | null): Promise<SkuMappingRecord[]>;
  upsertSkuMapping(input: {
    tokoId: number;
    listingIdAsal: string;
    itemSku: string;
    aktif: boolean;
  }): Promise<SkuMappingRecord>;
  listOpenReviewQueue(tokoIds: number[] | null): Promise<ReviewQueueItem[]>;
  findReviewById(reviewId: number): Promise<ReviewQueueItem | null>;
  resolveReviewTransaction(input: {
    reviewId: number;
    itemSku: string;
    simpanPemetaan: boolean;
    expectedVersi: number;
    pelakuId: number;
    now: Date;
  }): Promise<ResolveReviewOutput>;
  writeAudit(entry: {
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void>;
}
