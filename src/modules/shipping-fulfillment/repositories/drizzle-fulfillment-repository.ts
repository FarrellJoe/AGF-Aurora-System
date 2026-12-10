import { and, asc, eq, sql } from "drizzle-orm";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import type { AppDb } from "@/shared/db/client";
import {
  antreanTinjauan,
  audit,
  barisPesanan,
  ekspedisi,
  pengiriman,
  pesanan,
  statusLog,
  toko,
} from "@/shared/db/schema";
import type { KanalSimulasi } from "@/modules/channel-ingest/domain/entities";
import { Errors } from "@/shared/errors/app-error";
import type { FulfillmentRepository } from "../domain/ports";
import type {
  EkspedisiRecord,
  OrderForFulfillment,
  ShipmentRecord,
} from "../domain/types";

export class DrizzleFulfillmentRepository implements FulfillmentRepository {
  constructor(private readonly db: AppDb) {}

  async findActiveEkspedisiByKode(kode: string): Promise<EkspedisiRecord | null> {
    const [row] = await this.db
      .select()
      .from(ekspedisi)
      .where(and(eq(ekspedisi.kode, kode.trim().toUpperCase()), eq(ekspedisi.aktif, true)))
      .limit(1);
    if (!row) return null;
    return {
      id: row.id,
      kode: row.kode,
      nama: row.nama,
      jenis: row.jenis as EkspedisiRecord["jenis"],
      aktif: row.aktif,
    };
  }

  async findOrderForFulfillment(pesananId: number): Promise<OrderForFulfillment | null> {
    const [row] = await this.db
      .select({
        id: pesanan.id,
        tokoId: pesanan.tokoId,
        kanal: toko.kanal,
        ekspedisiDiminta: pesanan.ekspedisiDiminta,
        status: pesanan.status,
        batasKirim: pesanan.batasKirim,
        versi: pesanan.versi,
      })
      .from(pesanan)
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .where(eq(pesanan.id, pesananId))
      .limit(1);
    if (!row) return null;

    const [reviews, lines] = await Promise.all([
      this.db
        .select({ id: antreanTinjauan.id })
        .from(antreanTinjauan)
        .where(
          and(
            eq(antreanTinjauan.pesananId, pesananId),
            eq(antreanTinjauan.status, "terbuka"),
          ),
        )
        .limit(1),
      this.db
        .select({ itemId: barisPesanan.itemId, qty: barisPesanan.qty })
        .from(barisPesanan)
        .where(eq(barisPesanan.pesananId, pesananId)),
    ]);

    return {
      id: row.id,
      tokoId: row.tokoId,
      kanal: row.kanal as KanalSimulasi,
      ekspedisiDiminta: row.ekspedisiDiminta,
      status: row.status as StatusPesanan,
      batasKirim: row.batasKirim,
      versi: row.versi,
      hasOpenReview: reviews.length > 0,
      items: lines,
    };
  }

  async assignSingleOrderTransaction(input: {
    pesananId: number;
    ekspedisiId: number;
    resi: string;
    expectedVersi: number;
    pelakuId: number;
    alasan: string | null;
    now: Date;
  }): Promise<{ shipmentId: number; versiBaru: number }> {
    return this.db.transaction(async (tx) => {
      const updated = await tx
        .update(pesanan)
        .set({
          status: "menunggu_diresi",
          versi: sql`${pesanan.versi} + 1`,
          diubahAt: input.now,
        })
        .where(
          and(
            eq(pesanan.id, input.pesananId),
            eq(pesanan.versi, input.expectedVersi),
            eq(pesanan.status, "diproses_admin"),
          ),
        )
        .returning({ versi: pesanan.versi });

      if (!updated[0]) {
        throw Errors.versionConflict(input.expectedVersi, input.expectedVersi + 1);
      }

      const [ship] = await tx
        .insert(pengiriman)
        .values({
          pesananId: input.pesananId,
          ekspedisiId: input.ekspedisiId,
          resi: input.resi,
          status: "menunggu_diresi",
          resiTerbitAt: input.now,
        })
        .returning({ id: pengiriman.id });

      if (!ship) throw new Error("Gagal membuat record pengiriman.");

      await tx.insert(statusLog).values({
        pesananId: input.pesananId,
        pelakuId: input.pelakuId,
        dariStatus: "diproses_admin",
        keStatus: "menunggu_diresi",
        sumber: "staf",
        alasan: input.alasan,
        waktu: input.now,
      });

      return { shipmentId: ship.id, versiBaru: updated[0].versi };
    });
  }

  private async loadShipmentByWhere(
    whereClause: ReturnType<typeof eq>,
  ): Promise<ShipmentRecord | null> {
    const [row] = await this.db
      .select({
        id: pengiriman.id,
        pesananId: pengiriman.pesananId,
        tokoId: pesanan.tokoId,
        ekspedisiId: pengiriman.ekspedisiId,
        ekspedisiNama: ekspedisi.nama,
        resi: pengiriman.resi,
        status: pengiriman.status,
        pesananStatus: pesanan.status,
        pesananVersi: pesanan.versi,
        resiTerbitAt: pengiriman.resiTerbitAt,
        pickupAt: pengiriman.pickupAt,
        selesaiAt: pengiriman.selesaiAt,
      })
      .from(pengiriman)
      .innerJoin(pesanan, eq(pesanan.id, pengiriman.pesananId))
      .innerJoin(ekspedisi, eq(ekspedisi.id, pengiriman.ekspedisiId))
      .where(whereClause)
      .limit(1);

    if (!row) return null;

    const lines = await this.db
      .select({ itemId: barisPesanan.itemId, qty: barisPesanan.qty })
      .from(barisPesanan)
      .where(eq(barisPesanan.pesananId, row.pesananId));

    return {
      ...row,
      status: row.status as StatusPesanan,
      pesananStatus: row.pesananStatus as StatusPesanan,
      items: lines,
    };
  }

  async findShipmentByResi(resi: string): Promise<ShipmentRecord | null> {
    return this.loadShipmentByWhere(eq(pengiriman.resi, resi));
  }

  async findShipmentById(shipmentId: number): Promise<ShipmentRecord | null> {
    return this.loadShipmentByWhere(eq(pengiriman.id, shipmentId));
  }

  async findShipmentByPesananId(pesananId: number): Promise<ShipmentRecord | null> {
    return this.loadShipmentByWhere(eq(pengiriman.pesananId, pesananId));
  }

  async transitionOrderAndShipmentTransaction(input: {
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
  }): Promise<{ versiBaru: number; statusLogId: number }> {
    return this.db.transaction(async (tx) => {
      const updated = await tx
        .update(pesanan)
        .set({
          status: input.keStatus,
          versi: sql`${pesanan.versi} + 1`,
          diubahAt: input.now,
        })
        .where(
          and(
            eq(pesanan.id, input.pesananId),
            eq(pesanan.versi, input.expectedVersi),
          ),
        )
        .returning({ versi: pesanan.versi });

      if (!updated[0]) {
        const [current] = await tx
          .select({ versi: pesanan.versi })
          .from(pesanan)
          .where(eq(pesanan.id, input.pesananId))
          .limit(1);
        throw Errors.versionConflict(
          input.expectedVersi,
          current?.versi ?? input.expectedVersi + 1,
        );
      }

      if (input.shipmentId !== undefined) {
        await tx
          .update(pengiriman)
          .set({
            status: input.keStatus,
            ...(input.setPickupAt ? { pickupAt: input.setPickupAt } : {}),
            ...(input.setSelesaiAt ? { selesaiAt: input.setSelesaiAt } : {}),
          })
          .where(eq(pengiriman.id, input.shipmentId));
      }

      const [log] = await tx
        .insert(statusLog)
        .values({
          pesananId: input.pesananId,
          pelakuId: input.pelakuId,
          dariStatus: input.dariStatus,
          keStatus: input.keStatus,
          sumber: input.sumber,
          alasan: input.alasan,
          waktu: input.now,
        })
        .returning({ id: statusLog.id });

      return { versiBaru: updated[0].versi, statusLogId: log?.id ?? 0 };
    });
  }

  async getTrackingHistoryByResi(resi: string) {
    const ship = await this.findShipmentByResi(resi);
    if (!ship) return null;

    const logs = await this.db
      .select({
        status: statusLog.keStatus,
        waktu: statusLog.waktu,
        sumber: statusLog.sumber,
      })
      .from(statusLog)
      .where(eq(statusLog.pesananId, ship.pesananId))
      .orderBy(asc(statusLog.waktu));

    return {
      resi: ship.resi,
      ekspedisiNama: ship.ekspedisiNama,
      statusSaatIni: ship.pesananStatus,
      riwayat: logs,
    };
  }

  async writeAudit(entry: {
    pelakuId: number | null;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void> {
    await this.db.insert(audit).values(entry);
  }
}
