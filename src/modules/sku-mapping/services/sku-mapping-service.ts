import { assertHasRole, assertTokoAccess } from "@/modules/auth-access/domain/policies";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import { Errors } from "@/shared/errors/app-error";
import type { SkuMappingRepository } from "../domain/ports";
import type {
  ResolveReviewOutput,
  ReviewQueueItem,
  SkuMappingRecord,
} from "../domain/types";

export class SkuMappingService {
  constructor(
    private readonly repo: SkuMappingRepository,
    private readonly clock: { now: () => Date } = { now: () => new Date() },
  ) {}

  async listMappings(actor: AuthenticatedActor): Promise<SkuMappingRecord[]> {
    assertHasRole(actor, ["owner", "sales_admin"]);
    return this.repo.listSkuMappings(actor.tokoScope);
  }

  async upsertMapping(
    actor: AuthenticatedActor,
    input: { tokoId: number; listingIdAsal: string; itemSku: string; aktif?: boolean },
  ): Promise<SkuMappingRecord> {
    assertHasRole(actor, ["owner", "sales_admin"]);
    assertTokoAccess(actor, input.tokoId, "not_found");

    const result = await this.repo.upsertSkuMapping({
      tokoId: input.tokoId,
      listingIdAsal: input.listingIdAsal.trim(),
      itemSku: input.itemSku.trim(),
      aktif: input.aktif ?? true,
    });

    await this.repo.writeAudit({
      pelakuId: actor.penggunaId,
      aksi: "sku_mapping.upsert",
      ref: `sku_mapping:${result.id}`,
      perubahan: {
        toko_id: result.tokoId,
        listing_id_asal: result.listingIdAsal,
        item_sku: result.itemSku,
        aktif: result.aktif,
      },
      waktu: this.clock.now(),
    });

    return result;
  }

  async listOpenReviewQueue(actor: AuthenticatedActor): Promise<ReviewQueueItem[]> {
    assertHasRole(actor, ["owner", "sales_admin"]);
    return this.repo.listOpenReviewQueue(actor.tokoScope);
  }

  async resolveReview(
    actor: AuthenticatedActor,
    input: {
      reviewId: number;
      itemSku: string;
      simpanPemetaan: boolean;
      versi: number;
    },
  ): Promise<ResolveReviewOutput> {
    assertHasRole(actor, ["owner", "sales_admin"]);
    const review = await this.repo.findReviewById(input.reviewId);
    if (!review) {
      throw Errors.notFound("Item antrean tinjauan tidak ditemukan.");
    }
    assertTokoAccess(actor, review.tokoId, "not_found");

    const now = this.clock.now();
    const res = await this.repo.resolveReviewTransaction({
      reviewId: input.reviewId,
      itemSku: input.itemSku.trim(),
      simpanPemetaan: input.simpanPemetaan,
      expectedVersi: input.versi,
      pelakuId: actor.penggunaId,
      now,
    });

    await this.repo.writeAudit({
      pelakuId: actor.penggunaId,
      aksi: "review_queue.resolve",
      ref: `antrean_tinjauan:${review.id}`,
      perubahan: {
        pesanan_id: review.pesananId,
        item_sku: input.itemSku.trim(),
        simpan_pemetaan: input.simpanPemetaan,
        pemetaan_id: res.pemetaanId,
      },
      waktu: now,
    });

    return res;
  }
}
