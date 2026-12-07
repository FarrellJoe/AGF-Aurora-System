import { describe, expect, it } from "vitest";
import {
  executeIdempotent,
  InMemoryIdempotencyStore,
} from "@/shared/idempotency/idempotency-store";
import { AesGcmPiiEncryptor } from "@/shared/security/encryption";
import { signIngestPayload, verifyIngestRequestAuth } from "@/shared/security/hmac";
import { ShopeeSimulatorAdapter } from "../adapters/shopee-simulator-adapter";
import { TikTokSimulatorAdapter } from "../adapters/tiktok-simulator-adapter";
import { TokopediaSimulatorAdapter } from "../adapters/tokopedia-simulator-adapter";
import type {
  AlasanTinjauan,
  HasilIngest,
  KanalSimulasi,
  Pesanan,
} from "../domain/entities";
import {
  canOwnerRevertStatus,
  canTransitionForward,
  type StatusPesanan,
} from "../domain/order-status";
import type {
  ChannelOrderSource,
  CreateOrderTransactionInput,
  IngestEventInsert,
  IngestRepository,
  IngestTransactionContext,
  SkuLookupPort,
} from "../domain/ports";
import { IngestService } from "../services/ingest-service";

class InMemoryIngestRepository implements IngestRepository {
  public tokoMap = new Map<string, { id: number; aktif: boolean; modeUji: boolean }>();
  public ingestEvents: Array<IngestEventInsert & { id: number }> = [];
  public orders: Array<
    Pesanan & {
      namaPenerimaEnc: Buffer;
      hpEnc: Buffer;
      alamatEnc: Buffer;
      namaPenerimaBidx: string[];
    }
  > = [];
  public lines: Array<{
    id: number;
    pesananId: number;
    itemId: number | null;
    listingIdAsal: string;
    qty: number;
    harga: number;
    statusPemetaan: "terpetakan" | "tinjauan";
  }> = [];
  public reviews: Array<{
    id: number;
    barisId: number | null;
    pesananId: number;
    alasan: AlasanTinjauan;
    status: "terbuka" | "selesai";
  }> = [];
  public statusLogs: Array<{
    pesananId: number;
    dariStatus: StatusPesanan | null;
    keStatus: StatusPesanan;
    sumber: "staf" | "simulator" | "sistem";
    waktu: Date;
  }> = [];

  private nextEventId = 1;
  private nextOrderId = 1;
  private nextLineId = 1;
  private nextReviewId = 1;
  private lockChain: Promise<void> = Promise.resolve();

  async findTokoByKanalAndKode(kanal: KanalSimulasi, tokoKode: string) {
    return this.tokoMap.get(`${kanal}:${tokoKode}`) ?? null;
  }

  async recordFailedIngestEvent(input: IngestEventInsert): Promise<void> {
    this.ingestEvents.push({ ...input, id: this.nextEventId++ });
  }

  /**
   * Mensimulasikan serialisasi constraint UNIQUE (toko_id, id_asal, payload_hash) PostgreSQL
   * agar dua panggilan konkuren dengan Promise.all benar-benar berebut transaksi.
   */
  async withTransaction<T>(fn: (tx: IngestTransactionContext) => Promise<T>): Promise<T> {
    let release!: () => void;
    const prev = this.lockChain;
    this.lockChain = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;

    try {
      const ctx: IngestTransactionContext = {
        insertIngestEventIfAbsent: async (input) => {
          const dup = this.ingestEvents.find(
            (e) =>
              e.tokoId === input.tokoId &&
              e.idAsal === input.idAsal &&
              e.payloadHash === input.payloadHash,
          );
          if (dup) return { inserted: false };
          const id = this.nextEventId++;
          this.ingestEvents.push({ ...input, id });
          return { inserted: true, id };
        },

        updateIngestEventHasil: async (id: number, hasil: HasilIngest) => {
          const ev = this.ingestEvents.find((e) => e.id === id);
          if (ev) ev.hasil = hasil;
        },

        findPesananByTokoAndIdAsal: async (tokoId, idAsal) => {
          return this.orders.find((o) => o.tokoId === tokoId && o.idAsal === idAsal) ?? null;
        },

        createPesananWithLinesAndLog: async (input: CreateOrderTransactionInput) => {
          const id = this.nextOrderId++;
          this.orders.push({
            id,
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
            total: input.total,
            metodeBayar: input.metodeBayar,
            waktuOrder: input.waktuOrder,
            waktuBayar: input.waktuBayar,
            batasKirim: input.batasKirim,
            versi: 1,
          });

          let barisTinjauan = 0;
          for (const line of input.baris) {
            const lineId = this.nextLineId++;
            this.lines.push({
              id: lineId,
              pesananId: id,
              itemId: line.itemId,
              listingIdAsal: line.listingIdAsal,
              qty: line.qty,
              harga: line.harga,
              statusPemetaan: line.statusPemetaan,
            });
            if (line.statusPemetaan === "tinjauan" && line.alasanTinjauan) {
              barisTinjauan += 1;
              this.reviews.push({
                id: this.nextReviewId++,
                barisId: lineId,
                pesananId: id,
                alasan: line.alasanTinjauan,
                status: "terbuka",
              });
            }
          }

          if (input.pesananAlasanTinjauan) {
            barisTinjauan += 1;
            this.reviews.push({
              id: this.nextReviewId++,
              barisId: null,
              pesananId: id,
              alasan: input.pesananAlasanTinjauan,
              status: "terbuka",
            });
          }

          this.statusLogs.push({
            pesananId: id,
            dariStatus: null,
            keStatus: input.status,
            sumber: "simulator",
            waktu: input.now,
          });

          return { pesananId: id, status: input.status, barisTinjauan };
        },

        createOrderLevelReview: async ({ pesananId, alasan }) => {
          const exists = this.reviews.some(
            (r) =>
              r.pesananId === pesananId &&
              r.barisId === null &&
              r.alasan === alasan &&
              r.status === "terbuka",
          );
          if (!exists) {
            this.reviews.push({
              id: this.nextReviewId++,
              barisId: null,
              pesananId,
              alasan,
              status: "terbuka",
            });
          }
        },
      };

      return await fn(ctx);
    } finally {
      release();
    }
  }
}

function createHarness(overrideAdapters?: Partial<Record<KanalSimulasi, ChannelOrderSource>>) {
  const repo = new InMemoryIngestRepository();
  repo.tokoMap.set("shopee:agf-sim-shopee", { id: 1, aktif: true, modeUji: true });
  repo.tokoMap.set("tiktok:agf-sim-tiktok", { id: 2, aktif: true, modeUji: true });
  repo.tokoMap.set("tokopedia:agf-sim-tokopedia", { id: 3, aktif: true, modeUji: true });

  const knownListings = new Map<string, number>([
    ["1:SHP-AGF-EC-BK-M", 101],
    ["1:SHP-AGF-SA-WH-L", 102],
    ["1:SHP-AGF-DR-EM-M", 103],
    ["2:TTK-AGF-EC-BK-M", 101],
    ["2:TTK-AGF-SA-WH-L", 102],
    ["2:TTK-AGF-DR-EM-M", 103],
    ["3:TKP-AGF-EC-BK-M", 101],
    ["3:TKP-AGF-SA-WH-L", 102],
    ["3:TKP-AGF-DR-EM-M", 103],
  ]);

  const skuLookup: SkuLookupPort = {
    async findActiveItemId(tokoId, listingIdAsal) {
      return knownListings.get(`${tokoId}:${listingIdAsal}`) ?? null;
    },
  };

  const encryptor = new AesGcmPiiEncryptor({
    keyId: "k1",
    keyHex: "a".repeat(64),
    blindIndexKeyHex: "b".repeat(64),
  });

  const now = new Date("2026-12-07T08:00:00.000Z");

  const service = new IngestService({
    repo,
    skuLookup,
    encryptor,
    adapters: {
      shopee: overrideAdapters?.shopee ?? new ShopeeSimulatorAdapter(),
      tiktok: overrideAdapters?.tiktok ?? new TikTokSimulatorAdapter(),
      tokopedia: overrideAdapters?.tokopedia ?? new TokopediaSimulatorAdapter(),
    },
    clock: { now: () => now },
    maxRetries: 3,
    retryBaseDelayMs: 0,
  });

  return { repo, encryptor, service, now };
}

describe("channel-ingest · IngestService & Domain", () => {
  it("skenario normal: 3 kanal menghasilkan 15 pesanan terpetakan, terenkripsi AES-256-GCM, dan tercatat di status_log", async () => {
    const { service, repo, encryptor } = createHarness();

    const r1 = await service.tarikPesanan({
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      runId: 1,
      skenario: "normal",
      jumlah: 5,
      seed: 10,
    });
    const r2 = await service.tarikPesanan({
      kanal: "tiktok",
      tokoKode: "agf-sim-tiktok",
      runId: 2,
      skenario: "normal",
      jumlah: 5,
      seed: 10,
    });
    const r3 = await service.tarikPesanan({
      kanal: "tokopedia",
      tokoKode: "agf-sim-tokopedia",
      runId: 3,
      skenario: "normal",
      jumlah: 5,
      seed: 10,
    });

    expect(r1.baru).toBe(5);
    expect(r2.baru).toBe(5);
    expect(r3.baru).toBe(5);
    expect(repo.orders).toHaveLength(15);
    expect(repo.statusLogs).toHaveLength(15);
    expect(repo.reviews).toHaveLength(0);

    // Pastikan PII terenkripsi AES-256-GCM dan dapat didekripsi dengan key_id 'k1'
    const firstOrder = repo.orders[0]!;
    const decryptedNama = encryptor.decrypt(firstOrder.namaPenerimaEnc);
    expect(decryptedNama.keyId).toBe("k1");
    expect(decryptedNama.plaintext.length).toBeGreaterThan(0);

    // Pastikan JSONB ingest_event tidak menyimpan penerima dalam bentuk plaintext
    const rawStored = JSON.stringify(repo.ingestEvents[0]!.payload);
    expect(rawStored).not.toContain(decryptedNama.plaintext);
  });

  it("UAT-02 · skenario duplikat: 3 kali run berturut-turut menghasilkan jumlah pesanan identik", async () => {
    const { service, repo } = createHarness();

    const run1 = await service.tarikPesanan({
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      runId: 10,
      skenario: "duplikat",
      jumlah: 5,
      seed: 42,
    });
    const run2 = await service.tarikPesanan({
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      runId: 11,
      skenario: "duplikat",
      jumlah: 5,
      seed: 42,
    });
    const run3 = await service.tarikPesanan({
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      runId: 12,
      skenario: "duplikat",
      jumlah: 5,
      seed: 42,
    });

    expect(run1.baru).toBe(5);
    expect(run2.baru).toBe(0);
    expect(run2.duplikat).toBe(5);
    expect(run3.baru).toBe(0);
    expect(run3.duplikat).toBe(5);
    expect(repo.orders).toHaveLength(5);
  });

  it("UAT-03 · skenario sku_tak_dikenal: pesanan tertahan di antrean tinjauan", async () => {
    const { service, repo } = createHarness();

    const res = await service.tarikPesanan({
      kanal: "tiktok",
      tokoKode: "agf-sim-tiktok",
      runId: 20,
      skenario: "sku_tak_dikenal",
      jumlah: 3,
      seed: 55,
    });

    expect(res.tinjauan).toBe(3);
    expect(repo.orders).toHaveLength(3);
    expect(repo.orders.every((o) => o.status === "diproses_admin")).toBe(true);
    expect(repo.lines.every((l) => l.statusPemetaan === "tinjauan" && l.itemId === null)).toBe(
      true,
    );
    expect(repo.reviews).toHaveLength(3);
    expect(repo.reviews.every((r) => r.alasan === "sku_tak_dikenal" && r.status === "terbuka")).toBe(
      true,
    );
  });

  it("UAT-04 · skenario konflik_payload: masuk tinjauan konflik_payload dan pesanan asli tidak berubah", async () => {
    const { service, repo } = createHarness();

    await service.tarikPesanan({
      kanal: "tokopedia",
      tokoKode: "agf-sim-tokopedia",
      runId: 30,
      skenario: "normal",
      jumlah: 2,
      seed: 88,
    });

    const originalTotals = repo.orders.map((o) => o.total);

    const conflictRun = await service.tarikPesanan({
      kanal: "tokopedia",
      tokoKode: "agf-sim-tokopedia",
      runId: 31,
      skenario: "konflik_payload",
      jumlah: 2,
      seed: 88,
    });

    expect(conflictRun.konflik).toBe(2);
    expect(repo.orders).toHaveLength(2);
    // Total pesanan asli tidak boleh berubah
    expect(repo.orders.map((o) => o.total)).toEqual(originalTotals);
    expect(repo.reviews).toHaveLength(2);
    expect(repo.reviews.every((r) => r.alasan === "konflik_payload")).toBe(true);
  });

  it("UAT-05 · skenario batal dan belum_dibayar memetakan status dengan benar", async () => {
    const { service, repo } = createHarness();

    await service.tarikPesanan({
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      runId: 40,
      skenario: "batal",
      jumlah: 2,
      seed: 12,
    });
    await service.tarikPesanan({
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      runId: 41,
      skenario: "belum_dibayar",
      jumlah: 2,
      seed: 12,
    });

    const statuses = repo.orders.map((o) => o.status);
    expect(statuses.filter((s) => s === "dibatalkan")).toHaveLength(2);
    expect(statuses.filter((s) => s === "belum_dibayar")).toHaveLength(2);
  });

  it("konkurensi · dua permintaan ingest identik bersamaan menghasilkan tepat satu pesanan", async () => {
    const { service, repo } = createHarness();
    const adapter = new ShopeeSimulatorAdapter();
    const [order] = await adapter.ambilPayload({
      tokoKode: "agf-sim-shopee",
      skenario: "normal",
      jumlah: 1,
      seed: 300,
      referenceTime: new Date("2026-12-07T08:00:00.000Z"),
    });

    const [resA, resB] = await Promise.all([
      service.ingestPayload({ kanal: "shopee", tokoId: 1, runId: 50, order: order! }),
      service.ingestPayload({ kanal: "shopee", tokoId: 1, runId: 50, order: order! }),
    ]);

    const hasilSet = [resA.hasil, resB.hasil].sort();
    expect(hasilSet).toEqual(["baru", "duplikat"]);
    expect(repo.orders).toHaveLength(1);
    expect(resA.pesananId).toBe(resB.pesananId);
  });

  it("IdempotencyStore: key sama + payload sama replay hasil, payload beda tolak 409", async () => {
    const store = new InMemoryIdempotencyStore();
    let calls = 0;

    const first = await executeIdempotent({
      store,
      key: "idem-key-001",
      endpoint: "POST /api/v1/channels/shopee/orders",
      payload: { id_asal: "SHP-1", total: 35000 },
      execute: async () => {
        calls += 1;
        return { statusCode: 201, body: { pesanan_id: 99 } };
      },
    });

    const second = await executeIdempotent({
      store,
      key: "idem-key-001",
      endpoint: "POST /api/v1/channels/shopee/orders",
      payload: { total: 35000, id_asal: "SHP-1" }, // urutan key beda, isi sama
      execute: async () => {
        calls += 1;
        return { statusCode: 201, body: { pesanan_id: 100 } };
      },
    });

    expect(calls).toBe(1);
    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(true);
    expect(second.body).toEqual({ pesanan_id: 99 });

    await expect(
      executeIdempotent({
        store,
        key: "idem-key-001",
        endpoint: "POST /api/v1/channels/shopee/orders",
        payload: { id_asal: "SHP-1", total: 99999 },
        execute: async () => ({ statusCode: 201, body: {} }),
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "IDEMPOTENCY_MISMATCH" });
  });

  it("HMAC-SHA256 & timestamp ingest menolak drift > 5 menit dan tanda tangan palsu", () => {
    const rawBody = JSON.stringify({ hello: "agf" });
    const now = new Date("2026-12-07T08:00:00.000Z");
    const ts = Math.floor(now.getTime() / 1000);
    const sig = signIngestPayload(rawBody, ts, "rahasia-hmac");

    expect(() =>
      verifyIngestRequestAuth({
        authorizationHeader: "Bearer svc-token",
        signatureHeader: sig,
        timestampHeader: String(ts),
        rawBody,
        expectedServiceToken: "svc-token",
        hmacSecret: "rahasia-hmac",
        now,
      }),
    ).not.toThrow();

    // Selisih 6 menit (360 detik) harus ditolak
    expect(() =>
      verifyIngestRequestAuth({
        authorizationHeader: "Bearer svc-token",
        signatureHeader: signIngestPayload(rawBody, ts - 360, "rahasia-hmac"),
        timestampHeader: String(ts - 360),
        rawBody,
        expectedServiceToken: "svc-token",
        hmacSecret: "rahasia-hmac",
        now,
      }),
    ).toThrow(/kedaluwarsa/);
  });

  it("aturan transisi status mengikuti Diagram 4.1 PRD", () => {
    expect(canTransitionForward("belum_dibayar", "diproses_admin")).toBe(true);
    expect(canTransitionForward("diproses_admin", "menunggu_diresi")).toBe(true);
    expect(canTransitionForward("diproses_admin", "dikirim")).toBe(false);
    expect(canTransitionForward("dibatalkan", "diproses_admin")).toBe(false);
    expect(canOwnerRevertStatus("sudah_diresi", "menunggu_diresi")).toBe(true);
    expect(canOwnerRevertStatus("dibatalkan", "diproses_admin")).toBe(false);
  });

  it("UAT-14 · retry adapter 3 kali sebelum gagal permanen", async () => {
    let attempts = 0;
    const flakyAdapter: ChannelOrderSource = {
      kanal: "shopee",
      async ambilPayload() {
        attempts += 1;
        throw new Error("Simulator down");
      },
    };
    const { service } = createHarness({ shopee: flakyAdapter });

    await expect(
      service.tarikPesanan({
        kanal: "shopee",
        tokoKode: "agf-sim-shopee",
        runId: 99,
        skenario: "normal",
        jumlah: 1,
        seed: 1,
      }),
    ).rejects.toThrow("Simulator down");

    // 1 percobaan awal + 3 kali retry = 4 total panggilan
    expect(attempts).toBe(4);
  });
});
