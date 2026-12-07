import { describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import { Errors } from "@/shared/errors/app-error";
import type { SkuMappingRepository } from "../domain/ports";
import type {
  ResolveReviewOutput,
  ReviewQueueItem,
  SkuMappingRecord,
} from "../domain/types";
import { SkuMappingService } from "../services/sku-mapping-service";

class InMemorySkuMappingRepository implements SkuMappingRepository {
  public mappings: SkuMappingRecord[] = [];
  public reviews: ReviewQueueItem[] = [
    {
      id: 501,
      barisId: 9001,
      pesananId: 88232,
      tokoId: 10,
      tokoKode: "agf-sim-shopee",
      kanal: "shopee",
      idAsal: "SHP-SKU-0001",
      listingIdAsal: "SHP-UNKNOWN-1",
      alasan: "sku_tak_dikenal",
      status: "terbuka",
      pesananVersi: 1,
    },
  ];
  public audits: Array<{ aksi: string; ref: string }> = [];

  async listSkuMappings(tokoIds: number[] | null): Promise<SkuMappingRecord[]> {
    if (tokoIds === null) return this.mappings;
    return this.mappings.filter((m) => tokoIds.includes(m.tokoId));
  }

  async upsertSkuMapping(input: {
    tokoId: number;
    listingIdAsal: string;
    itemSku: string;
    aktif: boolean;
  }): Promise<SkuMappingRecord> {
    const existing = this.mappings.find(
      (m) => m.tokoId === input.tokoId && m.listingIdAsal === input.listingIdAsal,
    );
    if (existing) {
      existing.itemSku = input.itemSku;
      existing.aktif = input.aktif;
      return existing;
    }
    const created: SkuMappingRecord = {
      id: this.mappings.length + 1,
      tokoId: input.tokoId,
      tokoKode: "agf-sim-shopee",
      kanal: "shopee",
      listingIdAsal: input.listingIdAsal,
      itemId: 101,
      itemSku: input.itemSku,
      itemNama: "AGF Everyday Crew Hitam M",
      aktif: input.aktif,
    };
    this.mappings.push(created);
    return created;
  }

  async listOpenReviewQueue(tokoIds: number[] | null): Promise<ReviewQueueItem[]> {
    return this.reviews.filter(
      (r) => r.status === "terbuka" && (tokoIds === null || tokoIds.includes(r.tokoId)),
    );
  }

  async findReviewById(reviewId: number): Promise<ReviewQueueItem | null> {
    return this.reviews.find((r) => r.id === reviewId) ?? null;
  }

  async resolveReviewTransaction(input: {
    reviewId: number;
    itemSku: string;
    simpanPemetaan: boolean;
    expectedVersi: number;
    pelakuId: number;
    now: Date;
  }): Promise<ResolveReviewOutput> {
    const review = this.reviews.find((r) => r.id === input.reviewId);
    if (!review) throw Errors.notFound("Tinjauan tidak ditemukan.");
    if (review.pesananVersi !== input.expectedVersi) {
      throw Errors.versionConflict(input.expectedVersi, review.pesananVersi);
    }

    let pemetaanId: number | null = null;
    if (input.simpanPemetaan && review.listingIdAsal) {
      const m = await this.upsertSkuMapping({
        tokoId: review.tokoId,
        listingIdAsal: review.listingIdAsal,
        itemSku: input.itemSku,
        aktif: true,
      });
      pemetaanId = m.id;
    }

    review.status = "selesai";
    review.pesananVersi += 1;

    return {
      reviewId: review.id,
      status: "selesai",
      pemetaanId,
      pesananDiperbarui: [review.pesananId],
      pesananStatus: "diproses_admin",
    };
  }

  async writeAudit(entry: { aksi: string; ref: string }): Promise<void> {
    this.audits.push({ aksi: entry.aksi, ref: entry.ref });
  }
}

describe("sku-mapping · SkuMappingService", () => {
  const salesAdmin: AuthenticatedActor = {
    penggunaId: 2,
    login: "ilham@agf.id",
    nama: "Mas Ilham",
    peran: ["sales_admin"],
    tokoScope: [10],
  };

  const adminTokoLain: AuthenticatedActor = {
    penggunaId: 9,
    login: "admin2@agf.id",
    nama: "Admin Lain",
    peran: ["sales_admin"],
    tokoScope: [20],
  };

  it("FR-3.2 & UAT-03 · resolve tinjauan memetakan SKU tanpa membuat ulang pesanan dan menulis audit", async () => {
    const repo = new InMemorySkuMappingRepository();
    const service = new SkuMappingService(repo);

    const res = await service.resolveReview(salesAdmin, {
      reviewId: 501,
      itemSku: "AGF-EC-BK-M",
      simpanPemetaan: true,
      versi: 1,
    });

    expect(res.status).toBe("selesai");
    expect(res.pesananDiperbarui).toEqual([88232]);
    expect(res.pemetaanId).toBe(1);
    expect(await service.listOpenReviewQueue(salesAdmin)).toHaveLength(0);
    expect(await service.listMappings(salesAdmin)).toHaveLength(1);
    expect(repo.audits.some((a) => a.aksi === "review_queue.resolve")).toBe(true);
  });

  it("resolve tinjauan dengan versi usang mengembalikan 409 VERSION_CONFLICT", async () => {
    const repo = new InMemorySkuMappingRepository();
    const service = new SkuMappingService(repo);

    await expect(
      service.resolveReview(salesAdmin, {
        reviewId: 501,
        itemSku: "AGF-EC-BK-M",
        simpanPemetaan: true,
        versi: 99,
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "VERSION_CONFLICT",
    });
  });

  it("Admin di luar scope toko tidak bisa menyelesaikan tinjauan toko lain (404 NOT_FOUND)", async () => {
    const repo = new InMemorySkuMappingRepository();
    const service = new SkuMappingService(repo);

    await expect(
      service.resolveReview(adminTokoLain, {
        reviewId: 501,
        itemSku: "AGF-EC-BK-M",
        simpanPemetaan: true,
        versi: 1,
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });
  });
});
