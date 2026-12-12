"use client";

import {
  applyAksi,
  validateAksi,
  validateNewBatch,
  BATCH_QR_PREFIX,
  type AksiBatch,
  type AksiInput,
  type BatchErrorCode,
  type BatchProduksi,
} from "@/modules/production/domain/batch";
import { opnameGetSnapshot, opnameRecordPoMasuk } from "@/shared/demo/opname-store";

/**
 * Store demo (client-side) untuk modul Produksi & Tracker QR Batch.
 * Konfirmasi terima gudang memanggil `opnameRecordPoMasuk` sehingga batch Aurora
 * otomatis tercatat sebagai baris PO Masuk dan menambah kolom `Masuk` di Kartu Stok,
 * persis seperti tab PO pada Google Sheets AS-IS ("oven aurora tgl ...").
 */

export interface ProductionState {
  batches: BatchProduksi[];
  nextBatchId: number;
  nextJejakId: number;
}

export interface ProductionActor {
  nama: string;
  peran: readonly string[];
}

export type ProductionActionResult =
  | { ok: true; state: ProductionState; batch: BatchProduksi; reprint?: boolean }
  | { ok: false; state: ProductionState; code: BatchErrorCode | "NOT_FOUND"; message: string };

const STORAGE_KEY = "agf_produksi_batch_v1";

function randomToken(): string {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `${BATCH_QR_PREFIX}${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function daysAgo(days: number, hour = 9): string {
  const d = new Date(Date.now() - days * 86_400_000);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

interface SeedArticle {
  itemId: number;
  sku: string;
  nama: string;
  kategori: string;
  hpp: number;
}

function baseBatch(id: number, kode: string, art: SeedArticle, qtyRajut: number, mesin: string, waktu: string): BatchProduksi {
  return {
    id,
    kodeBatch: kode,
    qrToken: null,
    itemId: art.itemId,
    sku: art.sku,
    namaArtikel: art.nama,
    kategori: art.kategori,
    hpp: art.hpp,
    operatorRajut: "Operator Rajut Aurora",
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
    dibuatAt: waktu,
    diubahAt: waktu,
    jejak: [
      {
        id: id * 100,
        tahap: "rajut",
        aksi: "buat_batch",
        aktor: "Tim Produksi Aurora",
        peranAktor: "produksi",
        waktu,
        qty: qtyRajut,
        catatan: `Batch digital dibuat saat rajut di ${mesin}`,
      },
    ],
  };
}

type SeedStep = [AksiBatch, AksiInput, string?];

function seedChain(batch: BatchProduksi, steps: SeedStep[], startDaysAgo: number): BatchProduksi {
  let b = batch;
  steps.forEach(([aksi, input, catatan], idx) => {
    const peran = aksi === "terima_gudang" ? "warehouse" : "produksi";
    b = applyAksi(b, aksi, input, {
      aktor: peran === "warehouse" ? "Tim Gudang" : "Tim Produksi Aurora",
      peranAktor: peran,
      waktu: daysAgo(Math.max(0, startDaysAgo - idx * 0.5), 10 + idx),
      qrToken: aksi === "terbitkan_qr" ? `${BATCH_QR_PREFIX}${(batch.id * 7919).toString(16).toUpperCase().padStart(8, "0")}` : undefined,
      catatan,
      jejakId: batch.id * 100 + idx + 1,
    });
  });
  return b;
}

const ART = {
  velocity: { itemId: 13, sku: "CSL-VLC", nama: "Velocity", kategori: "Casual Motif", hpp: 4700 },
  nbs: { itemId: 14, sku: "CSL-NBS", nama: "Navy Brown Stripes", kategori: "Casual Motif", hpp: 4600 },
  csm: { itemId: 1, sku: "ANK-CSM", nama: "Color Shape Mini", kategori: "Ankle Motif", hpp: 3800 },
  pinin: { itemId: 4, sku: "ANK-PNM", nama: "Pinin Mini", kategori: "Ankle Motif", hpp: 3600 },
  trueBlack: { itemId: 9, sku: "1151-AGFBL", nama: "AGF True Black", kategori: "AGF True", hpp: 4300 },
  osiris: { itemId: 19, sku: "MNC-OSR", nama: "Osiris", kategori: "Casual Motif - Monochrome", hpp: 6000 },
  wudhu: { itemId: 22, sku: "WDH-HTM", nama: "Wudhu Hitam", kategori: "Wudhu", hpp: 4500 },
  cotton: { itemId: 15, sku: "CSL-CTC", nama: "Cotton Candy", kategori: "Casual Motif", hpp: 4700 },
} satisfies Record<string, SeedArticle>;

const FULL_TO_RELEASE: SeedStep[] = [
  ["kirim_obras", { qty: 24, pelaksanaLuar: "Obras Pak Darto" }],
  ["terima_obras", { qty: 23 }, "Kembali 23 dari 24 — selisih serah −1, tindak lanjut ke pelaksana obras"],
  ["terbitkan_qr", {}, "Label QR ditempel di kartu pendamping karung, aman dari oven"],
  ["mulai_oven", {}],
  ["catat_qc", { qtyBaik: 22, qtyCacat: 1 }, "1 pasang jahitan ujung lepas"],
  ["lepas_ke_agf", { qty: 22 }],
];

function createInitialState(): ProductionState {
  const batches: BatchProduksi[] = [
    seedChain(baseBatch(1, "B-0803-01", ART.velocity, 24, "Mesin Rajut #2", daysAgo(9)), [
      ...FULL_TO_RELEASE,
      ["terima_gudang", { qty: 22 }, "Diterima utuh di Rak D1"],
    ], 9),
    seedChain(baseBatch(2, "B-0803-02", ART.nbs, 24, "Mesin Rajut #1", daysAgo(8)), FULL_TO_RELEASE, 8),
    seedChain(baseBatch(3, "B-0806-01", ART.csm, 24, "Mesin Rajut #3", daysAgo(6)), [
      ["kirim_obras", { qty: 24, pelaksanaLuar: "Obras Bu Sri" }],
      ["terima_obras", { qty: 24 }],
      ["terbitkan_qr", {}],
      ["mulai_oven", {}],
      ["catat_qc", { qtyBaik: 23, qtyCacat: 1 }, "1 pasang motif bergeser"],
    ], 6),
    seedChain(baseBatch(4, "B-0807-01", ART.pinin, 24, "Mesin Rajut #3", daysAgo(5)), [
      ["kirim_obras", { qty: 24, pelaksanaLuar: "Obras Pak Darto" }],
      ["terima_obras", { qty: 24 }],
      ["terbitkan_qr", {}],
      ["mulai_oven", {}],
    ], 5),
    seedChain(baseBatch(5, "B-0808-01", ART.trueBlack, 12, "Mesin Rajut #1", daysAgo(4)), [
      ["kirim_obras", { qty: 12, pelaksanaLuar: "Obras Bu Sri" }],
      ["terima_obras", { qty: 12 }],
      ["terbitkan_qr", {}],
    ], 4),
    seedChain(baseBatch(6, "B-0809-01", ART.osiris, 24, "Mesin Rajut #2", daysAgo(3)), [
      ["kirim_obras", { qty: 24, pelaksanaLuar: "Makloon Motif Rumit — CV Rajut Jaya", jenisJasa: "makloon" }],
      ["terima_obras", { qty: 22 }, "Kembali 22 dari 24 — konfirmasi bukti serah ke makloon"],
    ], 3),
    seedChain(baseBatch(7, "B-0810-01", ART.wudhu, 24, "Mesin Rajut #4", daysAgo(2)), [
      ["kirim_obras", { qty: 24, pelaksanaLuar: "Obras Pak Darto" }],
    ], 2),
    baseBatch(8, "B-0811-01", ART.cotton, 24, "Mesin Rajut #2", daysAgo(1)),
  ];
  return { batches, nextBatchId: 9, nextJejakId: 10_000 };
}

let memoryState: ProductionState | null = null;

function save(next: ProductionState): void {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // abaikan storage penuh
    }
  }
}

export function productionGetSnapshot(): ProductionState {
  if (typeof window === "undefined") return memoryState ?? createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProductionState;
      if (parsed && Array.isArray(parsed.batches)) {
        memoryState = parsed;
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  const init = createInitialState();
  save(init);
  return init;
}

export function productionReset(): ProductionState {
  const init = createInitialState();
  save(init);
  return init;
}

export function productionFindByToken(token: string): BatchProduksi | null {
  const norm = token.trim().toUpperCase();
  return productionGetSnapshot().batches.find((b) => b.qrToken === norm || b.kodeBatch.toUpperCase() === norm) ?? null;
}

export function productionCreateBatch(input: {
  itemId: number;
  qtyRajut: number;
  mesin: string;
  actor: ProductionActor;
}): ProductionActionResult {
  const state = productionGetSnapshot();
  const check = validateNewBatch({ qtyRajut: input.qtyRajut, peran: input.actor.peran });
  if (!check.ok) return { ok: false, state, code: check.code, message: check.message };

  const item = opnameGetSnapshot().items.find((i) => i.id === input.itemId);
  if (!item) return { ok: false, state, code: "NOT_FOUND", message: "Artikel tidak ditemukan di Kartu Stok." };

  const now = new Date();
  const mmdd = `${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const sameDay = state.batches.filter((b) => b.kodeBatch.startsWith(`B-${mmdd}-`)).length;
  const kode = `B-${mmdd}-${String(sameDay + 1).padStart(2, "0")}`;
  const waktu = now.toISOString();

  const batch = baseBatch(
    state.nextBatchId,
    kode,
    { itemId: item.id, sku: item.sku, nama: item.nama, kategori: item.kategori, hpp: item.hpp },
    input.qtyRajut,
    input.mesin.trim() || "Mesin Rajut",
    waktu,
  );
  batch.operatorRajut = input.actor.nama;
  batch.jejak = [{ ...batch.jejak[0]!, id: state.nextJejakId, aktor: input.actor.nama, peranAktor: input.actor.peran[0] ?? "" }];

  const next: ProductionState = {
    batches: [batch, ...state.batches],
    nextBatchId: state.nextBatchId + 1,
    nextJejakId: state.nextJejakId + 1,
  };
  save(next);
  return { ok: true, state: next, batch };
}

export function productionRunAksi(input: {
  batchId: number;
  aksi: AksiBatch;
  data: AksiInput;
  catatan?: string;
  actor: ProductionActor;
}): ProductionActionResult {
  const state = productionGetSnapshot();
  const batch = state.batches.find((b) => b.id === input.batchId);
  if (!batch) return { ok: false, state, code: "NOT_FOUND", message: "Batch tidak ditemukan." };

  const check = validateAksi(batch, input.aksi, input.data, input.actor.peran);
  if (!check.ok) return { ok: false, state, code: check.code, message: check.message };

  const reprint = input.aksi === "terbitkan_qr" && Boolean(batch.qrToken);
  let updated = applyAksi(batch, input.aksi, input.data, {
    aktor: input.actor.nama,
    peranAktor: input.actor.peran[0] ?? "",
    waktu: new Date().toISOString(),
    qrToken: randomToken(),
    catatan: input.catatan,
    jejakId: state.nextJejakId,
  });

  // Serah Aurora → AGF: konfirmasi terima menambah stok lewat PO Masuk (satu mutasi per batch).
  if (input.aksi === "terima_gudang" && (updated.qtyDiterimaGudang ?? 0) > 0) {
    const opname = opnameRecordPoMasuk({
      itemId: updated.itemId,
      qty: updated.qtyDiterimaGudang ?? 0,
      vendor: "Aurora",
      catatan: `Batch ${updated.kodeBatch} · ${updated.qrToken ?? "tanpa QR"} (terima gudang)`,
    });
    const po = opname.poRecords[0];
    updated = { ...updated, jejak: updated.jejak.map((j, idx, arr) =>
      idx === arr.length - 1 && po
        ? { ...j, catatan: `${j.catatan ? `${j.catatan} · ` : ""}Tercatat di PO Masuk batch #${po.noBatch} (+${po.qty} psg ke Kartu Stok)` }
        : j,
    ) };
  }

  const next: ProductionState = {
    ...state,
    batches: state.batches.map((b) => (b.id === updated.id ? updated : b)),
    nextJejakId: state.nextJejakId + 1,
  };
  save(next);
  return { ok: true, state: next, batch: updated, reprint };
}
