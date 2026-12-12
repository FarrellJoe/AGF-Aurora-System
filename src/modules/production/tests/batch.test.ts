import { describe, expect, it } from "vitest";
import {
  applyAksi,
  canRunAksi,
  computeBatchVariance,
  parseBatchScan,
  summarizeByTahap,
  validateAksi,
  validateNewBatch,
  type AksiBatch,
  type AksiInput,
  type BatchProduksi,
} from "../domain/batch";

const PRODUKSI = ["produksi"] as const;
const GUDANG = ["warehouse"] as const;

function newBatch(overrides: Partial<BatchProduksi> = {}): BatchProduksi {
  return {
    id: 1,
    kodeBatch: "B-260803-01",
    qrToken: null,
    itemId: 13,
    sku: "CSL-VLC",
    namaArtikel: "Velocity",
    kategori: "Casual Motif",
    hpp: 4700,
    operatorRajut: "Operator Mesin 2",
    mesin: "Mesin Rajut #2",
    tahap: "rajut",
    jenisJasa: "obras",
    pelaksanaLuar: null,
    idSerahObras: null,
    qtyRajut: 24,
    qtyKirimObras: null,
    qtyKembaliObras: null,
    qtyBaik: null,
    qtyCacat: null,
    qtyDilepas: null,
    qtyDiterimaGudang: null,
    qrDicetakKali: 0,
    versi: 1,
    dibuatAt: "2026-08-03T08:00:00+07:00",
    diubahAt: "2026-08-03T08:00:00+07:00",
    jejak: [],
    ...overrides,
  };
}

let jejakSeq = 1;
function run(
  batch: BatchProduksi,
  aksi: AksiBatch,
  input: AksiInput,
  peran: readonly string[] = PRODUKSI,
  qrToken?: string,
): BatchProduksi {
  const res = validateAksi(batch, aksi, input, peran);
  expect(res).toEqual({ ok: true });
  return applyAksi(batch, aksi, input, {
    aktor: "Tester",
    peranAktor: peran[0] ?? "",
    waktu: "2026-08-05T10:00:00+07:00",
    qrToken,
    jejakId: jejakSeq++,
  });
}

describe("production · tracker QR batch (Laporan Analisis Bab 9)", () => {
  it("menelusuri contoh 24 → 23 → 22 dengan bukti selisih per tahap", () => {
    let b = newBatch();
    b = run(b, "kirim_obras", { qty: 24, pelaksanaLuar: "Obras Pak Darto" });
    expect(b.idSerahObras).toBe("SRH-B-260803-01");
    b = run(b, "terima_obras", { qty: 23 });
    b = run(b, "terbitkan_qr", {}, PRODUKSI, "AGF-BCH-7F3C9A2B");
    expect(b.qrToken).toBe("AGF-BCH-7F3C9A2B");
    b = run(b, "mulai_oven", {});
    b = run(b, "catat_qc", { qtyBaik: 22, qtyCacat: 1 });
    b = run(b, "lepas_ke_agf", { qty: 22 });
    b = run(b, "terima_gudang", { qty: 22 }, GUDANG);

    expect(b.tahap).toBe("diterima_gudang");
    expect(b.jejak).toHaveLength(7);
    expect(computeBatchVariance(b)).toEqual({
      selisihSerahObras: -1,
      cacatQc: 1,
      sisaBelumDilepas: 0,
      selisihTerimaGudang: 0,
      totalSusut: 2,
      nilaiSusutHpp: 9400,
    });
  });

  it("menolak penerbitan QR sebelum bukti kembali obras (UC-35A)", () => {
    const b = newBatch({ tahap: "di_obras", qtyKirimObras: 24 });
    const res = validateAksi(b, "terbitkan_qr", {}, PRODUKSI);
    expect(res).toMatchObject({ ok: false, code: "QR_BEFORE_RETURN" });
  });

  it("cetak ulang QR mengembalikan kode yang sama dan tidak mengubah jumlah", () => {
    const b = newBatch({
      tahap: "oven",
      qrToken: "AGF-BCH-AAAA1111",
      qrDicetakKali: 1,
      qtyKirimObras: 24,
      qtyKembaliObras: 23,
    });
    expect(validateAksi(b, "terbitkan_qr", {}, PRODUKSI)).toEqual({ ok: true });
    const after = applyAksi(b, "terbitkan_qr", {}, {
      aktor: "Finishing",
      peranAktor: "produksi",
      waktu: "2026-08-05T11:00:00+07:00",
      qrToken: "AGF-BCH-BBBB2222",
      jejakId: 99,
    });
    expect(after.qrToken).toBe("AGF-BCH-AAAA1111");
    expect(after.tahap).toBe("oven");
    expect(after.qtyKembaliObras).toBe(23);
    expect(after.qrDicetakKali).toBe(2);
    expect(after.versi).toBe(b.versi);
  });

  it("memvalidasi kuantitas dokumen: QC harus sama dengan jumlah kembali, lepas ≤ baik, terima ≤ lepas", () => {
    const afterOven = newBatch({ tahap: "oven", qtyKirimObras: 24, qtyKembaliObras: 23, qrToken: "AGF-BCH-X" });
    expect(validateAksi(afterOven, "catat_qc", { qtyBaik: 22, qtyCacat: 0 }, PRODUKSI)).toMatchObject({
      ok: false,
      code: "QC_TOTAL_MISMATCH",
    });

    const afterQc = { ...afterOven, tahap: "qc_selesai" as const, qtyBaik: 22, qtyCacat: 1 };
    expect(validateAksi(afterQc, "lepas_ke_agf", { qty: 23 }, PRODUKSI)).toMatchObject({
      ok: false,
      code: "QTY_EXCEEDS_SOURCE",
    });

    const released = { ...afterQc, tahap: "dilepas" as const, qtyDilepas: 22 };
    expect(validateAksi(released, "terima_gudang", { qty: 23 }, GUDANG)).toMatchObject({
      ok: false,
      code: "QTY_EXCEEDS_SOURCE",
    });

    const rajut = newBatch();
    expect(validateAksi(rajut, "kirim_obras", { qty: 25, pelaksanaLuar: "Obras" }, PRODUKSI)).toMatchObject({
      ok: false,
      code: "QTY_EXCEEDS_SOURCE",
    });
    expect(validateNewBatch({ qtyRajut: 0, peran: PRODUKSI })).toMatchObject({ ok: false, code: "INVALID_QTY" });
  });

  it("menegakkan pemisahan tanggung jawab serah Aurora → AGF dan kontrol versi", () => {
    const released = newBatch({ tahap: "dilepas", qtyDilepas: 22, qtyBaik: 22, qrToken: "AGF-BCH-X" });
    expect(validateAksi(released, "terima_gudang", { qty: 22 }, PRODUKSI)).toMatchObject({
      ok: false,
      code: "FORBIDDEN_ROLE",
    });
    expect(validateAksi(released, "terima_gudang", { qty: 22 }, ["owner"])).toEqual({ ok: true });
    expect(canRunAksi(["warehouse"], "catat_qc")).toBe(false);
    expect(canRunAksi(["sales_admin"], "buat_batch")).toBe(false);

    expect(
      validateAksi(released, "terima_gudang", { qty: 22, expectedVersi: released.versi + 1 }, GUDANG),
    ).toMatchObject({ ok: false, code: "VERSION_CONFLICT" });

    const rajut = newBatch();
    expect(validateAksi(rajut, "catat_qc", { qtyBaik: 24, qtyCacat: 0 }, PRODUKSI)).toMatchObject({
      ok: false,
      code: "INVALID_STAGE",
    });
  });

  it("layar batch menerima QR batch dan menolak QR resi dengan pesan jelas", () => {
    expect(parseBatchScan(" agf-bch-7f3c9a2b ")).toEqual({ ok: true, token: "AGF-BCH-7F3C9A2B" });
    expect(parseBatchScan("AGF-RSI-SPX-0001")).toMatchObject({ ok: false, code: "WRONG_CODE_TYPE" });
    expect(parseBatchScan("SPXID063067325218")).toMatchObject({ ok: false, code: "WRONG_CODE_TYPE" });
    expect(parseBatchScan("HALO")).toMatchObject({ ok: false, code: "UNKNOWN_FORMAT" });
    expect(parseBatchScan("   ")).toMatchObject({ ok: false, code: "EMPTY" });
  });

  it("merangkum jumlah batch per tahap untuk summary bar", () => {
    const summary = summarizeByTahap([
      newBatch(),
      newBatch({ id: 2, tahap: "oven" }),
      newBatch({ id: 3, tahap: "oven" }),
    ]);
    expect(summary.rajut).toBe(1);
    expect(summary.oven).toBe(2);
    expect(summary.diterima_gudang).toBe(0);
  });
});
