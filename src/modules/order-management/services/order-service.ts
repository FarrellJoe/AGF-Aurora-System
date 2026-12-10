import {
  assertHasRole,
  assertTokoAccess,
  canDecryptRecipientPii,
} from "@/modules/auth-access/domain/policies";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import { Errors } from "@/shared/errors/app-error";
import { maskAddress, maskNama, maskPhone } from "@/shared/security/encryption";
import { decodeOrderCursor, encodeOrderCursor } from "../domain/cursor";
import type {
  OrderRepository,
  PiiDecryptorPort,
  RawOrderRecord,
} from "../domain/ports";
import {
  STATUS_LABELS,
  SUMMARY_STAGES,
  type OrderCardDto,
  type OrderDetailDto,
  type OrderListFilter,
  type OrderSummaryDto,
} from "../domain/types";

const SUMMARY_CACHE_TTL_MS = 15_000; // NFR-10: 15 detik

interface SummaryCacheEntry {
  expiresAtMs: number;
  data: OrderSummaryDto;
}

export class OrderService {
  private readonly summaryCache = new Map<string, SummaryCacheEntry>();

  constructor(
    private readonly repo: OrderRepository,
    private readonly decryptor: PiiDecryptorPort,
    private readonly clock: { now: () => Date } = { now: () => new Date() },
  ) {}

  async listOrders(
    actor: AuthenticatedActor,
    filter: OrderListFilter,
  ): Promise<{ data: OrderCardDto[]; next_cursor: string | null; limit: number }> {
    assertHasRole(actor, [
      "owner",
      "sales_admin",
      "fulfillment",
      "warehouse",
      "demo_tester",
    ]);

    const limit = Math.min(100, Math.max(1, filter.limit || 50));
    const cursor = filter.cursor ? decodeOrderCursor(filter.cursor) : undefined;
    const now = this.clock.now();
    const isOnlyDemoTester =
      actor.peran.length > 0 && actor.peran.every((r) => r === "demo_tester");

    // Pencarian nama pembeli (blind index) hanya aktif jika peran berhak melihat data penerima (FR-4.4)
    const blindIndexTokens =
      filter.q && canDecryptRecipientPii(actor)
        ? this.decryptor.computeBlindIndexTokens(filter.q)
        : undefined;

    const { rows, hasMore } = await this.repo.listOrders({
      tokoIds: actor.tokoScope,
      onlyModeUji: isOnlyDemoTester,
      status: filter.status,
      kanal: filter.kanal,
      tokoKode: filter.tokoKode,
      ekspedisi: filter.ekspedisi,
      batas: filter.batas,
      q: filter.q,
      blindIndexTokens,
      cursor,
      limit,
      now,
    });

    const data = rows.map((row) => this.toOrderCardDto(row, now, false));
    const lastRow = rows[rows.length - 1];
    const nextCursor =
      hasMore && lastRow && lastRow.batasKirim
        ? encodeOrderCursor({ batasKirim: lastRow.batasKirim, id: lastRow.id })
        : null;

    return { data, next_cursor: nextCursor, limit };
  }

  async getSummary(
    actor: AuthenticatedActor,
    kanal?: string[],
  ): Promise<OrderSummaryDto> {
    assertHasRole(actor, [
      "owner",
      "sales_admin",
      "fulfillment",
      "warehouse",
      "demo_tester",
    ]);

    const now = this.clock.now();
    const isOnlyDemoTester =
      actor.peran.length > 0 && actor.peran.every((r) => r === "demo_tester");

    const cacheKey = JSON.stringify({
      scope: actor.tokoScope,
      uji: isOnlyDemoTester,
      kanal: kanal ? [...kanal].sort() : null,
    });

    const cached = this.summaryCache.get(cacheKey);
    if (cached && cached.expiresAtMs > now.getTime()) {
      return cached.data;
    }

    const counts = await this.repo.getSummaryCounts({
      tokoIds: actor.tokoScope,
      onlyModeUji: isOnlyDemoTester,
      kanal,
      now,
    });

    const summary: OrderSummaryDto = {
      tahap: SUMMARY_STAGES.map((stage) => ({
        kode: stage.kode,
        label: stage.label,
        keterangan: stage.keterangan,
        jumlah: counts.byStatus[stage.kode] ?? 0,
      })),
      belum_dibayar: counts.byStatus["belum_dibayar"] ?? 0,
      terlambat: counts.terlambat,
      dibuat_pada: now.toISOString(),
      cache_detik: 15,
    };

    this.summaryCache.set(cacheKey, {
      expiresAtMs: now.getTime() + SUMMARY_CACHE_TTL_MS,
      data: summary,
    });

    return summary;
  }

  async getOrderDetail(
    actor: AuthenticatedActor,
    orderId: number,
    options?: { revealPii?: boolean },
  ): Promise<OrderDetailDto> {
    assertHasRole(actor, [
      "owner",
      "sales_admin",
      "fulfillment",
      "warehouse",
      "demo_tester",
    ]);

    const record = await this.repo.findOrderDetailById(orderId);
    if (!record) {
      throw Errors.notFound("Pesanan tidak ditemukan.");
    }

    // UAT-10: Akses lintas toko mengembalikan 404 NOT_FOUND
    assertTokoAccess(actor, record.tokoId, "not_found");

    const isOnlyDemoTester =
      actor.peran.length > 0 && actor.peran.every((r) => r === "demo_tester");
    if (isOnlyDemoTester && !record.tokoModeUji) {
      throw Errors.notFound("Pesanan tidak ditemukan dalam cakupan mode uji Anda.");
    }

    const revealPii = options?.revealPii === true;
    if (revealPii) {
      if (!canDecryptRecipientPii(actor)) {
        throw Errors.forbiddenRole(
          "Peran Anda tidak diizinkan membuka data lengkap penerima.",
        );
      }
      // UAT-13 & NFR-04: Pembukaan data penerima wajib dicatat di audit
      await this.repo.writeAudit({
        pelakuId: actor.penggunaId,
        aksi: "order.decrypt_pii",
        ref: `pesanan:${record.id}`,
        perubahan: { peran: actor.peran, bidang: ["nama", "hp", "alamat"] },
        waktu: this.clock.now(),
      });
    }

    const now = this.clock.now();
    const baseCard = this.toOrderCardDto(record, now, revealPii);

    return {
      ...baseCard,
      pii_terbuka: revealPii,
      status_log: record.statusLog.map((l) => ({
        id: l.id,
        dari_status: l.dariStatus,
        ke_status: l.keStatus,
        sumber: l.sumber,
        alasan: l.alasan,
        waktu: l.waktu.toISOString(),
      })),
      catatan: record.catatan.map((c) => ({
        id: c.id,
        penulis_nama: c.penulisNama,
        isi: c.isi,
        dibuat_at: c.dibuatAt.toISOString(),
      })),
    };
  }

  async addNote(
    actor: AuthenticatedActor,
    orderId: number,
    isiInput: string,
  ): Promise<{ id: number; pesanan_id: number; isi: string; dibuat_at: string }> {
    assertHasRole(actor, ["owner", "sales_admin", "fulfillment"]);

    const isi = isiInput.trim();
    if (isi.length === 0 || isi.length > 500) {
      throw Errors.validationFailed("Catatan tim harus 1 sampai 500 karakter.", [
        { field: "isi", issue: "Panjang catatan harus 1..500 karakter." },
      ]);
    }

    const record = await this.repo.findOrderDetailById(orderId);
    if (!record) {
      throw Errors.notFound("Pesanan tidak ditemukan.");
    }
    assertTokoAccess(actor, record.tokoId, "not_found");

    const now = this.clock.now();
    const created = await this.repo.addNote({
      pesananId: orderId,
      penulisId: actor.penggunaId,
      isi,
      now,
    });

    await this.repo.writeAudit({
      pelakuId: actor.penggunaId,
      aksi: "order.add_note",
      ref: `pesanan:${orderId}`,
      perubahan: { catatan_id: created.id, panjang: isi.length },
      waktu: now,
    });

    return {
      id: created.id,
      pesanan_id: orderId,
      isi,
      dibuat_at: created.dibuatAt.toISOString(),
    };
  }

  async createReturnTicket(
    actor: AuthenticatedActor,
    input: { pesananId: number; alasan: string; versi: number },
  ): Promise<{
    tiket_id: number;
    pesanan_id: number;
    status: "retur";
    versi_baru: number;
  }> {
    assertHasRole(actor, ["owner", "sales_admin"]);

    const record = await this.repo.findOrderDetailById(input.pesananId);
    if (!record) {
      throw Errors.notFound("Pesanan tidak ditemukan.");
    }
    assertTokoAccess(actor, record.tokoId, "not_found");

    if (record.status !== "dikirim") {
      throw Errors.validationFailed(
        `Retur hanya dapat diajukan untuk pesanan berstatus 'dikirim', saat ini '${record.status}'.`,
      );
    }

    if (!this.repo.createReturnTicketTransaction) {
      throw new Error("Repository tidak mendukung pembuatan tiket retur.");
    }

    const now = this.clock.now();
    const { ticketId, versiBaru } = await this.repo.createReturnTicketTransaction({
      pesananId: input.pesananId,
      alasan: input.alasan.trim(),
      pelakuId: actor.penggunaId,
      expectedVersi: input.versi,
      now,
    });

    await this.repo.writeAudit({
      pelakuId: actor.penggunaId,
      aksi: "order.return_created",
      ref: `pesanan:${input.pesananId}`,
      perubahan: { tiket_id: ticketId, alasan: input.alasan.trim() },
      waktu: now,
    });

    return {
      tiket_id: ticketId,
      pesanan_id: input.pesananId,
      status: "retur",
      versi_baru: versiBaru,
    };
  }

  private toOrderCardDto(
    row: RawOrderRecord,
    now: Date,
    revealPii: boolean,
  ): OrderCardDto {
    const decryptedNama = this.decryptor.decrypt(row.namaPenerimaEnc).plaintext;
    const decryptedHp = this.decryptor.decrypt(row.hpEnc).plaintext;
    const decryptedAlamat = this.decryptor.decrypt(row.alamatEnc).plaintext;

    const terlambat =
      row.batasKirim !== null &&
      row.batasKirim.getTime() < now.getTime() &&
      !["dikirim", "selesai", "dibatalkan", "retur"].includes(row.status);

    const lewatJam =
      terlambat && row.batasKirim
        ? Math.max(1, Math.floor((now.getTime() - row.batasKirim.getTime()) / 3600_000))
        : null;

    return {
      id: row.id,
      id_asal: row.idAsal,
      kanal: row.kanal,
      toko: {
        id: row.tokoId,
        kode: row.tokoKode,
        nama: row.tokoNama,
        mode_uji: row.tokoModeUji,
      },
      status: row.status,
      status_label: STATUS_LABELS[row.status],
      batas_kirim: row.batasKirim ? row.batasKirim.toISOString() : null,
      terlambat,
      lewat_jam: lewatJam,
      versi: row.versi,
      ada_tinjauan_terbuka: row.hasOpenReview,
      catatan_tim: row.latestNote,
      pembayaran: { metode: row.metodeBayar, total: row.total },
      penerima: revealPii
        ? {
            kota: row.kota,
            nama: decryptedNama,
            hp: decryptedHp,
            alamat: decryptedAlamat,
          }
        : {
            kota: row.kota,
            nama: maskNama(decryptedNama),
            hp: maskPhone(decryptedHp),
            alamat: maskAddress(decryptedAlamat),
          },
      pengiriman: {
        ekspedisi: row.ekspedisiDiminta,
        status: row.status === "diproses_admin" ? "belum_diatur" : row.status,
        resi: null,
        diatur_oleh: "marketplace",
      },
      baris: row.baris.map((b) => ({
        id: b.id,
        listing_id_asal: b.listingIdAsal,
        sku: b.sku,
        nama: b.nama,
        qty: b.qty,
        harga: b.harga,
        status_pemetaan: b.statusPemetaan,
      })),
      waktu: {
        order: row.waktuOrder.toISOString(),
        dibayar: row.waktuBayar ? row.waktuBayar.toISOString() : null,
      },
    };
  }
}
