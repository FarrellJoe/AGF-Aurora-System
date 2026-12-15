import { randomBytes } from "node:crypto";
import {
  canAccessProductionModule,
  canPerformBatchAction,
  canViewHppAndMargin,
  getActiveAssignment,
} from "@/modules/auth-access/domain/portal-rbac";
import type { StaffSession } from "@/modules/auth-access/domain/types";
import {
  findDemoItemBrief,
  postDemoStockInboundMutation,
} from "@/modules/inventory/services/demo-inventory-service";
import { AppError, Errors } from "@/shared/errors/app-error";
import {
  BATCH_QR_PREFIX,
  applyAksi,
  computeBatchVariance,
  summarizeByTahap,
  validateAksi,
  validateNewBatch,
  type AksiBatch,
  type AksiInput,
  type BatchProduksi,
  type TahapBatch,
} from "../domain/batch";

export interface ProductionWorkspaceState {
  batches: BatchProduksi[];
  nextBatchId: number;
  nextJejakId: number;
}

export interface SanitizedBatchDto extends Omit<BatchProduksi, "hpp"> {
  hpp?: number;
  variance: {
    selisihSerahObras: number | null;
    cacatQc: number | null;
    sisaBelumDilepas: number | null;
    selisihTerimaGudang: number | null;
    totalSusut: number;
    nilaiSusutHpp?: number;
  };
}

export interface ProductionWorkspaceDto {
  mode: "demo";
  canViewHpp: boolean;
  canCreateBatch: boolean;
  batches: SanitizedBatchDto[];
  summary: Record<TahapBatch, number>;
  allowedActions: Record<AksiBatch, boolean>;
}

function daysAgo(days: number, hour = 9): string {
  const d = new Date(Date.now() - days * 86_400_000);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function makeBaseBatch(
  id: number,
  kode: string,
  art: { itemId: number; sku: string; nama: string; kategori: string; hpp: number },
  qtyRajut: number,
  mesin: string,
  waktu: string,
): BatchProduksi {
  return {
    id,
    kodeBatch: kode,
    qrToken: null,
    itemId: art.itemId,
    sku: art.sku,
    namaArtikel: art.nama,
    kategori: art.kategori,
    hpp: art.hpp,
    operatorRajut: "Akun Uji Rajut",
    mesin,
    tahap: "rajut",
    jenisJasa: "obras",
    pelaksanaLuar: null,
    idSerahObras: null,
    qtyRajut,
    qtyKirimObras: null,
    qtyKembaliObras: null,
    qtyBaik: null,
    qtyCacat: null,
    qtyDilepas: null,
    qtyDiterimaGudang: null,
    qrDicetakKali: 0,
    versi: 1,
    dilepasOlehAccountId: null,
    diterimaOlehAccountId: null,
    dibuatAt: waktu,
    diubahAt: waktu,
    jejak: [
      {
        id: id * 100,
        tahap: "rajut",
        aksi: "buat_batch",
        aktor: "Akun Uji Rajut",
        peranAktor: "operator_rajut",
        waktu,
        qty: qtyRajut,
        catatan: `Batch digital dibuat saat rajut di ${mesin}`,
      },
    ],
  };
}

type SeedStep = [AksiBatch, AksiInput, string, string, string?];

function seedChain(batch: BatchProduksi, steps: SeedStep[], startDaysAgo: number): BatchProduksi {
  let b = batch;
  steps.forEach(([aksi, input, aktor, peran, catatan], idx) => {
    b = applyAksi(b, aksi, input, {
      aktor,
      peranAktor: peran,
      waktu: daysAgo(Math.max(0, startDaysAgo - idx * 0.5), 10 + idx),
      qrToken:
        aksi === "terbitkan_qr"
          ? `${BATCH_QR_PREFIX}${(batch.id * 7919).toString(16).toUpperCase().padStart(8, "0")}`
          : undefined,
      catatan,
      jejakId: batch.id * 100 + idx + 1,
    });
    if (aksi === "lepas_ke_agf") {
      b.dilepasOlehAccountId = 9006;
    }
    if (aksi === "terima_gudang") {
      b.diterimaOlehAccountId = 9003;
    }
  });
  return b;
}

function createInitialProductionState(): ProductionWorkspaceState {
  const ART = {
    velocity: { itemId: 13, sku: "CSL-VLC", nama: "Velocity", kategori: "Casual Motif", hpp: 4700 },
    nbs: { itemId: 14, sku: "CSL-NBS", nama: "Navy Brown Stripes", kategori: "Casual Motif", hpp: 4600 },
    csm: { itemId: 1, sku: "ANK-CSM", nama: "Color Shape Mini", kategori: "Ankle Motif", hpp: 3800 },
    pinin: { itemId: 4, sku: "ANK-PNM", nama: "Pinin Mini", kategori: "Ankle Motif", hpp: 3600 },
    trueBlack: { itemId: 9, sku: "1151-AGFBL", nama: "AGF True Black", kategori: "AGF True", hpp: 4300 },
    osiris: { itemId: 19, sku: "MNC-OSR", nama: "Osiris", kategori: "Casual Motif - Monochrome", hpp: 6000 },
    wudhu: { itemId: 22, sku: "WDH-HTM", nama: "Wudhu Hitam", kategori: "Wudhu", hpp: 4500 },
    cotton: { itemId: 15, sku: "CSL-CTC", nama: "Cotton Candy", kategori: "Casual Motif", hpp: 4700 },
  };

  const fullToRelease: SeedStep[] = [
    ["kirim_obras", { qty: 24, pelaksanaLuar: "Mitra Obras A" }, "Akun Uji Rajut", "operator_rajut"],
    ["terima_obras", { qty: 23 }, "Akun Uji Finishing", "finishing", "Kembali 23 dari 24 — selisih serah -1"],
    ["terbitkan_qr", {}, "Akun Uji Finishing", "finishing", "Label QR diterbitkan sebelum oven"],
    ["mulai_oven", {}, "Akun Uji Finishing", "finishing"],
    ["catat_qc", { qtyBaik: 22, qtyCacat: 1 }, "Akun Uji QC", "qc", "1 pasang cacat jahitan ujung"],
    ["lepas_ke_agf", { qty: 22 }, "Akun Uji Finishing", "finishing", "Barang terkemas dilepas ke AGF"],
  ];

  const batches: BatchProduksi[] = [
    seedChain(
      makeBaseBatch(1, "B-0803-01", ART.velocity, 24, "Mesin Rajut #2", daysAgo(9)),
      [...fullToRelease, ["terima_gudang", { qty: 22 }, "Akun Uji Gudang AGF", "warehouse", "Diterima utuh di Rak D1"]],
      9,
    ),
    seedChain(
      makeBaseBatch(2, "B-0803-02", ART.nbs, 24, "Mesin Rajut #1", daysAgo(8)),
      fullToRelease,
      8,
    ),
    seedChain(
      makeBaseBatch(3, "B-0806-01", ART.csm, 24, "Mesin Rajut #3", daysAgo(6)),
      [
        ["kirim_obras", { qty: 24, pelaksanaLuar: "Mitra Obras B" }, "Akun Uji Rajut", "operator_rajut"],
        ["terima_obras", { qty: 24 }, "Akun Uji Finishing", "finishing"],
        ["terbitkan_qr", {}, "Akun Uji Finishing", "finishing"],
        ["mulai_oven", {}, "Akun Uji Finishing", "finishing"],
        ["catat_qc", { qtyBaik: 23, qtyCacat: 1 }, "Akun Uji QC", "qc", "1 pasang motif bergeser"],
      ],
      6,
    ),
    seedChain(
      makeBaseBatch(4, "B-0807-01", ART.pinin, 24, "Mesin Rajut #3", daysAgo(5)),
      [
        ["kirim_obras", { qty: 24, pelaksanaLuar: "Mitra Obras A" }, "Akun Uji Rajut", "operator_rajut"],
        ["terima_obras", { qty: 24 }, "Akun Uji Finishing", "finishing"],
        ["terbitkan_qr", {}, "Akun Uji Finishing", "finishing"],
        ["mulai_oven", {}, "Akun Uji Finishing", "finishing"],
      ],
      5,
    ),
    seedChain(
      makeBaseBatch(5, "B-0808-01", ART.trueBlack, 12, "Mesin Rajut #1", daysAgo(4)),
      [
        ["kirim_obras", { qty: 12, pelaksanaLuar: "Mitra Obras B" }, "Akun Uji Rajut", "operator_rajut"],
        ["terima_obras", { qty: 12 }, "Akun Uji Finishing", "finishing"],
        ["terbitkan_qr", {}, "Akun Uji Finishing", "finishing"],
      ],
      4,
    ),
    seedChain(
      makeBaseBatch(6, "B-0809-01", ART.osiris, 24, "Mesin Rajut #2", daysAgo(3)),
      [
        [
          "kirim_obras",
          { qty: 24, pelaksanaLuar: "Mitra Makloon C", jenisJasa: "makloon" },
          "Akun Uji Rajut",
          "operator_rajut",
        ],
        ["terima_obras", { qty: 22 }, "Akun Uji Finishing", "finishing", "Kembali 22 dari 24"],
      ],
      3,
    ),
    seedChain(
      makeBaseBatch(7, "B-0810-01", ART.wudhu, 24, "Mesin Rajut #4", daysAgo(2)),
      [["kirim_obras", { qty: 24, pelaksanaLuar: "Mitra Obras A" }, "Akun Uji Rajut", "operator_rajut"]],
      2,
    ),
    makeBaseBatch(8, "B-0811-01", ART.cotton, 24, "Mesin Rajut #2", daysAgo(1)),
  ];

  return { batches, nextBatchId: 9, nextJejakId: 10_000 };
}

const globalForProd = globalThis as typeof globalThis & {
  __agfDemoProductionState?: ProductionWorkspaceState;
};

function getState(): ProductionWorkspaceState {
  if (!globalForProd.__agfDemoProductionState) {
    globalForProd.__agfDemoProductionState = createInitialProductionState();
  }
  return globalForProd.__agfDemoProductionState;
}

export function resetDemoProductionState(): ProductionWorkspaceState {
  globalForProd.__agfDemoProductionState = createInitialProductionState();
  return globalForProd.__agfDemoProductionState;
}

function assertDemoMode(session: StaffSession): void {
  if (session.mode !== "demo") {
    throw new AppError(
      501,
      "LIVE_MODULE_UNAVAILABLE",
      "Backend PostgreSQL live untuk modul Produksi belum dihubungkan. Data demo tidak ditampilkan pada sesi live.",
    );
  }
}

function sanitizeBatch(batch: BatchProduksi, allowHpp: boolean): SanitizedBatchDto {
  const variance = computeBatchVariance(batch);
  const { hpp, ...rest } = batch;
  return {
    ...rest,
    ...(allowHpp ? { hpp } : {}),
    variance: {
      selisihSerahObras: variance.selisihSerahObras,
      cacatQc: variance.cacatQc,
      sisaBelumDilepas: variance.sisaBelumDilepas,
      selisihTerimaGudang: variance.selisihTerimaGudang,
      totalSusut: variance.totalSusut,
      ...(allowHpp ? { nilaiSusutHpp: variance.nilaiSusutHpp } : {}),
    },
  };
}

export function getDemoProductionWorkspace(session: StaffSession): ProductionWorkspaceDto {
  assertDemoMode(session);
  if (!canAccessProductionModule(session)) {
    throw Errors.forbiddenRole("Peran aktif Anda tidak memiliki akses ke modul Produksi & Batch QR.");
  }
  const state = getState();
  const allowHpp = canViewHppAndMargin(session);

  return {
    mode: "demo",
    canViewHpp: allowHpp,
    canCreateBatch: canPerformBatchAction(session, "buat_batch"),
    batches: state.batches.map((b) => sanitizeBatch(b, allowHpp)),
    summary: summarizeByTahap(state.batches),
    allowedActions: {
      kirim_obras: canPerformBatchAction(session, "kirim_obras"),
      terima_obras: canPerformBatchAction(session, "terima_obras"),
      terbitkan_qr: canPerformBatchAction(session, "terbitkan_qr"),
      mulai_oven: canPerformBatchAction(session, "mulai_oven"),
      catat_qc: canPerformBatchAction(session, "catat_qc"),
      lepas_ke_agf: canPerformBatchAction(session, "lepas_ke_agf"),
      terima_gudang: canPerformBatchAction(session, "terima_gudang"),
    },
  };
}

export function createDemoProductionBatch(
  session: StaffSession,
  input: { itemId: number; qtyRajut: number; mesin: string },
): { workspace: ProductionWorkspaceDto; batch: SanitizedBatchDto } {
  assertDemoMode(session);
  if (!canPerformBatchAction(session, "buat_batch")) {
    throw Errors.forbiddenRole("Hanya Operator Rajut atau Owner yang dapat membuat batch rajut.");
  }
  const active = getActiveAssignment(session)!;
  const check = validateNewBatch({ qtyRajut: input.qtyRajut, peran: [active.peran] });
  if (!check.ok) {
    throw Errors.badRequest(check.message);
  }
  const art = findDemoItemBrief(input.itemId);
  if (!art) {
    throw Errors.notFound("Artikel tidak ditemukan di daftar barang jadi.");
  }

  const state = getState();
  const now = new Date();
  const mmdd = `${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const sameDay = state.batches.filter((b) => b.kodeBatch.startsWith(`B-${mmdd}-`)).length;
  const kode = `B-${mmdd}-${String(sameDay + 1).padStart(2, "0")}`;
  const waktu = now.toISOString();

  const batch = makeBaseBatch(
    state.nextBatchId++,
    kode,
    { itemId: art.id, sku: art.sku, nama: art.nama, kategori: art.kategori, hpp: art.hpp },
    input.qtyRajut,
    input.mesin.trim() || "Mesin Rajut #1",
    waktu,
  );
  batch.operatorRajut = session.nama;
  batch.jejak = [
    {
      ...batch.jejak[0]!,
      id: state.nextJejakId++,
      aktor: session.nama,
      peranAktor: active.peran,
    },
  ];

  state.batches = [batch, ...state.batches];
  const allowHpp = canViewHppAndMargin(session);
  return {
    workspace: getDemoProductionWorkspace(session),
    batch: sanitizeBatch(batch, allowHpp),
  };
}

export function runDemoBatchAction(
  session: StaffSession,
  input: { batchId: number; aksi: AksiBatch; data: AksiInput; catatan?: string },
): { workspace: ProductionWorkspaceDto; batch: SanitizedBatchDto; reprint: boolean } {
  assertDemoMode(session);
  if (!canPerformBatchAction(session, input.aksi)) {
    throw Errors.forbiddenRole(
      `Peran aktif "${getActiveAssignment(session)?.labelPeran ?? "-"}" tidak berwenang menjalankan aksi "${input.aksi}".`,
    );
  }

  const state = getState();
  const batch = state.batches.find((b) => b.id === input.batchId);
  if (!batch) {
    throw Errors.notFound("Batch produksi tidak ditemukan.");
  }

  // Pisahkan pelepasan (UC-09C) dan penerimaan gudang (UC-09D)
  if (
    input.aksi === "terima_gudang" &&
    batch.dilepasOlehAccountId !== null &&
    batch.dilepasOlehAccountId !== undefined &&
    batch.dilepasOlehAccountId === session.accountId
  ) {
    throw new AppError(
      403,
      "SEPARATION_OF_DUTY_VIOLATION",
      "Pemisahan serah terima: akun yang melepas barang dari Finishing tidak boleh mengonfirmasi penerimaan Gudang sendiri.",
    );
  }

  const active = getActiveAssignment(session)!;
  const check = validateAksi(batch, input.aksi, input.data, [active.peran]);
  if (!check.ok) {
    const status = check.code === "FORBIDDEN_ROLE" ? 403 : check.code === "VERSION_CONFLICT" ? 409 : 422;
    throw new AppError(status, check.code, check.message);
  }

  const reprint = input.aksi === "terbitkan_qr" && Boolean(batch.qrToken);
  const token = `${BATCH_QR_PREFIX}${randomBytes(4).toString("hex").toUpperCase()}`;

  let updated = applyAksi(batch, input.aksi, input.data, {
    aktor: session.nama,
    peranAktor: active.peran,
    waktu: new Date().toISOString(),
    qrToken: token,
    catatan: input.catatan,
    jejakId: state.nextJejakId++,
  });

  if (input.aksi === "lepas_ke_agf") {
    updated.dilepasOlehAccountId = session.accountId;
  }

  if (input.aksi === "terima_gudang" && (updated.qtyDiterimaGudang ?? 0) > 0) {
    updated.diterimaOlehAccountId = session.accountId;
    const posted = postDemoStockInboundMutation({
      sumberRef: `BATCH-TERIMA:${updated.id}`,
      itemId: updated.itemId,
      qty: updated.qtyDiterimaGudang ?? 0,
      jenis: "terima_batch",
      vendor: "Aurora",
      catatan: `Terima batch ${updated.kodeBatch} (${updated.qrToken ?? "tanpa QR"})`,
      akunId: session.accountId,
      akunNama: session.nama,
      peranAktif: active.peran,
    });
    if (posted.posted && posted.noBatch) {
      updated = {
        ...updated,
        jejak: updated.jejak.map((j, idx, arr) =>
          idx === arr.length - 1
            ? {
                ...j,
                catatan: `${j.catatan ? `${j.catatan} · ` : ""}Tercatat di PO Masuk #${posted.noBatch} (+${updated.qtyDiterimaGudang} psg ke Kartu Stok AGF-JADI)`,
              }
            : j,
        ),
      };
    }
  }

  state.batches = state.batches.map((b) => (b.id === updated.id ? updated : b));
  const allowHpp = canViewHppAndMargin(session);
  return {
    workspace: getDemoProductionWorkspace(session),
    batch: sanitizeBatch(updated, allowHpp),
    reprint,
  };
}

export function getDemoProductionStatsForPortal(session: StaffSession): {
  menungguTerimaGudang: number;
  menungguRajutSerah: number;
  menungguFinishing: number;
  menungguQc: number;
} {
  if (session.mode !== "demo" || !canAccessProductionModule(session)) {
    return {
      menungguTerimaGudang: 0,
      menungguRajutSerah: 0,
      menungguFinishing: 0,
      menungguQc: 0,
    };
  }
  const s = summarizeByTahap(getState().batches);
  return {
    menungguTerimaGudang: s.dilepas,
    menungguRajutSerah: s.rajut,
    menungguFinishing: s.di_obras + s.kembali_obras + s.qr_terbit + s.qc_selesai,
    menungguQc: s.oven,
  };
}
