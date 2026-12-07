import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/shared/db/client";
import {
  antreanTinjauan,
  barisPesanan,
  ingestEvent,
  pemetaanStatusKanal,
  pesanan,
  statusLog,
  toko,
} from "@/shared/db/schema";
import type {
  AlasanTinjauan,
  HasilIngest,
  KanalSimulasi,
  Pesanan,
} from "../domain/entities";
import type { StatusPesanan } from "../domain/order-status";
import type {
  CreateOrderTransactionInput,
  IngestEventInsert,
  IngestRepository,
  IngestTransactionContext,
  StatusMappingPort,
} from "../domain/ports";

export class DrizzleIngestRepository implements IngestRepository, StatusMappingPort {
  constructor(private readonly db: AppDb) {}

  async findTokoByKanalAndKode(
    kanal: KanalSimulasi,
    tokoKode: string,
  ): Promise<{ id: number; aktif: boolean; modeUji: boolean } | null> {
    const rows = await this.db
      .select({ id: toko.id, aktif: toko.aktif, modeUji: toko.modeUji })
      .from(toko)
      .where(and(eq(toko.kanal, kanal), eq(toko.kodeToko, tokoKode)))
      .limit(1);
    return rows[0] ?? null;
  }

  async resolveInternalStatus(
    kanal: KanalSimulasi,
    statusKanal: string,
  ): Promise<StatusPesanan | null> {
    const rows = await this.db
      .select({ statusInternal: pemetaanStatusKanal.statusInternal })
      .from(pemetaanStatusKanal)
      .where(
        and(
          eq(pemetaanStatusKanal.kanal, kanal),
          eq(pemetaanStatusKanal.statusKanal, statusKanal.trim().toUpperCase()),
        ),
      )
      .limit(1);
    return (rows[0]?.statusInternal as StatusPesanan | undefined) ?? null;
  }

  async recordFailedIngestEvent(input: IngestEventInsert): Promise<void> {
    await this.db
      .insert(ingestEvent)
      .values({
        runId: input.runId,
        tokoId: input.tokoId,
        idAsal: input.idAsal,
        payloadHash: input.payloadHash,
        payload: input.payload,
        hasil: "gagal",
        diterimaAt: input.diterimaAt,
      })
      .onConflictDoNothing({
        target: [ingestEvent.tokoId, ingestEvent.idAsal, ingestEvent.payloadHash],
      });
  }

  async withTransaction<T>(fn: (tx: IngestTransactionContext) => Promise<T>): Promise<T> {
    return this.db.transaction(async (dbTx) => {
      const ctx: IngestTransactionContext = {
        async insertIngestEventIfAbsent(input: IngestEventInsert) {
          const rows = await dbTx
            .insert(ingestEvent)
            .values({
              runId: input.runId,
              tokoId: input.tokoId,
              idAsal: input.idAsal,
              payloadHash: input.payloadHash,
              payload: input.payload,
              hasil: input.hasil,
              diterimaAt: input.diterimaAt,
            })
            .onConflictDoNothing({
              target: [ingestEvent.tokoId, ingestEvent.idAsal, ingestEvent.payloadHash],
            })
            .returning({ id: ingestEvent.id });
          const insertedRow = rows[0];
          return insertedRow ? { inserted: true, id: insertedRow.id } : { inserted: false };
        },

        async updateIngestEventHasil(id: number, hasil: HasilIngest) {
          await dbTx
            .update(ingestEvent)
            .set({ hasil })
            .where(eq(ingestEvent.id, id));
        },

        async findPesananByTokoAndIdAsal(tokoId: number, idAsal: string): Promise<Pesanan | null> {
          const rows = await dbTx
            .select()
            .from(pesanan)
            .where(and(eq(pesanan.tokoId, tokoId), eq(pesanan.idAsal, idAsal)))
            .limit(1);
          const row = rows[0];
          if (!row) return null;
          return {
            id: row.id,
            tokoId: row.tokoId,
            simRunId: row.simRunId,
            idAsal: row.idAsal,
            status: row.status as StatusPesanan,
            kota: row.kota,
            ekspedisiDiminta: row.ekspedisiDiminta,
            total: Number(row.total),
            metodeBayar: row.metodeBayar,
            waktuOrder: row.waktuOrder,
            waktuBayar: row.waktuBayar,
            batasKirim: row.batasKirim,
            versi: row.versi,
          };
        },

        async createPesananWithLinesAndLog(input: CreateOrderTransactionInput) {
          const [created] = await dbTx
            .insert(pesanan)
            .values({
              tokoId: input.tokoId,
              simRunId: input.simRunId,
              idAsal: input.idAsal,
              status: input.status,
              namaPenerimaEnc: input.namaPenerimaEnc,
              hpEnc: input.hpEnc,
              alamatEnc: input.alamatEnc,
              namaPenerimaBidx: input.namaPenerimaBidx,
              kota: input.kota,
              ekspedisiDiminta: input.ekspedisiDiminta,
              total: input.total.toFixed(2),
              metodeBayar: input.metodeBayar,
              waktuOrder: input.waktuOrder,
              waktuBayar: input.waktuBayar,
              batasKirim: input.batasKirim,
              versi: 1,
              dibuatAt: input.now,
              diubahAt: input.now,
            })
            .returning({ id: pesanan.id, status: pesanan.status });

          if (!created) {
            throw new Error("Gagal menyimpan pesanan baru.");
          }

          let barisTinjauan = 0;
          for (const line of input.baris) {
            const [createdLine] = await dbTx
              .insert(barisPesanan)
              .values({
                pesananId: created.id,
                itemId: line.itemId,
                listingIdAsal: line.listingIdAsal,
                qty: line.qty,
                harga: line.harga.toFixed(2),
                statusPemetaan: line.statusPemetaan,
              })
              .returning({ id: barisPesanan.id });

            if (createdLine && line.statusPemetaan === "tinjauan" && line.alasanTinjauan) {
              barisTinjauan += 1;
              await dbTx
                .insert(antreanTinjauan)
                .values({
                  barisId: createdLine.id,
                  pesananId: created.id,
                  alasan: line.alasanTinjauan,
                  status: "terbuka",
                })
                .onConflictDoNothing();
            }
          }

          if (input.pesananAlasanTinjauan) {
            barisTinjauan += 1;
            await dbTx
              .insert(antreanTinjauan)
              .values({
                barisId: null,
                pesananId: created.id,
                alasan: input.pesananAlasanTinjauan,
                status: "terbuka",
              })
              .onConflictDoNothing();
          }

          await dbTx.insert(statusLog).values({
            pesananId: created.id,
            pelakuId: null,
            dariStatus: null,
            keStatus: input.status,
            sumber: "simulator",
            alasan: "Pesanan masuk dari kanal simulasi",
            waktu: input.now,
          });

          return {
            pesananId: created.id,
            status: created.status as StatusPesanan,
            barisTinjauan,
          };
        },

        async createOrderLevelReview(input: { pesananId: number; alasan: AlasanTinjauan }) {
          await dbTx
            .insert(antreanTinjauan)
            .values({
              barisId: null,
              pesananId: input.pesananId,
              alasan: input.alasan,
              status: "terbuka",
            })
            .onConflictDoNothing();
        },
      };

      return fn(ctx);
    });
  }
}
