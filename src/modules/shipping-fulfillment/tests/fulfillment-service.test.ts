import { describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import { StubInventoryAdapter } from "@/modules/inventory/adapters/stub-inventory-reader";
import { Errors } from "@/shared/errors/app-error";
import type { FulfillmentRepository } from "../domain/ports";
import { BATCH_QR_PREFIX, RESI_QR_PREFIX } from "../domain/resi";
import type {
  EkspedisiRecord,
  OrderForFulfillment,
  ShipmentRecord,
} from "../domain/types";
import { FulfillmentService } from "../services/fulfillment-service";

class InMemoryFulfillmentRepository implements FulfillmentRepository {
  public ekspedisiList: EkspedisiRecord[] = [
    { id: 1, kode: "GOSEND_SAMEDAY", nama: "GoSend Same Day", jenis: "sameday", aktif: true },
    { id: 2, kode: "SPX_STANDARD", nama: "SPX Standard", jenis: "reguler", aktif: true },
  ];
  public orders: OrderForFulfillment[] = [];
  public shipments: ShipmentRecord[] = [];
  public statusLogs: Array<{
    id: number;
    pesananId: number;
    dariStatus: StatusPesanan | null;
    keStatus: StatusPesanan;
    sumber: "staf" | "simulator" | "sistem";
    alasan: string | null;
    waktu: Date;
  }> = [];
  public audits: Array<{ aksi: string; ref: string }> = [];

  private nextShipId = 1;
  private nextLogId = 1;

  async findActiveEkspedisiByKode(kode: string): Promise<EkspedisiRecord | null> {
    return (
      this.ekspedisiList.find((e) => e.kode === kode.trim().toUpperCase() && e.aktif) ?? null
    );
  }

  async findOrderForFulfillment(pesananId: number): Promise<OrderForFulfillment | null> {
    return this.orders.find((o) => o.id === pesananId) ?? null;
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
    const order = this.orders.find((o) => o.id === input.pesananId);
    if (!order || order.versi !== input.expectedVersi) {
      throw Errors.versionConflict(input.expectedVersi, order?.versi ?? -1);
    }
    const eksp = this.ekspedisiList.find((e) => e.id === input.ekspedisiId)!;
    order.status = "menunggu_diresi";
    order.versi += 1;

    const shipmentId = this.nextShipId++;
    this.shipments.push({
      id: shipmentId,
      pesananId: order.id,
      tokoId: order.tokoId,
      ekspedisiId: eksp.id,
      ekspedisiNama: eksp.nama,
      resi: input.resi,
      status: "menunggu_diresi",
      pesananStatus: "menunggu_diresi",
      pesananVersi: order.versi,
      resiTerbitAt: input.now,
      pickupAt: null,
      selesaiAt: null,
      items: order.items,
    });

    this.statusLogs.push({
      id: this.nextLogId++,
      pesananId: order.id,
      dariStatus: "diproses_admin",
      keStatus: "menunggu_diresi",
      sumber: "staf",
      alasan: input.alasan,
      waktu: input.now,
    });

    return { shipmentId, versiBaru: order.versi };
  }

  private syncShipment(s: ShipmentRecord): ShipmentRecord {
    const order = this.orders.find((o) => o.id === s.pesananId)!;
    return { ...s, pesananStatus: order.status, pesananVersi: order.versi };
  }

  async findShipmentByResi(resi: string): Promise<ShipmentRecord | null> {
    const s = this.shipments.find((x) => x.resi === resi);
    return s ? this.syncShipment(s) : null;
  }

  async findShipmentById(shipmentId: number): Promise<ShipmentRecord | null> {
    const s = this.shipments.find((x) => x.id === shipmentId);
    return s ? this.syncShipment(s) : null;
  }

  async findShipmentByPesananId(pesananId: number): Promise<ShipmentRecord | null> {
    const s = this.shipments.find((x) => x.pesananId === pesananId);
    return s ? this.syncShipment(s) : null;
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
    const order = this.orders.find((o) => o.id === input.pesananId);
    if (!order) throw Errors.notFound("Pesanan tidak ditemukan.");
    if (order.versi !== input.expectedVersi) {
      throw Errors.versionConflict(input.expectedVersi, order.versi);
    }

    order.status = input.keStatus;
    order.versi += 1;

    if (input.shipmentId !== undefined) {
      const ship = this.shipments.find((s) => s.id === input.shipmentId);
      if (ship) {
        ship.status = input.keStatus;
        ship.pesananStatus = input.keStatus;
        ship.pesananVersi = order.versi;
        if (input.setPickupAt) ship.pickupAt = input.setPickupAt;
        if (input.setSelesaiAt) ship.selesaiAt = input.setSelesaiAt;
      }
    }

    const logId = this.nextLogId++;
    this.statusLogs.push({
      id: logId,
      pesananId: order.id,
      dariStatus: input.dariStatus,
      keStatus: input.keStatus,
      sumber: input.sumber,
      alasan: input.alasan,
      waktu: input.now,
    });

    return { versiBaru: order.versi, statusLogId: logId };
  }

  async getTrackingHistoryByResi(resi: string) {
    const s = await this.findShipmentByResi(resi);
    if (!s) return null;
    return {
      resi: s.resi,
      ekspedisiNama: s.ekspedisiNama,
      statusSaatIni: s.pesananStatus,
      riwayat: this.statusLogs
        .filter((l) => l.pesananId === s.pesananId)
        .map((l) => ({ status: l.keStatus, waktu: l.waktu, sumber: l.sumber })),
    };
  }

  async writeAudit(entry: { aksi: string; ref: string }): Promise<void> {
    this.audits.push({ aksi: entry.aksi, ref: entry.ref });
  }
}

function createHarness() {
  const repo = new InMemoryFulfillmentRepository();
  const inventory = new StubInventoryAdapter();
  const now = new Date("2026-12-07T08:00:00.000Z");

  repo.orders = [
    // Pesanan 1: normal siap dikirim
    {
      id: 88231,
      tokoId: 10,
      status: "diproses_admin",
      batasKirim: new Date("2026-12-08T08:00:00.000Z"),
      versi: 1,
      hasOpenReview: false,
      items: [{ itemId: 101, qty: 2 }],
    },
    // Pesanan 2: Instant/Sameday lewat batas 3 jam (UAT-06)
    {
      id: 88240,
      tokoId: 10,
      status: "diproses_admin",
      batasKirim: new Date("2026-12-07T05:00:00.000Z"),
      versi: 1,
      hasOpenReview: false,
      items: [{ itemId: 102, qty: 1 }],
    },
    // Pesanan 3: tertahan di antrean tinjauan (UAT-07)
    {
      id: 88244,
      tokoId: 10,
      status: "diproses_admin",
      batasKirim: new Date("2026-12-08T08:00:00.000Z"),
      versi: 1,
      hasOpenReview: true,
      items: [{ itemId: null, qty: 1 }],
    },
  ];

  const service = new FulfillmentService(repo, inventory, { now: () => now });

  const fulfillmentStaff: AuthenticatedActor = {
    penggunaId: 2,
    login: "ilham@agf.id",
    nama: "Mas Ilham",
    peran: ["fulfillment"],
    tokoScope: [10],
  };

  const owner: AuthenticatedActor = {
    penggunaId: 1,
    login: "wimar@agf.id",
    nama: "Kak Wimar",
    peran: ["owner"],
    tokoScope: null,
  };

  return { repo, inventory, service, fulfillmentStaff, owner };
}

describe("shipping-fulfillment · FulfillmentService", () => {
  it("UAT-06 & UAT-07 · atur pengiriman massal (2 berhasil, 1 tertahan gagal) dan mencatat keterlambatan di status_log", async () => {
    const { service, repo, fulfillmentStaff } = createHarness();

    const res = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [88231, 88240, 88244],
      ekspedisiKode: "GOSEND_SAMEDAY",
    });

    expect(res.ringkasan).toEqual({ berhasil: 2, gagal: 1 });
    expect(res.hasil[0]!.status).toBe("berhasil");
    expect(res.hasil[0]!.resi?.startsWith(RESI_QR_PREFIX)).toBe(true);
    expect(res.hasil[1]!.status).toBe("berhasil");
    expect(res.hasil[2]!.status).toBe("gagal");
    expect(res.hasil[2]!.error?.code).toBe("REVIEW_PENDING");

    // Pesanan gagal tidak berubah status
    expect(repo.orders.find((o) => o.id === 88244)?.status).toBe("diproses_admin");

    // UAT-06: Keterlambatan 3 jam pada 88240 tercatat di status_log.alasan
    const lateLog = repo.statusLogs.find((l) => l.pesananId === 88240);
    expect(lateLog?.alasan).toContain("lewat batas kirim 3 jam");
  });

  it("UAT-08 & UAT-09 · scan QR resi idempoten dan menolak QR batch produksi (422 WRONG_CODE_TYPE)", async () => {
    const { service, repo, fulfillmentStaff } = createHarness();

    // UAT-09: QR batch produksi harus ditolak 422 WRONG_CODE_TYPE
    await expect(
      service.scanResiQr(fulfillmentStaff, { kode: `${BATCH_QR_PREFIX}20261207-01` }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: "WRONG_CODE_TYPE",
    });

    const assigned = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [88231],
      ekspedisiKode: "SPX_STANDARD",
    });
    const resi = assigned.hasil[0]!.resi!;

    // Scan pertama: menunggu_diresi → sudah_diresi
    const scan1 = await service.scanResiQr(fulfillmentStaff, {
      kode: resi,
      lokasi: "meja_packing_1",
    });
    expect(scan1).toEqual({
      pesanan_id: 88231,
      status_sebelum: "menunggu_diresi",
      status_sesudah: "sudah_diresi",
      perubahan: true,
    });
    const logsAfterFirstScan = repo.statusLogs.filter((l) => l.pesananId === 88231).length;

    // UAT-08: Scan kedua bersifat idempoten (perubahan = false, tidak tambah log baru)
    const scan2 = await service.scanResiQr(fulfillmentStaff, { kode: resi });
    expect(scan2).toEqual({
      pesanan_id: 88231,
      status_sebelum: "sudah_diresi",
      status_sesudah: "sudah_diresi",
      perubahan: false,
    });
    expect(repo.statusLogs.filter((l) => l.pesananId === 88231).length).toBe(
      logsAfterFirstScan,
    );
  });

  it("alur penuh: Diproses Admin → Menunggu Diresi → Sudah Diresi → Menunggu Pickup → Dikirim (mutasi stok 1x) → Selesai + Lacak Paket", async () => {
    const { service, repo, inventory, fulfillmentStaff } = createHarness();

    // 1. Atur pengiriman
    const assigned = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [88231],
      ekspedisiKode: "SPX_STANDARD",
    });
    const resi = assigned.hasil[0]!.resi!;
    const shipment = repo.shipments.find((s) => s.resi === resi)!;

    // 2. Scan QR resi
    await service.scanResiQr(fulfillmentStaff, { kode: resi });

    // 3. Konfirmasi packing
    const packed = await service.confirmPacking(fulfillmentStaff, shipment.id);
    expect(packed.status).toBe("menunggu_pickup");

    // 4. Konfirmasi pickup kurir → Dikirim + mutasi stok keluar tepat sekali
    const picked = await service.confirmPickups(fulfillmentStaff, {
      pesananIds: [88231],
    });
    expect(picked.berhasil[0]!.mutasi_stok_tercatat).toBe(true);
    expect(inventory.hasRecordedOutbound(88231)).toBe(true);

    // 5. Konfirmasi selesai
    const orderBeforeDone = repo.orders.find((o) => o.id === 88231)!;
    const completed = await service.changeOrderStatus(fulfillmentStaff, {
      orderId: 88231,
      keStatus: "selesai",
      alasan: "Paket diterima pelanggan",
      versi: orderBeforeDone.versi,
      sumber: "simulator",
    });
    expect(completed.ke_status).toBe("selesai");

    // 6. Lacak paket berdasarkan resi
    const tracking = await service.trackByResi(resi);
    expect(tracking.status_saat_ini).toBe("selesai");
    expect(tracking.riwayat.map((r) => r.status)).toEqual([
      "menunggu_diresi",
      "sudah_diresi",
      "menunggu_pickup",
      "dikirim",
      "selesai",
    ]);
  });

  it("perubahan status mundur hanya boleh oleh Owner dan menerapkan optimistic lock versi (409)", async () => {
    const { service, repo, fulfillmentStaff, owner } = createHarness();

    const assigned = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [88231],
      ekspedisiKode: "SPX_STANDARD",
    });
    await service.scanResiQr(fulfillmentStaff, { kode: assigned.hasil[0]!.resi! });
    const currentVersi = repo.orders.find((o) => o.id === 88231)!.versi;

    // Non-Owner ditolak 403 FORBIDDEN_ROLE
    await expect(
      service.changeOrderStatus(fulfillmentStaff, {
        orderId: 88231,
        keStatus: "menunggu_diresi",
        alasan: "Resi salah cetak",
        versi: currentVersi,
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN_ROLE" });

    // Owner dengan versi usang ditolak 409 VERSION_CONFLICT
    await expect(
      service.changeOrderStatus(owner, {
        orderId: 88231,
        keStatus: "menunggu_diresi",
        alasan: "Resi salah cetak",
        versi: currentVersi - 1,
      }),
    ).rejects.toMatchObject({ statusCode: 409, code: "VERSION_CONFLICT" });

    // Owner dengan versi benar berhasil mundur ke menunggu_diresi
    const reverted = await service.changeOrderStatus(owner, {
      orderId: 88231,
      keStatus: "menunggu_diresi",
      alasan: "Resi salah cetak, perlu dicetak ulang.",
      versi: currentVersi,
    });
    expect(reverted.dari_status).toBe("sudah_diresi");
    expect(reverted.ke_status).toBe("menunggu_diresi");
    expect(reverted.versi_baru).toBe(currentVersi + 1);
  });

  it("logika ekspedisi: menolak SPX pada pesanan TikTok/Tokopedia, menolak downgrade Sameday ke Reguler, dan mendukung SESUAI_PESANAN", async () => {
    const { service, repo, fulfillmentStaff } = createHarness();
    // Tambah pesanan TikTok Sameday & Tokopedia JNE
    repo.ekspedisiList.push({
      id: 3,
      kode: "JNT_EXPRESS",
      nama: "J&T Express",
      jenis: "reguler",
      aktif: true,
    });
    repo.orders.push(
      {
        id: 99001,
        tokoId: 10,
        kanal: "tiktok",
        ekspedisiDiminta: "GoSend Same Day",
        status: "diproses_admin",
        batasKirim: new Date("2026-12-08T08:00:00.000Z"),
        versi: 1,
        hasOpenReview: false,
        items: [{ itemId: 101, qty: 1 }],
      },
      {
        id: 99002,
        tokoId: 10,
        kanal: "tokopedia",
        ekspedisiDiminta: "J&T Express",
        status: "diproses_admin",
        batasKirim: new Date("2026-12-08T08:00:00.000Z"),
        versi: 1,
        hasOpenReview: false,
        items: [{ itemId: 101, qty: 1 }],
      },
    );

    // 1. Mencoba memaksa SPX_STANDARD pada pesanan TikTok & Tokopedia → ditolak EKSPEDISI_KANAL_MISMATCH
    const spxOnNonShopee = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [99001, 99002],
      ekspedisiKode: "SPX_STANDARD",
    });
    expect(spxOnNonShopee.ringkasan).toEqual({ berhasil: 0, gagal: 2 });
    expect(spxOnNonShopee.hasil[0]!.error?.code).toBe("EKSPEDISI_KANAL_MISMATCH");

    // 2. Mencoba menurunkan GoSend Same Day ke JNT_EXPRESS (Reguler) → ditolak SLA_DOWNGRADE_FORBIDDEN
    const downgrade = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [99001],
      ekspedisiKode: "JNT_EXPRESS",
    });
    expect(downgrade.ringkasan).toEqual({ berhasil: 0, gagal: 1 });
    expect(downgrade.hasil[0]!.error?.code).toBe("SLA_DOWNGRADE_FORBIDDEN");

    // 3. Mode default SESUAI_PESANAN (diatur Marketplace) berhasil untuk campuran GoSend + J&T!
    const byMarketplace = await service.assignShipments(fulfillmentStaff, {
      pesananIds: [99001, 99002],
      ekspedisiKode: "SESUAI_PESANAN",
    });
    expect(byMarketplace.ringkasan).toEqual({ berhasil: 2, gagal: 0 });
    expect(byMarketplace.hasil[0]!.resi).toContain("AGF-RSI-GSD-");
    expect(byMarketplace.hasil[1]!.resi).toContain("AGF-RSI-JNTE-");
  });
});
