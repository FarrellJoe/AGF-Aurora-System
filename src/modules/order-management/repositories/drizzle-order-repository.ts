import { and, asc, desc, eq, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import type { AppDb } from "@/shared/db/client";
import {
  antreanTinjauan,
  audit,
  barisPesanan,
  catatanPesanan,
  item,
  pengguna,
  pesanan,
  statusLog,
  tiketRetur,
  toko,
} from "@/shared/db/schema";
import { Errors } from "@/shared/errors/app-error";
import type {
  OrderListQueryInput,
  OrderRepository,
  OrderSummaryCounts,
  RawOrderDetailRecord,
  RawOrderRecord,
} from "../domain/ports";

export class DrizzleOrderRepository implements OrderRepository {
  constructor(private readonly db: AppDb) {}

  async listOrders(input: OrderListQueryInput): Promise<{
    rows: RawOrderRecord[];
    hasMore: boolean;
  }> {
    if (input.tokoIds !== null && input.tokoIds.length === 0) {
      return { rows: [], hasMore: false };
    }

    const conditions: SQL[] = [];

    if (input.tokoIds !== null) {
      conditions.push(inArray(pesanan.tokoId, input.tokoIds));
    }
    if (input.onlyModeUji) {
      conditions.push(eq(toko.modeUji, true));
    }
    if (input.status) {
      conditions.push(eq(pesanan.status, input.status));
    }
    if (input.kanal && input.kanal.length > 0) {
      conditions.push(inArray(toko.kanal, input.kanal));
    }
    if (input.tokoKode) {
      conditions.push(eq(toko.kodeToko, input.tokoKode));
    }
    if (input.ekspedisi) {
      if (input.ekspedisi === "INSTANT_SAMEDAY") {
        conditions.push(
          sql`LOWER(COALESCE(${pesanan.ekspedisiDiminta}, '')) ~ '(instant|sameday|same day)'`,
        );
      } else if (input.ekspedisi === "JNT_EXPRESS") {
        conditions.push(
          sql`LOWER(COALESCE(${pesanan.ekspedisiDiminta}, '')) ~ '(j&t express|jnt express|jnt_express)'`,
        );
      } else if (input.ekspedisi === "JNT_CARGO") {
        conditions.push(
          sql`LOWER(COALESCE(${pesanan.ekspedisiDiminta}, '')) ~ '(j&t cargo|jnt cargo|jnt_cargo)'`,
        );
      } else {
        conditions.push(
          sql`LOWER(COALESCE(${pesanan.ekspedisiDiminta}, '')) LIKE ${`%${input.ekspedisi.toLowerCase().replace(/_/g, " ")}%`}`,
        );
      }
    }
    if (input.batas === "sudah_lewat") {
      conditions.push(lt(pesanan.batasKirim, input.now));
    } else if (input.batas === "kurang_24_jam") {
      const in24h = new Date(input.now.getTime() + 24 * 3600_000);
      conditions.push(
        and(
          sql`${pesanan.batasKirim} >= ${input.now}`,
          sql`${pesanan.batasKirim} <= ${in24h}`,
        )!,
      );
    } else if (input.batas === "ada_catatan") {
      conditions.push(
        sql`EXISTS (SELECT 1 FROM ${catatanPesanan} cp WHERE cp.pesanan_id = ${pesanan.id})`,
      );
    }

    if (input.q && input.q.trim().length > 0) {
      const term = `%${input.q.trim()}%`;
      const searchConds: SQL[] = [
        sql`${pesanan.idAsal} ILIKE ${term}`,
        sql`EXISTS (
          SELECT 1 FROM ${barisPesanan} bp
          LEFT JOIN ${item} it ON it.id = bp.item_id
          WHERE bp.pesanan_id = ${pesanan.id}
            AND (bp.listing_id_asal ILIKE ${term} OR it.sku ILIKE ${term})
        )`,
      ];
      if (input.blindIndexTokens && input.blindIndexTokens.length > 0) {
        const bidxArray = sql`ARRAY[${sql.join(
          input.blindIndexTokens.map((t) => sql`${t}`),
          sql`, `,
        )}]::text[]`;
        searchConds.push(sql`${pesanan.namaPenerimaBidx} && ${bidxArray}`);
      }
      conditions.push(or(...searchConds)!);
    }

    // Cursor pagination (PRD Bagian 8.3): (batas_kirim, id) > ($cursorBatas, $cursorId) — TANPA OFFSET
    if (input.cursor) {
      conditions.push(
        sql`(${pesanan.batasKirim}, ${pesanan.id}) > (${input.cursor.batasKirim}, ${input.cursor.id})`,
      );
    }

    const baseRows = await this.db
      .select({
        id: pesanan.id,
        tokoId: pesanan.tokoId,
        tokoKode: toko.kodeToko,
        tokoNama: toko.nama,
        tokoModeUji: toko.modeUji,
        kanal: toko.kanal,
        idAsal: pesanan.idAsal,
        status: pesanan.status,
        namaPenerimaEnc: pesanan.namaPenerimaEnc,
        hpEnc: pesanan.hpEnc,
        alamatEnc: pesanan.alamatEnc,
        kota: pesanan.kota,
        ekspedisiDiminta: pesanan.ekspedisiDiminta,
        total: pesanan.total,
        metodeBayar: pesanan.metodeBayar,
        waktuOrder: pesanan.waktuOrder,
        waktuBayar: pesanan.waktuBayar,
        batasKirim: pesanan.batasKirim,
        versi: pesanan.versi,
      })
      .from(pesanan)
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(pesanan.batasKirim), asc(pesanan.id))
      .limit(input.limit + 1);

    const hasMore = baseRows.length > input.limit;
    const pageRows = hasMore ? baseRows.slice(0, input.limit) : baseRows;
    if (pageRows.length === 0) {
      return { rows: [], hasMore: false };
    }

    const orderIds = pageRows.map((r) => r.id);

    const [lineRows, noteRows, openReviews] = await Promise.all([
      this.db
        .select({
          id: barisPesanan.id,
          pesananId: barisPesanan.pesananId,
          listingIdAsal: barisPesanan.listingIdAsal,
          sku: item.sku,
          nama: item.nama,
          qty: barisPesanan.qty,
          harga: barisPesanan.harga,
          statusPemetaan: barisPesanan.statusPemetaan,
        })
        .from(barisPesanan)
        .leftJoin(item, eq(item.id, barisPesanan.itemId))
        .where(inArray(barisPesanan.pesananId, orderIds)),
      this.db
        .select({
          pesananId: catatanPesanan.pesananId,
          isi: catatanPesanan.isi,
          dibuatAt: catatanPesanan.dibuatAt,
        })
        .from(catatanPesanan)
        .where(inArray(catatanPesanan.pesananId, orderIds))
        .orderBy(desc(catatanPesanan.dibuatAt)),
      this.db
        .select({ pesananId: antreanTinjauan.pesananId })
        .from(antreanTinjauan)
        .where(
          and(
            inArray(antreanTinjauan.pesananId, orderIds),
            eq(antreanTinjauan.status, "terbuka"),
          ),
        ),
    ]);

    const linesByOrder = new Map<number, RawOrderRecord["baris"]>();
    for (const l of lineRows) {
      const list = linesByOrder.get(l.pesananId) ?? [];
      list.push({
        id: l.id,
        listingIdAsal: l.listingIdAsal,
        sku: l.sku,
        nama: l.nama,
        qty: l.qty,
        harga: Number(l.harga),
        statusPemetaan: l.statusPemetaan as "terpetakan" | "tinjauan",
      });
      linesByOrder.set(l.pesananId, list);
    }

    const latestNoteByOrder = new Map<number, string>();
    for (const n of noteRows) {
      if (!latestNoteByOrder.has(n.pesananId)) {
        latestNoteByOrder.set(n.pesananId, n.isi);
      }
    }

    const openReviewSet = new Set(openReviews.map((r) => r.pesananId));

    return {
      hasMore,
      rows: pageRows.map((r) => ({
        id: r.id,
        tokoId: r.tokoId,
        tokoKode: r.tokoKode,
        tokoNama: r.tokoNama,
        tokoModeUji: r.tokoModeUji,
        kanal: r.kanal,
        idAsal: r.idAsal,
        status: r.status as StatusPesanan,
        namaPenerimaEnc: r.namaPenerimaEnc,
        hpEnc: r.hpEnc,
        alamatEnc: r.alamatEnc,
        kota: r.kota,
        ekspedisiDiminta: r.ekspedisiDiminta,
        total: Number(r.total),
        metodeBayar: r.metodeBayar,
        waktuOrder: r.waktuOrder,
        waktuBayar: r.waktuBayar,
        batasKirim: r.batasKirim,
        versi: r.versi,
        latestNote: latestNoteByOrder.get(r.id) ?? null,
        hasOpenReview: openReviewSet.has(r.id),
        baris: linesByOrder.get(r.id) ?? [],
      })),
    };
  }

  async getSummaryCounts(input: {
    tokoIds: number[] | null;
    onlyModeUji: boolean;
    kanal?: string[];
    now: Date;
  }): Promise<OrderSummaryCounts> {
    if (input.tokoIds !== null && input.tokoIds.length === 0) {
      return { byStatus: {}, terlambat: 0 };
    }

    const conditions: SQL[] = [];
    if (input.tokoIds !== null) {
      conditions.push(inArray(pesanan.tokoId, input.tokoIds));
    }
    if (input.onlyModeUji) {
      conditions.push(eq(toko.modeUji, true));
    }
    if (input.kanal && input.kanal.length > 0) {
      conditions.push(inArray(toko.kanal, input.kanal));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const statusRows = await this.db
      .select({
        status: pesanan.status,
        cnt: sql<number>`count(*)::int`,
      })
      .from(pesanan)
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .where(whereClause)
      .groupBy(pesanan.status);

    const byStatus: Record<string, number> = {};
    for (const r of statusRows) {
      byStatus[r.status] = r.cnt;
    }

    const lateConds = [
      ...(conditions.length > 0 ? conditions : []),
      inArray(pesanan.status, [
        "diproses_admin",
        "menunggu_diresi",
        "sudah_diresi",
        "menunggu_pickup",
      ]),
      lt(pesanan.batasKirim, input.now),
    ];

    const [lateRow] = await this.db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(pesanan)
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .where(and(...lateConds));

    return { byStatus, terlambat: lateRow?.cnt ?? 0 };
  }

  async findOrderDetailById(orderId: number): Promise<RawOrderDetailRecord | null> {
    const [row] = await this.db
      .select({
        id: pesanan.id,
        tokoId: pesanan.tokoId,
        tokoKode: toko.kodeToko,
        tokoNama: toko.nama,
        tokoModeUji: toko.modeUji,
        kanal: toko.kanal,
        idAsal: pesanan.idAsal,
        status: pesanan.status,
        namaPenerimaEnc: pesanan.namaPenerimaEnc,
        hpEnc: pesanan.hpEnc,
        alamatEnc: pesanan.alamatEnc,
        kota: pesanan.kota,
        ekspedisiDiminta: pesanan.ekspedisiDiminta,
        total: pesanan.total,
        metodeBayar: pesanan.metodeBayar,
        waktuOrder: pesanan.waktuOrder,
        waktuBayar: pesanan.waktuBayar,
        batasKirim: pesanan.batasKirim,
        versi: pesanan.versi,
      })
      .from(pesanan)
      .innerJoin(toko, eq(toko.id, pesanan.tokoId))
      .where(eq(pesanan.id, orderId))
      .limit(1);

    if (!row) return null;

    const [lines, logs, notes, reviews] = await Promise.all([
      this.db
        .select({
          id: barisPesanan.id,
          listingIdAsal: barisPesanan.listingIdAsal,
          sku: item.sku,
          nama: item.nama,
          qty: barisPesanan.qty,
          harga: barisPesanan.harga,
          statusPemetaan: barisPesanan.statusPemetaan,
        })
        .from(barisPesanan)
        .leftJoin(item, eq(item.id, barisPesanan.itemId))
        .where(eq(barisPesanan.pesananId, orderId)),
      this.db
        .select({
          id: statusLog.id,
          dariStatus: statusLog.dariStatus,
          keStatus: statusLog.keStatus,
          sumber: statusLog.sumber,
          alasan: statusLog.alasan,
          waktu: statusLog.waktu,
        })
        .from(statusLog)
        .where(eq(statusLog.pesananId, orderId))
        .orderBy(asc(statusLog.waktu)),
      this.db
        .select({
          id: catatanPesanan.id,
          penulisNama: pengguna.nama,
          isi: catatanPesanan.isi,
          dibuatAt: catatanPesanan.dibuatAt,
        })
        .from(catatanPesanan)
        .innerJoin(pengguna, eq(pengguna.id, catatanPesanan.penulisId))
        .where(eq(catatanPesanan.pesananId, orderId))
        .orderBy(desc(catatanPesanan.dibuatAt)),
      this.db
        .select({ id: antreanTinjauan.id })
        .from(antreanTinjauan)
        .where(
          and(
            eq(antreanTinjauan.pesananId, orderId),
            eq(antreanTinjauan.status, "terbuka"),
          ),
        )
        .limit(1),
    ]);

    return {
      id: row.id,
      tokoId: row.tokoId,
      tokoKode: row.tokoKode,
      tokoNama: row.tokoNama,
      tokoModeUji: row.tokoModeUji,
      kanal: row.kanal,
      idAsal: row.idAsal,
      status: row.status as StatusPesanan,
      namaPenerimaEnc: row.namaPenerimaEnc,
      hpEnc: row.hpEnc,
      alamatEnc: row.alamatEnc,
      kota: row.kota,
      ekspedisiDiminta: row.ekspedisiDiminta,
      total: Number(row.total),
      metodeBayar: row.metodeBayar,
      waktuOrder: row.waktuOrder,
      waktuBayar: row.waktuBayar,
      batasKirim: row.batasKirim,
      versi: row.versi,
      latestNote: notes[0]?.isi ?? null,
      hasOpenReview: reviews.length > 0,
      baris: lines.map((l) => ({
        id: l.id,
        listingIdAsal: l.listingIdAsal,
        sku: l.sku,
        nama: l.nama,
        qty: l.qty,
        harga: Number(l.harga),
        statusPemetaan: l.statusPemetaan as "terpetakan" | "tinjauan",
      })),
      statusLog: logs,
      catatan: notes,
    };
  }

  async addNote(input: {
    pesananId: number;
    penulisId: number;
    isi: string;
    now: Date;
  }): Promise<{ id: number; dibuatAt: Date }> {
    const [created] = await this.db
      .insert(catatanPesanan)
      .values({
        pesananId: input.pesananId,
        penulisId: input.penulisId,
        isi: input.isi,
        dibuatAt: input.now,
      })
      .returning({ id: catatanPesanan.id, dibuatAt: catatanPesanan.dibuatAt });

    if (!created) throw new Error("Gagal menyimpan catatan pesanan.");
    return created;
  }

  async createReturnTicketTransaction(input: {
    pesananId: number;
    alasan: string;
    pelakuId: number;
    expectedVersi: number;
    now: Date;
  }): Promise<{ ticketId: number; versiBaru: number }> {
    return this.db.transaction(async (tx) => {
      const updated = await tx
        .update(pesanan)
        .set({
          status: "retur",
          versi: sql`${pesanan.versi} + 1`,
          diubahAt: input.now,
        })
        .where(
          and(
            eq(pesanan.id, input.pesananId),
            eq(pesanan.versi, input.expectedVersi),
            eq(pesanan.status, "dikirim"),
          ),
        )
        .returning({ versi: pesanan.versi });

      if (!updated[0]) {
        throw Errors.versionConflict(input.expectedVersi, input.expectedVersi + 1);
      }

      const [ticket] = await tx
        .insert(tiketRetur)
        .values({
          pesananId: input.pesananId,
          alasan: input.alasan,
          status: "terbuka",
          dibuatOleh: input.pelakuId,
          dibuatAt: input.now,
        })
        .returning({ id: tiketRetur.id });

      await tx.insert(statusLog).values({
        pesananId: input.pesananId,
        pelakuId: input.pelakuId,
        dariStatus: "dikirim",
        keStatus: "retur",
        sumber: "staf",
        alasan: input.alasan,
        waktu: input.now,
      });

      return { ticketId: ticket?.id ?? 0, versiBaru: updated[0].versi };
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
