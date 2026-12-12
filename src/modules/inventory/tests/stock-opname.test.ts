import { describe, expect, it } from "vitest";
import {
  canApproveOpname,
  canConductOpname,
  computeNilaiPersediaan,
  computeOpnameSummary,
  computeStokAkhir,
  computeTotalKeluar,
  evaluateStockHealth,
} from "../domain/stock-opname";

describe("inventory · stock-opname domain (AS-IS AGF)", () => {
  it("menghitung Kartu Stok AS-IS (Awal + Masuk PO - Keluar 5 sumber + Adj.)", () => {
    const keluar = {
      shopee: 13,
      tiktokTokped: 2,
      waOffline: 1,
      toco: 0,
      promosi: 1,
    };
    expect(computeTotalKeluar(keluar)).toBe(17);

    // Contoh Color Shape Mini: Awal 7 + Masuk 24 - Keluar 17 + Adj 0 = 14
    const stokAkhir = computeStokAkhir({
      stokAwal: 7,
      masukPo: 24,
      keluar,
      adjustment: 0,
    });
    expect(stokAkhir).toBe(14);
    expect(computeNilaiPersediaan({ stokSistem: stokAkhir, hpp: 3800 })).toBe(53200);
  });

  it("mengklasifikasikan status stok aman, menipis, selisih, dan minus (seperti Black Mini -1)", () => {
    expect(
      evaluateStockHealth({ stokSistem: 25, stokMinimum: 10, selisihTerakhir: 0 }),
    ).toBe("aman");
    expect(
      evaluateStockHealth({ stokSistem: 6, stokMinimum: 10, selisihTerakhir: 0 }),
    ).toBe("menipis");
    expect(
      evaluateStockHealth({ stokSistem: 19, stokMinimum: 10, selisihTerakhir: -1 }),
    ).toBe("selisih");
    expect(
      evaluateStockHealth({ stokSistem: -1, stokMinimum: 10, selisihTerakhir: -1 }),
    ).toBe("minus");
  });

  it("menghitung ringkasan sesi opname termasuk dampak nilai HPP", () => {
    const summary = computeOpnameSummary([
      {
        itemId: 1,
        sku: "ANK-CSM",
        nama: "Color Shape Mini",
        seri: "ANKLE SERIES",
        kategori: "Ankle Motif",
        lokasiRak: "RAK-A1",
        hpp: 3800,
        stokSistem: 23,
        stokFisik: 23,
        selisih: 0,
        catatan: "",
      },
      {
        itemId: 2,
        sku: "ANK-DLM",
        nama: "Dark Linear Mini",
        seri: "ANKLE SERIES",
        kategori: "Ankle Motif",
        lokasiRak: "RAK-A1",
        hpp: 3400,
        stokSistem: 24,
        stokFisik: 25,
        selisih: 1,
        catatan: "Kelebihan 1 pasang dari batch oven Aurora",
      },
      {
        itemId: 3,
        sku: "ANK-PNM",
        nama: "Pinin Mini",
        seri: "ANKLE SERIES",
        kategori: "Ankle Motif",
        lokasiRak: "RAK-A2",
        hpp: 3600,
        stokSistem: 5,
        stokFisik: 4,
        selisih: -1,
        catatan: "Selisih 1 pasang saat cek fisik",
      },
    ]);

    expect(summary).toEqual({
      totalSku: 3,
      cocok: 1,
      selisihItem: 2,
      totalSelisihUnit: 0,
      dampakNilaiHpp: -200,
    });
  });

  it("menegakkan pemisahan wewenang: Warehouse/Owner hitung fisik, hanya Owner approve", () => {
    expect(canConductOpname("warehouse_staff")).toBe(true);
    expect(canConductOpname("owner")).toBe(true);
    expect(canConductOpname("sales_admin")).toBe(false);
    expect(canConductOpname("demo_tester")).toBe(false);

    expect(canApproveOpname("owner")).toBe(true);
    expect(canApproveOpname("warehouse_staff")).toBe(false);
    expect(canApproveOpname("sales_admin")).toBe(false);
  });
});
