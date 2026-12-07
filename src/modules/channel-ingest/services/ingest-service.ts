import { Errors } from "@/shared/errors/app-error";
import {
  computeDefaultBatasKirim,
  computePayloadHash,
  type AlasanTinjauan,
  type HasilIngest,
  type KanalSimulasi,
  type NormalizedChannelOrder,
  type SimSkenario,
} from "../domain/entities";
import {
  normalizeChannelStatusDefault,
  type StatusPesanan,
} from "../domain/order-status";
import type {
  ChannelOrderSource,
  Clock,
  IngestRepository,
  PiiEncryptorPort,
  SkuLookupPort,
  StatusMappingPort,
} from "../domain/ports";

export interface IngestPayloadOutput {
  hasil: HasilIngest;
  pesananId: number;
  status: StatusPesanan;
  barisTinjauan: number;
  alasan?: AlasanTinjauan;
  payloadHash: string;
}

export interface TarikPesananSummary {
  kanal: KanalSimulasi;
  tokoKode: string;
  runId: number | null;
  baru: number;
  duplikat: number;
  tinjauan: number;
  konflik: number;
  gagal: number;
  items: IngestPayloadOutput[];
}

export interface IngestServiceDeps {
  repo: IngestRepository;
  skuLookup: SkuLookupPort;
  statusMapping?: StatusMappingPort;
  encryptor: PiiEncryptorPort;
  adapters: Readonly<Record<KanalSimulasi, ChannelOrderSource>>;
  clock: Clock;
  maxRetries?: number;
  retryBaseDelayMs?: number;
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class IngestService {
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;

  constructor(private readonly deps: IngestServiceDeps) {
    this.maxRetries = deps.maxRetries ?? 3;
    this.retryBaseDelayMs = deps.retryBaseDelayMs ?? 1000;
  }

  async resolveActiveTokoId(
    kanal: KanalSimulasi,
    tokoKode: string,
  ): Promise<number> {
    const toko = await this.deps.repo.findTokoByKanalAndKode(kanal, tokoKode);
    if (!toko || !toko.aktif) {
      throw Errors.validationFailed("Toko tidak ditemukan atau tidak aktif.", [
        { field: "toko_kode", issue: "Toko tidak aktif." },
      ]);
    }
    return toko.id;
  }

  /**
   * Mengikuti Sequence Diagram 5.2 PRD:
   * Tarik payload dari adapter (dengan exponential backoff retry), lalu ingest tiap payload secara transaksional.
   */
  async tarikPesanan(params: {
    kanal: KanalSimulasi;
    tokoKode: string;
    runId: number | null;
    skenario: SimSkenario;
    jumlah: number;
    seed: number;
  }): Promise<TarikPesananSummary> {
    const tokoId = await this.resolveActiveTokoId(params.kanal, params.tokoKode);

    const adapter = this.deps.adapters[params.kanal];
    const payloads = await this.fetchWithBackoff(adapter, {
      tokoKode: params.tokoKode,
      skenario: params.skenario,
      jumlah: params.jumlah,
      seed: params.seed,
      referenceTime: this.deps.clock.now(),
    });

    const summary: TarikPesananSummary = {
      kanal: params.kanal,
      tokoKode: params.tokoKode,
      runId: params.runId,
      baru: 0,
      duplikat: 0,
      tinjauan: 0,
      konflik: 0,
      gagal: 0,
      items: [],
    };

    for (const order of payloads) {
      try {
        const res = await this.ingestPayload({
          kanal: params.kanal,
          tokoId,
          runId: params.runId,
          order,
        });
        summary.items.push(res);
        if (res.hasil === "baru") summary.baru += 1;
        else if (res.hasil === "duplikat") summary.duplikat += 1;
        else if (res.hasil === "tinjauan") summary.tinjauan += 1;
        else if (res.hasil === "konflik") summary.konflik += 1;
        else summary.gagal += 1;
      } catch {
        summary.gagal += 1;
        await this.deps.repo.recordFailedIngestEvent({
          runId: params.runId,
          tokoId,
          idAsal: order.idAsal,
          payloadHash: computePayloadHash(order.rawPayload),
          payload: this.redactRawPayloadPii(order.rawPayload),
          hasil: "gagal",
          diterimaAt: this.deps.clock.now(),
        });
      }
    }

    return summary;
  }

  /**
   * Menerima 1 payload ternormalisasi dan menyimpannya secara idempoten + deduplikasi.
   */
  async ingestPayload(params: {
    kanal: KanalSimulasi;
    tokoId: number;
    runId: number | null;
    order: NormalizedChannelOrder;
  }): Promise<IngestPayloadOutput> {
    const { kanal, tokoId, runId, order } = params;
    const now = this.deps.clock.now();
    const payloadHash = computePayloadHash(order.rawPayload);
    const sanitizedPayload = this.redactRawPayloadPii(order.rawPayload);

    return this.deps.repo.withTransaction(async (tx) => {
      // 1. Catat ingest_event dengan UNIQUE(toko_id, id_asal, payload_hash) ON CONFLICT DO NOTHING
      const eventInsert = await tx.insertIngestEventIfAbsent({
        runId,
        tokoId,
        idAsal: order.idAsal,
        payloadHash,
        payload: sanitizedPayload,
        hasil: "baru",
        diterimaAt: now,
      });

      // Jika sudah ada dengan hash yang sama → DUPLIKAT (idempoten, termasuk saat konkurensi)
      if (!eventInsert.inserted) {
        const existing = await tx.findPesananByTokoAndIdAsal(tokoId, order.idAsal);
        return {
          hasil: "duplikat",
          pesananId: existing?.id ?? 0,
          status: existing?.status ?? "diproses_admin",
          barisTinjauan: 0,
          payloadHash,
        };
      }

      // 2. Cek apakah id_asal sudah ada dengan payload berbeda → KONFLIK (FR-2.3 & UAT-04)
      const existingOrder = await tx.findPesananByTokoAndIdAsal(tokoId, order.idAsal);
      if (existingOrder) {
        if (eventInsert.id !== undefined) {
          await tx.updateIngestEventHasil(eventInsert.id, "konflik");
        }
        await tx.createOrderLevelReview({
          pesananId: existingOrder.id,
          alasan: "konflik_payload",
        });
        return {
          hasil: "konflik",
          pesananId: existingOrder.id,
          status: existingOrder.status,
          barisTinjauan: 1,
          alasan: "konflik_payload",
          payloadHash,
        };
      }

      // 3. Normalisasi status kanal (FR-2.4)
      const mappedStatus =
        (this.deps.statusMapping
          ? await this.deps.statusMapping.resolveInternalStatus(kanal, order.statusKanal)
          : null) ?? normalizeChannelStatusDefault(order.statusKanal);

      const finalStatus: StatusPesanan = mappedStatus ?? "diproses_admin";
      const pesananAlasanTinjauan: AlasanTinjauan | undefined =
        mappedStatus === null ? "status_tak_dikenal" : undefined;

      // 4. Resolusi SKU tiap baris & cek validitas harga (FR-2.6)
      const preparedBaris: Array<{
        itemId: number | null;
        listingIdAsal: string;
        qty: number;
        harga: number;
        statusPemetaan: "terpetakan" | "tinjauan";
        alasanTinjauan?: AlasanTinjauan;
      }> = [];

      let firstAlasan: AlasanTinjauan | undefined = pesananAlasanTinjauan;

      for (const line of order.baris) {
        const itemId = await this.deps.skuLookup.findActiveItemId(
          tokoId,
          line.listingIdAsal,
        );
        if (line.harga <= 0) {
          preparedBaris.push({
            itemId,
            listingIdAsal: line.listingIdAsal,
            qty: line.qty,
            harga: line.harga,
            statusPemetaan: "tinjauan",
            alasanTinjauan: "harga_tidak_valid",
          });
          firstAlasan ??= "harga_tidak_valid";
        } else if (itemId === null) {
          preparedBaris.push({
            itemId: null,
            listingIdAsal: line.listingIdAsal,
            qty: line.qty,
            harga: line.harga,
            statusPemetaan: "tinjauan",
            alasanTinjauan: "sku_tak_dikenal",
          });
          firstAlasan ??= "sku_tak_dikenal";
        } else {
          preparedBaris.push({
            itemId,
            listingIdAsal: line.listingIdAsal,
            qty: line.qty,
            harga: line.harga,
            statusPemetaan: "terpetakan",
          });
        }
      }

      // 5. Enkripsi data penerima (FR-2.5, NFR-04) + blind index untuk pencarian cepat
      const namaPenerimaEnc = this.deps.encryptor.encrypt(order.penerima.nama);
      const hpEnc = this.deps.encryptor.encrypt(order.penerima.hp);
      const alamatEnc = this.deps.encryptor.encrypt(order.penerima.alamat);
      const namaPenerimaBidx = this.deps.encryptor.computeBlindIndexTokens(
        order.penerima.nama,
      );

      // 6. Hitung batas kirim (FR-6.2)
      const batasKirim =
        order.batasKirim ??
        computeDefaultBatasKirim(
          order.waktuBayar ?? order.waktuOrder,
          order.ekspedisiKanal,
        );

      // 7. Simpan pesanan + baris + tinjauan + status_log dalam 1 transaksi
      const created = await tx.createPesananWithLinesAndLog({
        tokoId,
        simRunId: runId,
        idAsal: order.idAsal,
        status: finalStatus,
        namaPenerimaEnc,
        hpEnc,
        alamatEnc,
        namaPenerimaBidx,
        kota: order.penerima.kota,
        ekspedisiDiminta: order.ekspedisiKanal,
        total: order.total,
        metodeBayar: order.metodeBayar,
        waktuOrder: order.waktuOrder,
        waktuBayar: order.waktuBayar,
        batasKirim,
        baris: preparedBaris,
        pesananAlasanTinjauan,
        now,
      });

      const hasil: HasilIngest = created.barisTinjauan > 0 ? "tinjauan" : "baru";
      if (hasil !== "baru" && eventInsert.id !== undefined) {
        await tx.updateIngestEventHasil(eventInsert.id, hasil);
      }

      return {
        hasil,
        pesananId: created.pesananId,
        status: created.status,
        barisTinjauan: created.barisTinjauan,
        ...(firstAlasan ? { alasan: firstAlasan } : {}),
        payloadHash,
      };
    });
  }

  private async fetchWithBackoff(
    adapter: ChannelOrderSource,
    request: Parameters<ChannelOrderSource["ambilPayload"]>[0],
  ): Promise<NormalizedChannelOrder[]> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await adapter.ambilPayload(request);
      } catch (err) {
        lastError = err;
        if (attempt < this.maxRetries) {
          const delayMs = this.retryBaseDelayMs * Math.pow(2, attempt);
          await sleep(delayMs);
        }
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("Gagal mengambil payload dari adapter kanal.");
  }

  /**
   * Pastikan field penerima plaintext tidak tersimpan telanjang di kolom JSONB ingest_event.payload (PRD 11.3).
   */
  private redactRawPayloadPii(raw: Record<string, unknown>): Record<string, unknown> {
    const clone: Record<string, unknown> = { ...raw };
    for (const key of ["penerima", "recipient", "recipient_address", "recipient_info"]) {
      if (key in clone) {
        const encrypted = this.deps.encryptor
          .encrypt(JSON.stringify(clone[key]))
          .toString("base64");
        clone[key] = { _enc: encrypted };
      }
    }
    return clone;
  }
}
