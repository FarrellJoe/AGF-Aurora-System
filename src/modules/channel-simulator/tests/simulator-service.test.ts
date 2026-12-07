import { describe, expect, it } from "vitest";
import type { AuthenticatedActor, TokoSummary } from "@/modules/auth-access/domain/types";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import { StubInventoryAdapter } from "@/modules/inventory/adapters/stub-inventory-reader";
import type { FulfillmentRepository } from "@/modules/shipping-fulfillment/domain/ports";
import { FulfillmentService } from "@/modules/shipping-fulfillment/services/fulfillment-service";
import { Errors } from "@/shared/errors/app-error";
import type { IngestRunnerPort, SimulatorRepository } from "../domain/ports";
import type { SimRunRecord, SimRunStatus } from "../domain/types";
import { SimulatorService } from "../services/simulator-service";

class InMemorySimulatorRepository implements SimulatorRepository {
  public tokoList: TokoSummary[] = [
    {
      id: 10,
      kanal: "shopee",
      kodeToko: "agf-official-shopee",
      nama: "AGF Official Shopee",
      aktif: true,
      modeUji: false,
    },
    {
      id: 30,
      kanal: "shopee",
      kodeToko: "agf-sim-shopee",
      nama: "AGF Simulasi Shopee",
      aktif: true,
      modeUji: true,
    },
  ];
  public runs: SimRunRecord[] = [];
  public audits: Array<{ aksi: string; ref: string }> = [];
  private nextRunId = 5000;

  async findTokoByKanalAndKode(kanal: string, tokoKode: string): Promise<TokoSummary | null> {
    return this.tokoList.find((t) => t.kanal === kanal && t.kodeToko === tokoKode) ?? null;
  }

  async findRunningRunByTokoId(tokoId: number): Promise<SimRunRecord | null> {
    return this.runs.find((r) => r.tokoId === tokoId && r.status === "berjalan") ?? null;
  }

  async createSimRun(input: {
    tokoId: number;
    dipicuOleh: number;
    skenario: SimRunRecord["skenario"];
    seed: number;
    mulaiAt: Date;
  }): Promise<SimRunRecord> {
    const toko = this.tokoList.find((t) => t.id === input.tokoId)!;
    const rec: SimRunRecord = {
      id: this.nextRunId++,
      tokoId: input.tokoId,
      tokoKode: toko.kodeToko,
      kanal: toko.kanal as SimRunRecord["kanal"],
      dipicuOleh: input.dipicuOleh,
      skenario: input.skenario,
      seed: input.seed,
      jumlahBaru: 0,
      jumlahDuplikat: 0,
      jumlahTinjauan: 0,
      jumlahGagal: 0,
      status: "berjalan",
      mulaiAt: input.mulaiAt,
      selesaiAt: null,
    };
    this.runs.push(rec);
    return rec;
  }

  async completeSimRun(input: {
    runId: number;
    status: SimRunStatus;
    jumlahBaru: number;
    jumlahDuplikat: number;
    jumlahTinjauan: number;
    jumlahGagal: number;
    selesaiAt: Date;
  }): Promise<SimRunRecord> {
    const rec = this.runs.find((r) => r.id === input.runId)!;
    rec.status = input.status;
    rec.jumlahBaru = input.jumlahBaru;
    rec.jumlahDuplikat = input.jumlahDuplikat;
    rec.jumlahTinjauan = input.jumlahTinjauan;
    rec.jumlahGagal = input.jumlahGagal;
    rec.selesaiAt = input.selesaiAt;
    return { ...rec };
  }

  async findSimRunById(runId: number): Promise<SimRunRecord | null> {
    return this.runs.find((r) => r.id === runId) ?? null;
  }

  async listSimRuns(
    tokoIds: number[] | null,
    onlyModeUji: boolean,
  ): Promise<SimRunRecord[]> {
    return this.runs.filter((r) => {
      const toko = this.tokoList.find((t) => t.id === r.tokoId)!;
      if (onlyModeUji && !toko.modeUji) return false;
      if (tokoIds !== null && !tokoIds.includes(r.tokoId)) return false;
      return true;
    });
  }

  async writeAudit(entry: { aksi: string; ref: string }): Promise<void> {
    this.audits.push({ aksi: entry.aksi, ref: entry.ref });
  }
}

describe("channel-simulator & UAT-11/UAT-12", () => {
  const owner: AuthenticatedActor = {
    penggunaId: 1,
    login: "wimar@agf.id",
    nama: "Kak Wimar",
    peran: ["owner"],
    tokoScope: null,
  };

  const demoTester: AuthenticatedActor = {
    penggunaId: 3,
    login: "tester@agf.id",
    nama: "Demo Tester",
    peran: ["demo_tester"],
    tokoScope: [30],
  };

  const salesAdmin: AuthenticatedActor = {
    penggunaId: 2,
    login: "ilham@agf.id",
    nama: "Mas Ilham",
    peran: ["sales_admin"],
    tokoScope: [10],
  };

  it("UAT-11 · Demo Tester ditolak di toko produksi (403 FORBIDDEN_SCOPE) dan diizinkan di toko uji", async () => {
    const repo = new InMemorySimulatorRepository();
    const ingestRunner: IngestRunnerPort = {
      async tarikPesanan(p) {
        return { baru: p.jumlah, duplikat: 0, tinjauan: 0, konflik: 0, gagal: 0 };
      },
    };
    const service = new SimulatorService(repo, ingestRunner);

    // Demo Tester di toko produksi → 403 FORBIDDEN_SCOPE
    await expect(
      service.startRun(demoTester, {
        kanal: "shopee",
        tokoKode: "agf-official-shopee",
        skenario: "normal",
        jumlah: 5,
        seed: 42,
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_SCOPE" });

    // Sales Admin tidak boleh membuka simulator → 403 FORBIDDEN_ROLE
    await expect(
      service.startRun(salesAdmin, {
        kanal: "shopee",
        tokoKode: "agf-sim-shopee",
        skenario: "normal",
        jumlah: 5,
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_ROLE" });

    // Demo Tester di toko uji → berhasil
    const run = await service.startRun(demoTester, {
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      skenario: "normal",
      jumlah: 5,
      seed: 42,
    });
    expect(run.status).toBe("selesai");
    expect(run.jumlahBaru).toBe(5);
  });

  it("pencegahan run ganda: toko yang sedang berjalan mengembalikan 409 RUN_IN_PROGRESS", async () => {
    const repo = new InMemorySimulatorRepository();
    let resolveInFlight!: () => void;
    const inFlight = new Promise<void>((r) => {
      resolveInFlight = r;
    });

    const slowRunner: IngestRunnerPort = {
      async tarikPesanan(p) {
        await inFlight;
        return { baru: p.jumlah, duplikat: 0, tinjauan: 0, konflik: 0, gagal: 0 };
      },
    };
    const service = new SimulatorService(repo, slowRunner);

    const firstPromise = service.startRun(owner, {
      kanal: "shopee",
      tokoKode: "agf-sim-shopee",
      skenario: "normal",
      jumlah: 3,
      seed: 1,
    });

    // Tunggu 1 tick agar run pertama masuk status 'berjalan'
    await Promise.resolve();

    await expect(
      service.startRun(owner, {
        kanal: "shopee",
        tokoKode: "agf-sim-shopee",
        skenario: "normal",
        jumlah: 3,
        seed: 2,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "RUN_IN_PROGRESS" });

    resolveInFlight();
    const done = await firstPromise;
    expect(done.status).toBe("selesai");
  });

  it("UAT-12 · konkurensi: dua staf mengubah status pesanan sama bersamaan → satu berhasil, satu 409 VERSION_CONFLICT", async () => {
    let versi = 3;
    let status: StatusPesanan = "dikirim";
    let lock: Promise<void> = Promise.resolve();

    const mockRepo: FulfillmentRepository = {
      findActiveEkspedisiByKode: async () => null,
      findOrderForFulfillment: async (id) => ({
        id,
        tokoId: 10,
        status,
        batasKirim: null,
        versi,
        hasOpenReview: false,
        items: [],
      }),
      assignSingleOrderTransaction: async () => ({ shipmentId: 1, versiBaru: 2 }),
      findShipmentByResi: async () => null,
      findShipmentById: async () => null,
      findShipmentByPesananId: async () => null,
      transitionOrderAndShipmentTransaction: async (input) => {
        let release!: () => void;
        const prev = lock;
        lock = new Promise<void>((r) => {
          release = r;
        });
        await prev;
        try {
          if (versi !== input.expectedVersi) {
            throw Errors.versionConflict(input.expectedVersi, versi);
          }
          status = input.keStatus;
          versi += 1;
          return { versiBaru: versi, statusLogId: 100 };
        } finally {
          release();
        }
      },
      getTrackingHistoryByResi: async () => null,
      writeAudit: async () => {},
    };

    const service = new FulfillmentService(mockRepo, new StubInventoryAdapter());
    const stafA: AuthenticatedActor = {
      penggunaId: 10,
      login: "a@agf.id",
      nama: "Staf A",
      peran: ["fulfillment"],
      tokoScope: [10],
    };
    const stafB: AuthenticatedActor = {
      penggunaId: 11,
      login: "b@agf.id",
      nama: "Staf B",
      peran: ["fulfillment"],
      tokoScope: [10],
    };

    const results = await Promise.allSettled([
      service.changeOrderStatus(stafA, {
        orderId: 88231,
        keStatus: "selesai",
        alasan: "Konfirmasi A",
        versi: 3,
      }),
      service.changeOrderStatus(stafB, {
        orderId: 88231,
        keStatus: "selesai",
        alasan: "Konfirmasi B",
        versi: 3,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      statusCode: 409,
      code: "VERSION_CONFLICT",
    });
  });
});
