import { performance } from "node:perf_hooks";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import type {
  OrderListQueryInput,
  OrderRepository,
  RawOrderDetailRecord,
  RawOrderRecord,
} from "@/modules/order-management/domain/ports";
import { OrderService } from "@/modules/order-management/services/order-service";
import { AesGcmPiiEncryptor } from "@/shared/security/encryption";

const TOTAL_ORDERS = 10_000;
const WARMUP_REQUESTS = 20;
const MEASURED_REQUESTS = 100;
const CONCURRENCY = 10;

function percentile(sorted: number[], p: number): number {
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)] ?? 0;
}

async function runPool<T>(
  total: number,
  concurrency: number,
  fn: (i: number) => Promise<T>,
): Promise<number[]> {
  const durations: number[] = [];
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= total) break;
      const t0 = performance.now();
      await fn(idx);
      durations.push(performance.now() - t0);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return durations.sort((a, b) => a - b);
}

async function main() {
  const encryptor = new AesGcmPiiEncryptor({
    keyId: "k1",
    keyHex: "a".repeat(64),
    blindIndexKeyHex: "b".repeat(64),
  });

  const now = new Date("2026-12-07T08:00:00.000Z");
  const kanals = ["shopee", "tiktok", "tokopedia"] as const;
  const statuses: StatusPesanan[] = [
    "diproses_admin",
    "menunggu_diresi",
    "sudah_diresi",
    "menunggu_pickup",
    "dikirim",
    "selesai",
  ];

  const seedStart = performance.now();
  const records: Array<RawOrderDetailRecord & { bidxSet: Set<string> }> = [];
  const byStatusIndex = new Map<string, Array<RawOrderDetailRecord & { bidxSet: Set<string> }>>();
  const byIdAsalIndex = new Map<string, RawOrderDetailRecord & { bidxSet: Set<string> }>();
  const byBidxIndex = new Map<string, Array<RawOrderDetailRecord & { bidxSet: Set<string> }>>();

  const sampleNames = [
    "Budi Santoso",
    "Siti Aminah",
    "Rina Kusuma",
    "Dewi Lestari",
    "Andi Pratama",
    "Hendra Wijaya",
  ];

  // Pre-encrypt sample values once per unique string, simulating 10k rows with real AES-256-GCM decrypt during list
  const namaEncPool = sampleNames.map((n) => encryptor.encrypt(n));
  const namaBidxPool = sampleNames.map((n) => encryptor.computeBlindIndexTokens(n));
  const hpEnc = encryptor.encrypt("081234567890");
  const alamatEnc = encryptor.encrypt("Jl. Pengujian Performa No. 1, Bandung");

  for (let i = 1; i <= TOTAL_ORDERS; i++) {
    const kanal = kanals[i % 3]!;
    const status = statuses[i % statuses.length]!;
    const nameIdx = i % sampleNames.length;
    const idAsal = `${kanal.slice(0, 3).toUpperCase()}-PERF-${String(i).padStart(6, "0")}`;
    const bidxTokens = namaBidxPool[nameIdx]!;

    const rec: RawOrderDetailRecord & { bidxSet: Set<string> } = {
      id: i,
      tokoId: (i % 3) + 1,
      tokoKode: `agf-sim-${kanal}`,
      tokoNama: `AGF ${kanal}`,
      tokoModeUji: true,
      kanal,
      idAsal,
      status,
      namaPenerimaEnc: namaEncPool[nameIdx]!,
      hpEnc,
      alamatEnc,
      kota: "Bandung",
      ekspedisiDiminta: i % 5 === 0 ? "GoSend Same Day" : "SPX Standard",
      total: 35000 + (i % 5) * 5000,
      metodeBayar: "prepaid",
      waktuOrder: new Date(now.getTime() - i * 1000),
      waktuBayar: new Date(now.getTime() - i * 1000 + 500),
      batasKirim: new Date(now.getTime() + i * 1000),
      versi: 1,
      latestNote: null,
      hasOpenReview: false,
      baris: [
        {
          id: i,
          listingIdAsal: `SHP-AGF-EC-BK-M`,
          sku: "AGF-EC-BK-M",
          nama: "AGF Everyday Crew Hitam M",
          qty: 1,
          harga: 35000,
          statusPemetaan: "terpetakan",
        },
      ],
      statusLog: [],
      catatan: [],
      bidxSet: new Set(bidxTokens),
    };

    records.push(rec);
    const statusBucket = byStatusIndex.get(status) ?? [];
    statusBucket.push(rec);
    byStatusIndex.set(status, statusBucket);
    byIdAsalIndex.set(idAsal, rec);

    for (const tok of bidxTokens) {
      const bucket = byBidxIndex.get(tok) ?? [];
      bucket.push(rec);
      byBidxIndex.set(tok, bucket);
    }
  }
  const seedMs = performance.now() - seedStart;

  const indexedRepo: OrderRepository = {
    async listOrders(input: OrderListQueryInput): Promise<{
      rows: RawOrderRecord[];
      hasMore: boolean;
    }> {
      let candidates: Array<RawOrderDetailRecord & { bidxSet: Set<string> }>;

      if (input.q && input.q.trim()) {
        const q = input.q.trim();
        const exact = byIdAsalIndex.get(q.toUpperCase());
        if (exact) {
          candidates = [exact];
        } else if (input.blindIndexTokens && input.blindIndexTokens.length > 0) {
          const hit = byBidxIndex.get(input.blindIndexTokens[0]!) ?? [];
          candidates = hit;
        } else {
          const lower = q.toLowerCase();
          candidates = records.filter((r) => r.idAsal.toLowerCase().includes(lower));
        }
      } else if (input.status) {
        candidates = byStatusIndex.get(input.status) ?? [];
      } else {
        candidates = records;
      }

      const slice = candidates.slice(0, input.limit + 1);
      const hasMore = slice.length > input.limit;
      return {
        rows: hasMore ? slice.slice(0, input.limit) : slice,
        hasMore,
      };
    },
    async getSummaryCounts() {
      const byStatus: Record<string, number> = {};
      for (const [k, v] of byStatusIndex.entries()) byStatus[k] = v.length;
      return { byStatus, terlambat: 0 };
    },
    async findOrderDetailById(id) {
      return records[id - 1] ?? null;
    },
    async addNote() {
      return { id: 1, dibuatAt: now };
    },
    async writeAudit() {},
  };

  const service = new OrderService(indexedRepo, encryptor, { now: () => now });
  const owner: AuthenticatedActor = {
    penggunaId: 1,
    login: "wimar@agf.id",
    nama: "Kak Wimar",
    peran: ["owner"],
    tokoScope: null,
  };

  // Warmup
  for (let i = 0; i < WARMUP_REQUESTS; i++) {
    await service.listOrders(owner, { status: "diproses_admin", limit: 50 });
  }

  // Benchmark 1: Daftar pesanan halaman 1 (50 baris + AES-256-GCM decrypt & masking)
  const listDurations = await runPool(MEASURED_REQUESTS, CONCURRENCY, () =>
    service.listOrders(owner, { status: "diproses_admin", limit: 50 }),
  );

  // Benchmark 2: Pencarian (ID asal + nama pembeli blind index)
  const searchDurations = await runPool(MEASURED_REQUESTS, CONCURRENCY, (i) =>
    service.listOrders(owner, {
      q: i % 2 === 0 ? `SHO-PERF-00${String((i % 90) + 10).padStart(4, "0")}` : "Budi Santoso",
      limit: 50,
    }),
  );

  const report = {
    total_orders: TOTAL_ORDERS,
    seed_ms: Number(seedMs.toFixed(2)),
    measured_requests: MEASURED_REQUESTS,
    concurrency: CONCURRENCY,
    list_page1_ms: {
      p50: Number(percentile(listDurations, 50).toFixed(2)),
      p95: Number(percentile(listDurations, 95).toFixed(2)),
      p99: Number(percentile(listDurations, 99).toFixed(2)),
      target_p95_ms: 2000,
      passed: percentile(listDurations, 95) <= 2000,
    },
    search_ms: {
      p50: Number(percentile(searchDurations, 50).toFixed(2)),
      p95: Number(percentile(searchDurations, 95).toFixed(2)),
      p99: Number(percentile(searchDurations, 99).toFixed(2)),
      target_p95_ms: 1000,
      passed: percentile(searchDurations, 95) <= 1000,
    },
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.list_page1_ms.passed || !report.search_ms.passed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
