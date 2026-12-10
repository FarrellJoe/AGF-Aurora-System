import {
  assertHasRole,
  assertTokoAccess,
  isTokoInScope,
} from "@/modules/auth-access/domain/policies";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import {
  canOwnerRevertStatus,
  canTransitionForward,
  type StatusPesanan,
} from "@/modules/channel-ingest/domain/order-status";
import type { InventoryOutboundPort } from "@/modules/inventory/domain/ports";
import { AppError, Errors } from "@/shared/errors/app-error";
import {
  normalizeEkspedisiKode,
  validateEkspedisiForOrder,
} from "../domain/ekspedisi-rules";
import type { FulfillmentRepository } from "../domain/ports";
import { generateTestResi, validateQrResiCode } from "../domain/resi";
import type {
  AssignShipmentItemResult,
  AssignShipmentsResult,
  ScanResiResult,
  TrackPackageResult,
} from "../domain/types";

export class FulfillmentService {
  constructor(
    private readonly repo: FulfillmentRepository,
    private readonly inventoryOutbound: InventoryOutboundPort,
    private readonly clock: { now: () => Date } = { now: () => new Date() },
  ) {}

  /**
   * POST /shipments/assign (PRD 12.2.5, FR-5.1, FR-5.2, UAT-06, UAT-07).
   * Non-atomik secara keseluruhan: tiap pesanan diproses dalam transaksi tersendiri.
   */
  async assignShipments(
    actor: AuthenticatedActor,
    input: { pesananIds: number[]; ekspedisiKode: string },
  ): Promise<AssignShipmentsResult> {
    assertHasRole(actor, ["owner", "fulfillment"]);

    const useOrderRequested = input.ekspedisiKode.trim().toUpperCase() === "SESUAI_PESANAN";
    const defaultEksp = useOrderRequested
      ? null
      : await this.repo.findActiveEkspedisiByKode(input.ekspedisiKode);

    if (!useOrderRequested && !defaultEksp) {
      throw Errors.validationFailed("Data tidak valid.", [
        { field: "ekspedisi_kode", issue: "Ekspedisi tidak aktif atau tidak ditemukan." },
      ]);
    }

    const now = this.clock.now();
    const hasil: AssignShipmentItemResult[] = [];
    let berhasil = 0;
    let gagal = 0;

    for (const pesananId of input.pesananIds) {
      const order = await this.repo.findOrderForFulfillment(pesananId);
      if (!order || !isTokoInScope(actor, order.tokoId)) {
        gagal += 1;
        hasil.push({
          pesanan_id: pesananId,
          status: "gagal",
          error: { code: "NOT_FOUND", message: "Pesanan tidak ditemukan dalam cakupan Anda." },
        });
        continue;
      }

      if (order.hasOpenReview) {
        gagal += 1;
        hasil.push({
          pesanan_id: pesananId,
          status: "gagal",
          error: {
            code: "REVIEW_PENDING",
            message: "Pesanan memiliki baris tinjauan terbuka.",
          },
        });
        continue;
      }

      if (order.status !== "diproses_admin") {
        gagal += 1;
        hasil.push({
          pesanan_id: pesananId,
          status: "gagal",
          error: {
            code: "INVALID_TRANSITION",
            message: `Pesanan berstatus '${order.status}' tidak dapat diatur pengirimannya.`,
          },
        });
        continue;
      }

      // Tentukan ekspedisi efektif: ikuti pilihan marketplace (SESUAI_PESANAN) atau validasi override internal
      const resolvedKode = useOrderRequested
        ? normalizeEkspedisiKode(order.ekspedisiDiminta)
        : defaultEksp!.kode;

      if (!resolvedKode) {
        gagal += 1;
        hasil.push({
          pesanan_id: order.id,
          status: "gagal",
          error: {
            code: "EKSPEDISI_NOT_FOUND",
            message: "Pesanan belum memiliki ekspedisi yang dikenali dari marketplace.",
          },
        });
        continue;
      }

      const eksp = useOrderRequested
        ? await this.repo.findActiveEkspedisiByKode(resolvedKode)
        : defaultEksp;

      if (!eksp) {
        gagal += 1;
        hasil.push({
          pesanan_id: order.id,
          status: "gagal",
          error: {
            code: "EKSPEDISI_NOT_FOUND",
            message: `Ekspedisi '${resolvedKode}' tidak aktif di master ekspedisi.`,
          },
        });
        continue;
      }

      if (order.kanal) {
        const validation = validateEkspedisiForOrder({
          kanal: order.kanal,
          ekspedisiDiminta: order.ekspedisiDiminta ?? null,
          ekspedisiDipilihKode: eksp.kode,
        });
        if (!validation.valid) {
          gagal += 1;
          hasil.push({
            pesanan_id: order.id,
            status: "gagal",
            error: {
              code: validation.code ?? "VALIDATION_FAILED",
              message: validation.message ?? "Ekspedisi tidak sesuai aturan kanal/SLA.",
            },
          });
          continue;
        }
      }

      const sumberEkspedisi = useOrderRequested ? "Marketplace" : "Internal (Admin)";
      const lateHours =
        order.batasKirim && order.batasKirim.getTime() < now.getTime()
          ? Math.max(1, Math.floor((now.getTime() - order.batasKirim.getTime()) / 3600_000))
          : null;

      const alasan =
        lateHours !== null
          ? `Atur pengiriman (${eksp.nama} · diatur ${sumberEkspedisi}) — lewat batas kirim ${lateHours} jam`
          : `Atur pengiriman (${eksp.nama} · diatur ${sumberEkspedisi})`;

      const resi = generateTestResi(eksp.kode);
      try {
        await this.repo.assignSingleOrderTransaction({
          pesananId: order.id,
          ekspedisiId: eksp.id,
          resi,
          expectedVersi: order.versi,
          pelakuId: actor.penggunaId,
          alasan,
          now,
        });

        await this.repo.writeAudit({
          pelakuId: actor.penggunaId,
          aksi: "shipment.assign",
          ref: `pesanan:${order.id}`,
          perubahan: {
            ekspedisi: eksp.kode,
            diatur_oleh: useOrderRequested ? "marketplace" : "internal",
            resi,
            terlambat_jam: lateHours,
          },
          waktu: now,
        });

        berhasil += 1;
        hasil.push({
          pesanan_id: order.id,
          status: "berhasil",
          status_baru: "menunggu_diresi",
          resi,
        });
      } catch (err) {
        gagal += 1;
        const appErr = err instanceof AppError ? err : null;
        hasil.push({
          pesanan_id: order.id,
          status: "gagal",
          error: {
            code: appErr?.code ?? "INTERNAL_ERROR",
            message: appErr?.message ?? "Gagal mengatur pengiriman.",
          },
        });
      }
    }

    return { ringkasan: { berhasil, gagal }, hasil };
  }

  /**
   * POST /shipments/scan (PRD 12.2.6, FR-5.4, UAT-08, UAT-09).
   * Menerima QR resi (menolak QR batch dengan 422 WRONG_CODE_TYPE) dan bersifat idempoten.
   */
  async scanResiQr(
    actor: AuthenticatedActor,
    input: { kode: string; lokasi?: string; scannedAt?: string },
  ): Promise<ScanResiResult> {
    assertHasRole(actor, ["owner", "fulfillment"]);

    const normalizedResi = validateQrResiCode(input.kode);
    const shipment = await this.repo.findShipmentByResi(normalizedResi);
    if (!shipment) {
      throw Errors.notFound("Resi tidak ditemukan.");
    }
    assertTokoAccess(actor, shipment.tokoId, "not_found");

    // Idempoten (UAT-08): bila sudah diresi (atau lebih lanjut), tidak mengubah status & tidak menambah status_log
    if (shipment.pesananStatus === "sudah_diresi") {
      return {
        pesanan_id: shipment.pesananId,
        status_sebelum: "sudah_diresi",
        status_sesudah: "sudah_diresi",
        perubahan: false,
      };
    }

    if (shipment.pesananStatus !== "menunggu_diresi") {
      throw new AppError(
        422,
        "INVALID_TRANSITION",
        `Resi pada pesanan berstatus '${shipment.pesananStatus}' tidak dapat dipindai.`,
      );
    }

    const now = this.clock.now();
    await this.repo.transitionOrderAndShipmentTransaction({
      pesananId: shipment.pesananId,
      shipmentId: shipment.id,
      dariStatus: "menunggu_diresi",
      keStatus: "sudah_diresi",
      expectedVersi: shipment.pesananVersi,
      pelakuId: actor.penggunaId,
      sumber: "staf",
      alasan: input.lokasi ? `Scan QR resi di ${input.lokasi}` : "Scan QR resi",
      now,
    });

    await this.repo.writeAudit({
      pelakuId: actor.penggunaId,
      aksi: "shipment.scan",
      ref: `pesanan:${shipment.pesananId}`,
      perubahan: { resi: normalizedResi, lokasi: input.lokasi ?? null },
      waktu: now,
    });

    return {
      pesanan_id: shipment.pesananId,
      status_sebelum: "menunggu_diresi",
      status_sesudah: "sudah_diresi",
      perubahan: true,
    };
  }

  /**
   * POST /shipments/{shipment_id}/packing (FR-5.5).
   * Sudah Diresi → Menunggu Pickup.
   */
  async confirmPacking(
    actor: AuthenticatedActor,
    shipmentId: number,
  ): Promise<{ shipment_id: number; pesanan_id: number; status: StatusPesanan }> {
    assertHasRole(actor, ["owner", "fulfillment"]);

    const shipment = await this.repo.findShipmentById(shipmentId);
    if (!shipment) {
      throw Errors.notFound("Pengiriman tidak ditemukan.");
    }
    assertTokoAccess(actor, shipment.tokoId, "not_found");

    if (shipment.pesananStatus !== "sudah_diresi") {
      throw new AppError(
        422,
        "INVALID_TRANSITION",
        `Packing hanya berlaku untuk status 'sudah_diresi', saat ini '${shipment.pesananStatus}'.`,
      );
    }

    const now = this.clock.now();
    await this.repo.transitionOrderAndShipmentTransaction({
      pesananId: shipment.pesananId,
      shipmentId: shipment.id,
      dariStatus: "sudah_diresi",
      keStatus: "menunggu_pickup",
      expectedVersi: shipment.pesananVersi,
      pelakuId: actor.penggunaId,
      sumber: "staf",
      alasan: "Packing selesai",
      now,
    });

    return {
      shipment_id: shipment.id,
      pesanan_id: shipment.pesananId,
      status: "menunggu_pickup",
    };
  }

  /**
   * POST /shipments/pickups (FR-5.6 & UC-18C).
   * Menunggu Pickup → Dikirim, mencatat mutasi stok keluar tepat sekali per pesanan.
   */
  async confirmPickups(
    actor: AuthenticatedActor,
    input: { pesananIds: number[]; catatan?: string },
  ): Promise<{
    berhasil: Array<{ pesanan_id: number; resi: string; mutasi_stok_tercatat: boolean }>;
  }> {
    assertHasRole(actor, ["owner", "fulfillment"]);

    const now = this.clock.now();
    const berhasil: Array<{
      pesanan_id: number;
      resi: string;
      mutasi_stok_tercatat: boolean;
    }> = [];

    for (const pesananId of input.pesananIds) {
      const shipment = await this.repo.findShipmentByPesananId(pesananId);
      if (!shipment) {
        throw Errors.notFound(`Pengiriman untuk pesanan #${pesananId} tidak ditemukan.`);
      }
      assertTokoAccess(actor, shipment.tokoId, "not_found");

      if (shipment.pesananStatus !== "menunggu_pickup") {
        throw new AppError(
          422,
          "INVALID_TRANSITION",
          `Pesanan #${pesananId} berstatus '${shipment.pesananStatus}', bukan 'menunggu_pickup'.`,
        );
      }

      await this.repo.transitionOrderAndShipmentTransaction({
        pesananId: shipment.pesananId,
        shipmentId: shipment.id,
        dariStatus: "menunggu_pickup",
        keStatus: "dikirim",
        expectedVersi: shipment.pesananVersi,
        pelakuId: actor.penggunaId,
        sumber: "staf",
        alasan: input.catatan ?? "Serah kurir (pickup dikonfirmasi)",
        setPickupAt: now,
        now,
      });

      const validItems = shipment.items
        .filter((it): it is { itemId: number; qty: number } => it.itemId !== null)
        .map((it) => ({ itemId: it.itemId, qty: it.qty }));

      const outbound = await this.inventoryOutbound.recordPickupOutboundOnce({
        pesananId: shipment.pesananId,
        resi: shipment.resi,
        items: validItems,
        waktu: now,
      });

      await this.repo.writeAudit({
        pelakuId: actor.penggunaId,
        aksi: "shipment.pickup_confirmed",
        ref: `pesanan:${shipment.pesananId}`,
        perubahan: {
          resi: shipment.resi,
          mutasi_stok_tercatat: outbound.recorded,
        },
        waktu: now,
      });

      berhasil.push({
        pesanan_id: shipment.pesananId,
        resi: shipment.resi,
        mutasi_stok_tercatat: outbound.recorded,
      });
    }

    return { berhasil };
  }

  /**
   * POST /orders/{order_id}/status-changes (PRD 12.2.7, FR-5.7, UAT-12).
   * - Transisi maju (mis. dikirim → selesai): Owner atau Fulfillment.
   * - Transisi mundur (mis. sudah_diresi → menunggu_diresi): HANYA Owner dengan alasan tertulis.
   * - Memakai optimistic locking `versi` (409 VERSION_CONFLICT).
   */
  async changeOrderStatus(
    actor: AuthenticatedActor,
    input: {
      orderId: number;
      keStatus: StatusPesanan;
      alasan: string;
      versi: number;
      sumber?: "staf" | "simulator" | "sistem";
    },
  ): Promise<{
    pesanan_id: number;
    dari_status: StatusPesanan;
    ke_status: StatusPesanan;
    versi_baru: number;
    status_log_id: number;
  }> {
    const order = await this.repo.findOrderForFulfillment(input.orderId);
    if (!order) {
      throw Errors.notFound("Pesanan tidak ditemukan.");
    }
    assertTokoAccess(actor, order.tokoId, "not_found");

    const dariStatus = order.status;
    const isForward = canTransitionForward(dariStatus, input.keStatus);
    const isRevert = canOwnerRevertStatus(dariStatus, input.keStatus);

    if (isForward) {
      assertHasRole(actor, ["owner", "fulfillment"]);
    } else if (isRevert) {
      if (!actor.peran.includes("owner")) {
        throw Errors.forbiddenRole(
          "Perubahan status mundur hanya dapat dilakukan oleh Owner.",
        );
      }
      if (!input.alasan || input.alasan.trim().length < 3) {
        throw Errors.validationFailed(
          "Alasan tertulis wajib diisi untuk perubahan status mundur.",
          [{ field: "alasan", issue: "Minimal 3 karakter." }],
        );
      }
    } else {
      throw new AppError(
        422,
        "INVALID_TRANSITION",
        `Transisi status dari '${dariStatus}' ke '${input.keStatus}' tidak diizinkan.`,
      );
    }

    const shipment = await this.repo.findShipmentByPesananId(order.id);
    const now = this.clock.now();

    const { versiBaru, statusLogId } =
      await this.repo.transitionOrderAndShipmentTransaction({
        pesananId: order.id,
        shipmentId: shipment?.id,
        dariStatus,
        keStatus: input.keStatus,
        expectedVersi: input.versi,
        pelakuId: actor.penggunaId,
        sumber: input.sumber ?? "staf",
        alasan: input.alasan.trim() || null,
        setSelesaiAt: input.keStatus === "selesai" ? now : undefined,
        now,
      });

    await this.repo.writeAudit({
      pelakuId: actor.penggunaId,
      aksi: isRevert ? "order.status_revert" : "order.status_change",
      ref: `pesanan:${order.id}`,
      perubahan: {
        dari: dariStatus,
        ke: input.keStatus,
        alasan: input.alasan.trim(),
        versi_baru: versiBaru,
      },
      waktu: now,
    });

    return {
      pesanan_id: order.id,
      dari_status: dariStatus,
      ke_status: input.keStatus,
      versi_baru: versiBaru,
      status_log_id: statusLogId,
    };
  }

  /**
   * GET /shipments/track/{resi} (PRD 12.2.9, FR-5.8).
   */
  async trackByResi(resi: string): Promise<TrackPackageResult> {
    const trimmed = resi.trim().toUpperCase();
    const data = await this.repo.getTrackingHistoryByResi(trimmed);
    if (!data) {
      throw Errors.notFound("Nomor resi tidak ditemukan.");
    }

    return {
      resi: data.resi,
      ekspedisi: data.ekspedisiNama,
      status_saat_ini: data.statusSaatIni,
      riwayat: data.riwayat.map((r) => ({
        status: r.status,
        waktu: r.waktu.toISOString(),
        sumber: r.sumber,
      })),
    };
  }
}
