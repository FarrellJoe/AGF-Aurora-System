import { and, eq, inArray, sql } from "drizzle-orm";
import type { AppDb } from "@/shared/db/client";
import {
  antreanTinjauan,
  audit,
  barisPesanan,
  item,
  pesanan,
  skuMapping,
  toko,
} from "@/shared/db/schema";
import { Errors } from "@/shared/errors/app-error";
import type { SkuMappingRepository } from "../domain/ports";
import type { ResolveReviewOutput, ReviewQueueItem, SkuMappingRecord } from "../domain/types";

export class DrizzleSkuMappingRepository implements SkuMappingRepository {
  constructor(private readonly db: AppDb) {}

  async listSkuMappings(tokoIds: number[] | null): Promise<SkuMappingRecord[]> {
    if (tokoIds !== null && tokoIds.length === 0) return [];

    const query = this.db
      .select({
        id: skuMapping.id,
        tokoId: skuMapping.tokoId,
        tokoKode: toko.kodeToko,
        kanal: toko.kanal,
        listingIdAsal: skuMapping.listingIdAsal,
        itemId: skuMapping.itemId,
        itemSku: item.sku,
        itemNama: item.nama,
        aktif: skuMapping.aktif,
      })
      .from(skuMapping)
      .innerJoin(toko, eq(toko.id, skuMapping.tokoId))
      .innerJoin(item, eq(item.id, skuMapping.itemId));

    const rows =
      tokoIds !== null
        ? await query.where(inArray(skuMapping.tokoId, tokoIds))
        : await query;

    return rows;
  }

  async upsertSkuMapping(input: {
    tokoId: number;
    listingIdAsal: string;
    itemSku: string;
    aktif: boolean;
  }): Promise<SkuMappingRecord> {
    const [foundItem] = await this.db
      .select()
      .from(item)
      .where(eq(item.sku, input.itemSku))
      .limit(1);

    if (!foundItem) {
      throw Errors.validationFailed("SKU internal tidak ditemukan.", [
        { field: "item_sku", issue: `SKU '${input.itemSku}' tidak ada di master item.` },
      ]);
    }

    const [foundToko] = await this.db
      .select()
      .from(toko)
      .where(eq(toko.id, input.tokoId))
      .limit(1);

    if (!foundToko) {
      throw Errors.notFound("Toko tidak ditemukan.");
    }

    const [upserted] = await this.db
      .insert(skuMapping)
      .values({
        tokoId: input.tokoId,
        listingIdAsal: input.listingIdAsal,
        itemId: foundItem.id,
        aktif: input.aktif,
      })
      .onConflictDoUpdate({
        target: [skuMapping.tokoId, skuMapping.listingIdAsal],
        set: { itemId: foundItem.id, aktif: input.aktif },
      })
      .returning();

    if (!upserted) {
      throw new Error("Gagal menyimpan pemetaan SKU.");
    }

    return {
      id: upserted.id,
      tokoId: upserted.tokoId,
      tokoKode: foundToko.kodeToko,
      kanal: foundToko.kanal,
      listingIdAsal: upserted.listingIdAsal,
      itemId: foundItem.id,
      itemSku: foundItem.sku,
      itemNama: foundItem.nama,
      aktif: upserted.aktif,
    };
  }

  async listOpenReviewQueue(tokoIds: number[] | null): Promise<ReviewQueueItem[]> {
    if (tokoIds !== null && tokoIds.length === 0) return [];

    const conditions = [eq(antreanTinjauan.status, "terbuka")];
    if (tokoIds !== null) {
      conditions.push(inArray(pesanan.tokoId, tokoIds));
    }

    const rows = await this.db
      .select({
        id: antreanTinjauan.id,
        barisId: antreanTinjauan.barisId,
        pesananId: antreanTinjauan.pesananId,
        tokoId: pesanan.tokoId,
        tokoKode: toko.kodeToko,
        kanal: toko.kanal,
        idAsal: pesanan.idAsal,
        listingIdAsal: barisPesanan.listingIdAsal,
        alasan: antreanTinjauan.alasan,
        status: antreanTinjauan.status,
        pesananVersi: pesanan.versi,
      })
      .from(antreanTinjauan)
      .innerJoin(pesanan, eq(pesanan.id, antreanTinjauan.pesananId))
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .leftJoin(barisPesanan, eq(barisPesanan.id, antreanTinjauan.barisId))
      .where(and(...conditions));

    return rows.map((r) => ({
      ...r,
      status: r.status as "terbuka" | "selesai",
    }));
  }

  async findReviewById(reviewId: number): Promise<ReviewQueueItem | null> {
    const rows = await this.db
      .select({
        id: antreanTinjauan.id,
        barisId: antreanTinjauan.barisId,
        pesananId: antreanTinjauan.pesananId,
        tokoId: pesanan.tokoId,
        tokoKode: toko.kodeToko,
        kanal: toko.kanal,
        idAsal: pesanan.idAsal,
        listingIdAsal: barisPesanan.listingIdAsal,
        alasan: antreanTinjauan.alasan,
        status: antreanTinjauan.status,
        pesananVersi: pesanan.versi,
      })
      .from(antreanTinjauan)
      .innerJoin(pesanan, eq(pesanan.id, antreanTinjauan.pesananId))
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .leftJoin(barisPesanan, eq(barisPesanan.id, antreanTinjauan.barisId))
      .where(eq(antreanTinjauan.id, reviewId))
      .limit(1);

    const row = rows[0];
    if (!row) return null;
    return { ...row, status: row.status as "terbuka" | "selesai" };
  }

  async resolveReviewTransaction(input: {
    reviewId: number;
    itemSku: string;
    simpanPemetaan: boolean;
    expectedVersi: number;
    pelakuId: number;
    now: Date;
  }): Promise<ResolveReviewOutput> {
    return this.db.transaction(async (tx) => {
      const [review] = await tx
        .select()
        .from(antreanTinjauan)
        .where(eq(antreanTinjauan.id, input.reviewId))
        .limit(1);

      if (!review) {
        throw Errors.notFound("Item antrean tinjauan tidak ditemukan.");
      }
      if (review.status === "selesai") {
        throw Errors.validationFailed("Tinjauan ini sudah diselesaikan sebelumnya.");
      }

      const [order] = await tx
        .select()
        .from(pesanan)
        .where(eq(pesanan.id, review.pesananId))
        .limit(1);

      if (!order) {
        throw Errors.notFound("Pesanan terkait tidak ditemukan.");
      }

      if (order.versi !== input.expectedVersi) {
        throw Errors.versionConflict(input.expectedVersi, order.versi);
      }

      const [foundItem] = await tx
        .select()
        .from(item)
        .where(eq(item.sku, input.itemSku))
        .limit(1);

      if (!foundItem) {
        throw Errors.validationFailed("SKU internal tidak ditemukan.", [
          { field: "item_sku", issue: `SKU '${input.itemSku}' tidak ada.` },
        ]);
      }

      let pemetaanId: number | null = null;
      if (review.barisId !== null) {
        const [line] = await tx
          .select()
          .from(barisPesanan)
          .where(eq(barisPesanan.id, review.barisId))
          .limit(1);

        if (line) {
          await tx
            .update(barisPesanan)
            .set({ itemId: foundItem.id, statusPemetaan: "terpetakan" })
            .where(eq(barisPesanan.id, line.id));

          if (input.simpanPemetaan) {
            const [upserted] = await tx
              .insert(skuMapping)
              .values({
                tokoId: order.tokoId,
                listingIdAsal: line.listingIdAsal,
                itemId: foundItem.id,
                aktif: true,
              })
              .onConflictDoUpdate({
                target: [skuMapping.tokoId, skuMapping.listingIdAsal],
                set: { itemId: foundItem.id, aktif: true },
              })
              .returning({ id: skuMapping.id });
            pemetaanId = upserted?.id ?? null;
          }
        }
      }

      await tx
        .update(antreanTinjauan)
        .set({
          status: "selesai",
          diselesaikanOleh: input.pelakuId,
          diselesaikanAt: input.now,
        })
        .where(eq(antreanTinjauan.id, review.id));

      await tx
        .update(pesanan)
        .set({
          versi: sql`${pesanan.versi} + 1`,
          diubahAt: input.now,
        })
        .where(and(eq(pesanan.id, order.id), eq(pesanan.versi, input.expectedVersi)));

      return {
        reviewId: review.id,
        status: "selesai",
        pemetaanId,
        pesananDiperbarui: [order.id],
        pesananStatus: order.status,
      };
    });
  }

  async writeAudit(entry: {
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void> {
    await this.db.insert(audit).values(entry);
  }
}
