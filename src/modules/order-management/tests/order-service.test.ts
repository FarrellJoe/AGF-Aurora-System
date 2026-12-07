import { describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import { AesGcmPiiEncryptor } from "@/shared/security/encryption";
import type {
  OrderListQueryInput,
  OrderRepository,
  OrderSummaryCounts,
  RawOrderDetailRecord,
  RawOrderRecord,
} from "../domain/ports";
import { OrderService } from "../services/order-service";

class InMemoryOrderRepository implements OrderRepository {
  public records: RawOrderDetailRecord[] = [];
  public summaryQueries = 0;
  public audits: Array<{
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }> = [];

  async listOrders(input: OrderListQueryInput): Promise<{
    rows: RawOrderRecord[];
    hasMore: boolean;
  }> {
    let filtered = [...this.records];

    if (input.tokoIds !== null) {
      filtered = filtered.filter((r) => input.tokoIds!.includes(r.tokoId));
    }
    if (input.onlyModeUji) {
      filtered = filtered.filter((r) => r.tokoModeUji);
    }
    if (input.status) {
      filtered = filtered.filter((r) => r.status === input.status);
    }
    if (input.kanal && input.kanal.length > 0) {
      filtered = filtered.filter((r) => input.kanal!.includes(r.kanal));
    }
    if (input.tokoKode) {
      filtered = filtered.filter((r) => r.tokoKode === input.tokoKode);
    }
    if (input.batas === "sudah_lewat") {
      filtered = filtered.filter(
        (r) => r.batasKirim !== null && r.batasKirim.getTime() < input.now.getTime(),
      );
    }
    if (input.q && input.q.trim()) {
      const qLower = input.q.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.idAsal.toLowerCase().includes(qLower) ||
          r.baris.some((b) => (b.sku ?? "").toLowerCase().includes(qLower)),
      );
    }

    filtered.sort((a, b) => {
      const tA = a.batasKirim?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const tB = b.batasKirim?.getTime() ?? Number.MAX_SAFE_INTEGER;
      if (tA !== tB) return tA - tB;
      return a.id - b.id;
    });

    if (input.cursor) {
      const cTime = input.cursor.batasKirim.getTime();
      const cId = input.cursor.id;
      filtered = filtered.filter((r) => {
        const t = r.batasKirim?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return t > cTime || (t === cTime && r.id > cId);
      });
    }

    const hasMore = filtered.length > input.limit;
    return {
      rows: hasMore ? filtered.slice(0, input.limit) : filtered,
      hasMore,
    };
  }

  async getSummaryCounts(input: {
    tokoIds: number[] | null;
    onlyModeUji: boolean;
    kanal?: string[];
    now: Date;
  }): Promise<OrderSummaryCounts> {
    this.summaryQueries += 1;
    let filtered = [...this.records];
    if (input.tokoIds !== null) {
      filtered = filtered.filter((r) => input.tokoIds!.includes(r.tokoId));
    }
    if (input.onlyModeUji) {
      filtered = filtered.filter((r) => r.tokoModeUji);
    }
    if (input.kanal && input.kanal.length > 0) {
      filtered = filtered.filter((r) => input.kanal!.includes(r.kanal));
    }

    const byStatus: Record<string, number> = {};
    let terlambat = 0;
    for (const r of filtered) {
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
      if (
        r.batasKirim &&
        r.batasKirim.getTime() < input.now.getTime() &&
        ["diproses_admin", "menunggu_diresi", "sudah_diresi", "menunggu_pickup"].includes(
          r.status,
        )
      ) {
        terlambat += 1;
      }
    }
    return { byStatus, terlambat };
  }

  async findOrderDetailById(orderId: number): Promise<RawOrderDetailRecord | null> {
    return this.records.find((r) => r.id === orderId) ?? null;
  }

  async addNote(input: {
    pesananId: number;
    penulisId: number;
    isi: string;
    now: Date;
  }): Promise<{ id: number; dibuatAt: Date }> {
    const rec = this.records.find((r) => r.id === input.pesananId)!;
    const id = rec.catatan.length + 1;
    rec.catatan.unshift({
      id,
      penulisNama: "Mas Ilham",
      isi: input.isi,
      dibuatAt: input.now,
    });
    rec.latestNote = input.isi;
    return { id, dibuatAt: input.now };
  }

  async writeAudit(entry: {
    pelakuId: number;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void> {
    this.audits.push(entry);
  }
}

function buildHarness() {
  const encryptor = new AesGcmPiiEncryptor({
    keyId: "k1",
    keyHex: "a".repeat(64),
    blindIndexKeyHex: "b".repeat(64),
  });
  const repo = new InMemoryOrderRepository();
  let nowMs = new Date("2026-12-07T08:00:00.000Z").getTime();

  const kanals = ["shopee", "tiktok", "tokopedia"] as const;
  let idCounter = 1;
  for (let k = 0; k < kanals.length; k++) {
    const kanal = kanals[k]!;
    const tokoId = (k + 1) * 10; // 10, 20, 30
    for (let i = 0; i < 5; i++) {
      const id = idCounter++;
      repo.records.push({
        id,
        tokoId,
        tokoKode: `agf-sim-${kanal}`,
        tokoNama: `AGF ${kanal}`,
        tokoModeUji: true,
        kanal,
        idAsal: `${kanal.toUpperCase()}-ORD-${String(id).padStart(3, "0")}`,
        status: "diproses_admin",
        namaPenerimaEnc: encryptor.encrypt("Budi Santoso"),
        hpEnc: encryptor.encrypt("081234567890"),
        alamatEnc: encryptor.encrypt("Jl. Merdeka No. 10, Bandung"),
        kota: "Bandung",
        ekspedisiDiminta: "SPX Standard",
        total: 35000,
        metodeBayar: "prepaid",
        waktuOrder: new Date(nowMs - id * 60_000),
        waktuBayar: new Date(nowMs - id * 60_000 + 30_000),
        batasKirim: new Date(nowMs + id * 3600_000),
        versi: 1,
        latestNote: null,
        hasOpenReview: false,
        baris: [
          {
            id: id * 10,
            listingIdAsal: `${kanal.toUpperCase()}-AGF-EC-BK-M`,
            sku: "AGF-EC-BK-M",
            nama: "AGF Everyday Crew Hitam M",
            qty: 1,
            harga: 35000,
            statusPemetaan: "terpetakan",
          },
        ],
        statusLog: [
          {
            id: id * 100,
            dariStatus: null,
            keStatus: "diproses_admin",
            sumber: "simulator",
            alasan: "Pesanan masuk",
            waktu: new Date(nowMs - id * 60_000),
          },
        ],
        catatan: [],
      });
    }
  }

  const service = new OrderService(repo, encryptor, {
    now: () => new Date(nowMs),
  });

  const owner: AuthenticatedActor = {
    penggunaId: 1,
    login: "wimar@agf.id",
    nama: "Kak Wimar",
    peran: ["owner"],
    tokoScope: null,
  };

  const adminToko10: AuthenticatedActor = {
    penggunaId: 2,
    login: "ilham@agf.id",
    nama: "Mas Ilham",
    peran: ["sales_admin"],
    tokoScope: [10],
  };

  const warehouse: AuthenticatedActor = {
    penggunaId: 3,
    login: "gudang@agf.id",
    nama: "Staf Gudang",
    peran: ["warehouse"],
    tokoScope: null,
  };

  return {
    repo,
    service,
    owner,
    adminToko10,
    warehouse,
    advanceMs: (ms: number) => {
      nowMs += ms;
    },
  };
}

describe("order-management · OrderService", () => {
  it("UAT-01 · 15 pesanan dari 3 kanal tampil di daftar dan angka summary bar sama persis", async () => {
    const { service, owner } = buildHarness();

    const list = await service.listOrders(owner, { status: "diproses_admin", limit: 50 });
    const summary = await service.getSummary(owner);

    expect(list.data).toHaveLength(15);
    expect(list.next_cursor).toBeNull();
    const diprosesStage = summary.tahap.find((t) => t.kode === "diproses_admin");
    expect(diprosesStage?.jumlah).toBe(15);
  });

  it("cursor pagination tanpa OFFSET mengembalikan halaman berurutan tanpa duplikasi", async () => {
    const { service, owner } = buildHarness();

    const page1 = await service.listOrders(owner, { status: "diproses_admin", limit: 6 });
    expect(page1.data).toHaveLength(6);
    expect(page1.next_cursor).not.toBeNull();

    const page2 = await service.listOrders(owner, {
      status: "diproses_admin",
      limit: 6,
      cursor: page1.next_cursor!,
    });
    expect(page2.data).toHaveLength(6);
    expect(page2.next_cursor).not.toBeNull();

    const page3 = await service.listOrders(owner, {
      status: "diproses_admin",
      limit: 6,
      cursor: page2.next_cursor!,
    });
    expect(page3.data).toHaveLength(3);
    expect(page3.next_cursor).toBeNull();

    const allIds = [...page1.data, ...page2.data, ...page3.data].map((o) => o.id);
    expect(new Set(allIds).size).toBe(15);
  });

  it("NFR-10 · summary bar di-cache selama 15 detik", async () => {
    const { service, repo, owner, advanceMs } = buildHarness();

    await service.getSummary(owner);
    await service.getSummary(owner);
    expect(repo.summaryQueries).toBe(1);

    advanceMs(16_000);
    await service.getSummary(owner);
    expect(repo.summaryQueries).toBe(2);
  });

  it("UAT-10 · Admin lintas toko ditolak 404 NOT_FOUND saat membuka detail pesanan", async () => {
    const { service, adminToko10 } = buildHarness();

    // Pesanan #6 milik toko 20 (di luar scope toko 10)
    await expect(service.getOrderDetail(adminToko10, 6)).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
    });

    // Pesanan #1 milik toko 10 berhasil
    const detail = await service.getOrderDetail(adminToko10, 1);
    expect(detail.id).toBe(1);
  });

  it("UAT-13 · data penerima ter-mask default dan dekripsi penuh dicatat di audit", async () => {
    const { service, repo, adminToko10, warehouse } = buildHarness();

    const list = await service.listOrders(adminToko10, { limit: 10 });
    expect(list.data[0]!.penerima.hp).toBe("08xx-xxxx-7890");
    expect(list.data[0]!.penerima.nama).not.toBe("Budi Santoso");

    // Warehouse tidak boleh membuka PII
    await expect(
      service.getOrderDetail(warehouse, 1, { revealPii: true }),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN_ROLE",
    });

    // Sales Admin boleh membuka PII dan wajib tercatat di audit
    const revealed = await service.getOrderDetail(adminToko10, 1, { revealPii: true });
    expect(revealed.pii_terbuka).toBe(true);
    expect(revealed.penerima.nama).toBe("Budi Santoso");
    expect(revealed.penerima.hp).toBe("081234567890");
    expect(revealed.penerima.alamat).toBe("Jl. Merdeka No. 10, Bandung");
    expect(repo.audits.some((a) => a.aksi === "order.decrypt_pii")).toBe(true);
  });

  it("FR-6.1 · tambah catatan tim menyimpan catatan dan mencatat audit", async () => {
    const { service, repo, adminToko10 } = buildHarness();

    const note = await service.addNote(adminToko10, 1, "dh input");
    expect(note.isi).toBe("dh input");
    expect(repo.audits.some((a) => a.aksi === "order.add_note")).toBe(true);

    await expect(service.addNote(adminToko10, 1, "x".repeat(501))).rejects.toMatchObject({
      statusCode: 422,
      code: "VALIDATION_FAILED",
    });
  });
});
