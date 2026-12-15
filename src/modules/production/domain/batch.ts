/**
 * Domain Produksi & Tracker QR Batch (Aurora → AGF).
 *
 * Acuan: Laporan Analisis AGF Bab 9 (Tracker QR dan Stock Opname).
 * - QR per batch produksi, bukan per pasang. Satu batch = satu artikel (SKU) dalam satuan pasang.
 * - ID batch digital dibuat saat rajut. QR pertama terbit oleh Finishing setelah batch
 *   kembali dari obras dan sebelum oven (UC-35A).
 * - Kuantitas berasal dari dokumen (bukti serah, hasil QC, hitung fisik). Memindai kode hanya
 *   memilih identitas batch, tidak membukukan mutasi (UC-35B).
 * - Serah Aurora → AGF terdiri dari dua aksi: pelepasan oleh Finishing (UC-09C) dan
 *   konfirmasi terima oleh Gudang AGF (UC-09D). Hanya konfirmasi terima yang menambah stok.
 *
 * File ini murni: tanpa ORM, Next.js, React, atau SDK eksternal.
 */

export const BATCH_QR_PREFIX = "AGF-BCH-";
export const RESI_QR_PREFIX = "AGF-RSI-";

export const TAHAP_BATCH = [
  "rajut",
  "di_obras",
  "kembali_obras",
  "qr_terbit",
  "oven",
  "qc_selesai",
  "dilepas",
  "diterima_gudang",
] as const;

export type TahapBatch = (typeof TAHAP_BATCH)[number];

export const TAHAP_LABEL: Record<TahapBatch, string> = {
  rajut: "Dirajut",
  di_obras: "Di obras",
  kembali_obras: "Kembali obras",
  qr_terbit: "QR terbit",
  oven: "Oven",
  qc_selesai: "QC selesai",
  dilepas: "Dilepas Finishing",
  diterima_gudang: "Diterima Gudang AGF",
};

export type JenisJasaLuar = "obras" | "makloon";

export type AksiBatch =
  | "kirim_obras"
  | "terima_obras"
  | "terbitkan_qr"
  | "mulai_oven"
  | "catat_qc"
  | "lepas_ke_agf"
  | "terima_gudang";

/** Aksi yang memindahkan batch dari tahap tertentu ke tahap berikutnya. */
export const AKSI_DARI_TAHAP: Record<TahapBatch, AksiBatch | null> = {
  rajut: "kirim_obras",
  di_obras: "terima_obras",
  kembali_obras: "terbitkan_qr",
  qr_terbit: "mulai_oven",
  oven: "catat_qc",
  qc_selesai: "lepas_ke_agf",
  dilepas: "terima_gudang",
  diterima_gudang: null,
};

export const AKSI_LABEL: Record<AksiBatch, string> = {
  kirim_obras: "Kirim ke obras",
  terima_obras: "Terima dari obras",
  terbitkan_qr: "Terbitkan QR batch",
  mulai_oven: "Masukkan ke oven",
  catat_qc: "Catat hasil QC",
  lepas_ke_agf: "Lepas ke AGF",
  terima_gudang: "Konfirmasi terima gudang",
};

export interface JejakBatch {
  id: number;
  tahap: TahapBatch;
  aksi: AksiBatch | "buat_batch";
  aktor: string;
  peranAktor: string;
  waktu: string;
  qty: number | null;
  catatan: string;
}

export interface BatchProduksi {
  id: number;
  kodeBatch: string;
  /** Token acak di dalam QR. Null sampai QR diterbitkan (UC-35A). */
  qrToken: string | null;
  itemId: number;
  sku: string;
  namaArtikel: string;
  kategori: string;
  hpp: number;
  operatorRajut: string;
  mesin: string;
  tahap: TahapBatch;
  jenisJasa: JenisJasaLuar;
  pelaksanaLuar: string | null;
  idSerahObras: string | null;
  qtyRajut: number;
  qtyKirimObras: number | null;
  qtyKembaliObras: number | null;
  qtyBaik: number | null;
  qtyCacat: number | null;
  qtyDilepas: number | null;
  qtyDiterimaGudang: number | null;
  qrDicetakKali: number;
  versi: number;
  dilepasOlehAccountId?: number | null;
  diterimaOlehAccountId?: number | null;
  dibuatAt: string;
  diubahAt: string;
  jejak: JejakBatch[];
}

export interface BatchVariance {
  selisihSerahObras: number | null;
  cacatQc: number | null;
  sisaBelumDilepas: number | null;
  selisihTerimaGudang: number | null;
  totalSusut: number;
  nilaiSusutHpp: number;
}

export type BatchErrorCode =
  | "FORBIDDEN_ROLE"
  | "INVALID_STAGE"
  | "INVALID_QTY"
  | "QTY_EXCEEDS_SOURCE"
  | "QC_TOTAL_MISMATCH"
  | "QR_BEFORE_RETURN"
  | "VERSION_CONFLICT";

export type BatchResult =
  | { ok: true }
  | { ok: false; code: BatchErrorCode; message: string };

export interface AksiInput {
  qty?: number;
  qtyBaik?: number;
  qtyCacat?: number;
  pelaksanaLuar?: string;
  jenisJasa?: JenisJasaLuar;
  expectedVersi?: number;
}

/**
 * Peran yang boleh menjalankan tiap aksi (UC-08A/B/C, UC-35A, UC-09A–D).
 * - Operator Rajut: buat_batch, kirim_obras
 * - Finishing: terima_obras, terbitkan_qr, mulai_oven, lepas_ke_agf
 * - QC: catat_qc
 * - Gudang: terima_gudang
 * - Owner: dapat meninjau/backup seluruh tahap
 * - `produksi`: dipertahankan hanya untuk kompatibilitas tes legacy
 */
export const PERAN_AKSI: Record<AksiBatch | "buat_batch", readonly string[]> = {
  buat_batch: ["owner", "operator_rajut", "produksi"],
  kirim_obras: ["owner", "operator_rajut", "produksi"],
  terima_obras: ["owner", "finishing", "produksi"],
  terbitkan_qr: ["owner", "finishing", "produksi"],
  mulai_oven: ["owner", "finishing", "produksi"],
  catat_qc: ["owner", "qc", "produksi"],
  lepas_ke_agf: ["owner", "finishing", "produksi"],
  terima_gudang: ["owner", "warehouse"],
};

export function canRunAksi(
  peran: readonly string[],
  aksi: AksiBatch | "buat_batch",
): boolean {
  const allowed = PERAN_AKSI[aksi];
  return peran.some((p) => allowed.includes(p));
}

function fail(code: BatchErrorCode, message: string): BatchResult {
  return { ok: false, code, message };
}

function isPositiveInt(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n > 0;
}

function isNonNegativeInt(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0;
}

export function validateNewBatch(input: { qtyRajut: number; peran: readonly string[] }): BatchResult {
  if (!canRunAksi(input.peran, "buat_batch")) {
    return fail("FORBIDDEN_ROLE", "Hanya Tim Produksi Aurora atau Owner yang dapat membuat batch rajut.");
  }
  if (!isPositiveInt(input.qtyRajut)) {
    return fail("INVALID_QTY", "Jumlah rajut harus bilangan bulat lebih dari 0 pasang.");
  }
  return { ok: true };
}

/**
 * Validasi aksi terhadap batch. Fungsi murni: tidak mengubah batch.
 * Urutan pemeriksaan: peran → versi → tahap → kuantitas.
 */
export function validateAksi(
  batch: BatchProduksi,
  aksi: AksiBatch,
  input: AksiInput,
  peran: readonly string[],
): BatchResult {
  if (!canRunAksi(peran, aksi)) {
    return fail(
      "FORBIDDEN_ROLE",
      aksi === "terima_gudang"
        ? "Konfirmasi terima hanya oleh Gudang AGF atau Owner (pemisahan tanggung jawab serah)."
        : "Aksi produksi hanya oleh Tim Produksi Aurora atau Owner.",
    );
  }

  if (input.expectedVersi !== undefined && input.expectedVersi !== batch.versi) {
    return fail("VERSION_CONFLICT", "Batch sudah diubah orang lain. Muat ulang lalu coba lagi.");
  }

  if (aksi === "terbitkan_qr" && batch.qrToken) {
    // Cetak ulang: idempoten, mengembalikan kode yang sama tanpa mengubah jumlah.
    return { ok: true };
  }

  if (aksi === "terbitkan_qr" && (batch.tahap === "rajut" || batch.tahap === "di_obras")) {
    return fail(
      "QR_BEFORE_RETURN",
      "QR batch baru boleh terbit setelah bukti kembali dari obras dicatat.",
    );
  }

  const expectedAksi = AKSI_DARI_TAHAP[batch.tahap];
  if (expectedAksi !== aksi) {
    return fail(
      "INVALID_STAGE",
      `Batch sedang di tahap "${TAHAP_LABEL[batch.tahap]}". Aksi "${AKSI_LABEL[aksi]}" tidak dapat dijalankan sekarang.`,
    );
  }

  switch (aksi) {
    case "kirim_obras": {
      if (!isPositiveInt(input.qty)) return fail("INVALID_QTY", "Jumlah kirim harus lebih dari 0 pasang.");
      if (input.qty > batch.qtyRajut) {
        return fail("QTY_EXCEEDS_SOURCE", `Jumlah kirim (${input.qty}) melebihi hasil rajut (${batch.qtyRajut}).`);
      }
      if (!input.pelaksanaLuar || input.pelaksanaLuar.trim() === "") {
        return fail("INVALID_QTY", "Isi nama pelaksana obras/makloon untuk bukti serah.");
      }
      return { ok: true };
    }
    case "terima_obras": {
      if (!isNonNegativeInt(input.qty)) return fail("INVALID_QTY", "Jumlah kembali harus bilangan bulat ≥ 0.");
      const kirim = batch.qtyKirimObras ?? 0;
      if (input.qty > kirim) {
        return fail("QTY_EXCEEDS_SOURCE", `Jumlah kembali (${input.qty}) melebihi jumlah kirim (${kirim}). Periksa bukti serah.`);
      }
      return { ok: true };
    }
    case "terbitkan_qr":
    case "mulai_oven":
      return { ok: true };
    case "catat_qc": {
      if (!isNonNegativeInt(input.qtyBaik) || !isNonNegativeInt(input.qtyCacat)) {
        return fail("INVALID_QTY", "Jumlah baik dan cacat harus bilangan bulat ≥ 0.");
      }
      const kembali = batch.qtyKembaliObras ?? 0;
      if (input.qtyBaik + input.qtyCacat !== kembali) {
        return fail(
          "QC_TOTAL_MISMATCH",
          `Baik (${input.qtyBaik}) + cacat (${input.qtyCacat}) harus sama dengan jumlah kembali obras (${kembali}).`,
        );
      }
      return { ok: true };
    }
    case "lepas_ke_agf": {
      if (!isPositiveInt(input.qty)) return fail("INVALID_QTY", "Jumlah dilepas harus lebih dari 0 pasang.");
      const baik = batch.qtyBaik ?? 0;
      if (input.qty > baik) {
        return fail("QTY_EXCEEDS_SOURCE", `Hanya barang baik yang boleh dilepas. Maksimal ${baik} pasang.`);
      }
      return { ok: true };
    }
    case "terima_gudang": {
      if (!isNonNegativeInt(input.qty)) return fail("INVALID_QTY", "Jumlah diterima harus bilangan bulat ≥ 0.");
      const lepas = batch.qtyDilepas ?? 0;
      if (input.qty > lepas) {
        return fail("QTY_EXCEEDS_SOURCE", `Jumlah diterima (${input.qty}) melebihi jumlah dilepas Finishing (${lepas}).`);
      }
      return { ok: true };
    }
  }
}

/**
 * Terapkan aksi yang sudah tervalidasi. Mengembalikan batch baru (immutable) dan menambah versi.
 * Pemanggil wajib memanggil `validateAksi` lebih dulu.
 */
export function applyAksi(
  batch: BatchProduksi,
  aksi: AksiBatch,
  input: AksiInput,
  ctx: { aktor: string; peranAktor: string; waktu: string; qrToken?: string; catatan?: string; jejakId: number },
): BatchProduksi {
  const next: BatchProduksi = { ...batch, diubahAt: ctx.waktu, versi: batch.versi + 1 };
  let qtyJejak: number | null = null;

  switch (aksi) {
    case "kirim_obras":
      next.tahap = "di_obras";
      next.qtyKirimObras = input.qty ?? 0;
      next.pelaksanaLuar = input.pelaksanaLuar?.trim() ?? null;
      next.jenisJasa = input.jenisJasa ?? batch.jenisJasa;
      next.idSerahObras = `SRH-${batch.kodeBatch}`;
      qtyJejak = next.qtyKirimObras;
      break;
    case "terima_obras":
      next.tahap = "kembali_obras";
      next.qtyKembaliObras = input.qty ?? 0;
      qtyJejak = next.qtyKembaliObras;
      break;
    case "terbitkan_qr":
      if (batch.qrToken) {
        next.qrDicetakKali = batch.qrDicetakKali + 1;
        next.versi = batch.versi; // cetak ulang tidak mengubah data batch
      } else {
        next.tahap = "qr_terbit";
        next.qrToken = ctx.qrToken ?? null;
        next.qrDicetakKali = 1;
      }
      break;
    case "mulai_oven":
      next.tahap = "oven";
      break;
    case "catat_qc":
      next.tahap = "qc_selesai";
      next.qtyBaik = input.qtyBaik ?? 0;
      next.qtyCacat = input.qtyCacat ?? 0;
      qtyJejak = next.qtyBaik;
      break;
    case "lepas_ke_agf":
      next.tahap = "dilepas";
      next.qtyDilepas = input.qty ?? 0;
      qtyJejak = next.qtyDilepas;
      break;
    case "terima_gudang":
      next.tahap = "diterima_gudang";
      next.qtyDiterimaGudang = input.qty ?? 0;
      qtyJejak = next.qtyDiterimaGudang;
      break;
  }

  const reprint = aksi === "terbitkan_qr" && Boolean(batch.qrToken);
  next.jejak = [
    ...batch.jejak,
    {
      id: ctx.jejakId,
      tahap: next.tahap,
      aksi,
      aktor: ctx.aktor,
      peranAktor: ctx.peranAktor,
      waktu: ctx.waktu,
      qty: qtyJejak,
      catatan: ctx.catatan?.trim() || (reprint ? `Cetak ulang label QR ke-${next.qrDicetakKali} (kode sama)` : ""),
    },
  ];
  return next;
}

/** Bukti selisih per tahap (Bab 9.3): serah obras, cacat QC, sisa belum dilepas, dan selisih terima gudang. */
export function computeBatchVariance(batch: BatchProduksi): BatchVariance {
  const selisihSerahObras =
    batch.qtyKirimObras !== null && batch.qtyKembaliObras !== null
      ? batch.qtyKembaliObras - batch.qtyKirimObras
      : null;
  const cacatQc = batch.qtyCacat;
  const sisaBelumDilepas =
    batch.qtyBaik !== null && batch.qtyDilepas !== null ? batch.qtyBaik - batch.qtyDilepas : null;
  const selisihTerimaGudang =
    batch.qtyDilepas !== null && batch.qtyDiterimaGudang !== null
      ? batch.qtyDiterimaGudang - batch.qtyDilepas
      : null;

  const totalSusut =
    Math.abs(Math.min(0, selisihSerahObras ?? 0)) +
    (cacatQc ?? 0) +
    Math.abs(Math.min(0, selisihTerimaGudang ?? 0));

  return {
    selisihSerahObras,
    cacatQc,
    sisaBelumDilepas,
    selisihTerimaGudang,
    totalSusut,
    nilaiSusutHpp: totalSusut * batch.hpp,
  };
}

export type ScanBatchResult =
  | { ok: true; token: string }
  | { ok: false; code: "WRONG_CODE_TYPE" | "EMPTY" | "UNKNOWN_FORMAT"; message: string };

/**
 * Normalisasi kode hasil pindai di layar batch. Menolak QR resi (UC-18B) dengan pesan jelas,
 * kebalikan dari layar scan resi yang menolak QR batch.
 */
export function parseBatchScan(raw: string): ScanBatchResult {
  const code = raw.trim().toUpperCase();
  if (code === "") return { ok: false, code: "EMPTY", message: "Pindai atau ketik kode QR batch." };
  if (code.startsWith(RESI_QR_PREFIX) || /^(SPXID|JP|JX|TKP|GSD|JNE|JT)\w*/.test(code)) {
    return {
      ok: false,
      code: "WRONG_CODE_TYPE",
      message: "Ini QR resi paket penjualan. Layar ini hanya menerima QR batch produksi (AGF-BCH-…). Gunakan menu Scan resi.",
    };
  }
  if (!code.startsWith(BATCH_QR_PREFIX)) {
    return { ok: false, code: "UNKNOWN_FORMAT", message: "Format kode tidak dikenali. QR batch diawali AGF-BCH-." };
  }
  return { ok: true, token: code };
}

export function summarizeByTahap(batches: readonly BatchProduksi[]): Record<TahapBatch, number> {
  const out = Object.fromEntries(TAHAP_BATCH.map((t) => [t, 0])) as Record<TahapBatch, number>;
  for (const b of batches) out[b.tahap] += 1;
  return out;
}
