import { describe, expect, it } from "vitest";
import {
  canApproveOpname,
  canConductOpname,
  computeOpnameSummary,
  evaluateStockHealth,
} from "../domain/stock-opname";

describe("inventory · stock-opname domain", () => {
  it("evaluateStockHealth mengklasifikasikan Stok Aman, Stok Menipis, dan Selisih sesuai Style Guide AGF", () => {
    expect(
      evaluateStockHealth({ stokSistem: 128, stokMinimum: 25, selisihTerakhir: 0 }),
    ).toEqual({ status: "stok_aman", label: "Stok Aman" });

    expect(
      evaluateStockHealth({ stokSistem: 12, stokMinimum: 20, selisihTerakhir: 0 }),
    ).toEqual({ status: "stok_menipis", label: "Stok Menipis" });

    expect(
      evaluateStockHealth({ stokSistem: 45, stokMinimum: 15, selisihTerakhir: -3 }),
    ).toEqual({ status: "selisih", label: "Selisih" });
  });

  it("computeOpnameSummary menghitung cocok, selisih lebih, selisih kurang, dan kelengkapan", () => {
    const summary = computeOpnameSummary([
      {
        itemId: 1,
        sku: "AGF-EC-BK-M",
        nama: "Crew Hitam",
        lokasiRak: "RAK-A1",
        stokSistem: 100,
        stokFisik: 100,
        selisih: 0,
        catatan: "",
      },
      {
        itemId: 2,
        sku: "AGF-SA-WH-L",
        nama: "Sport Putih",
        lokasiRak: "RAK-A2",
        stokSistem: 20,
        stokFisik: 22,
        selisih: 2,
        catatan: "",
      },
      {
        itemId: 3,
        sku: "AGF-DR-EM-M",
        nama: "Daily Rib",
        lokasiRak: "RAK-B1",
        stokSistem: 50,
        stokFisik: 47,
        selisih: -3,
        catatan: "",
      },
    ]);

    expect(summary).toEqual({
      totalSku: 3,
      sudahDihitung: 3,
      cocok: 1,
      selisihLebih: 1,
      selisihKurang: 1,
      totalSelisihUnit: -1,
      semuaTerhitung: true,
    });
  });

  it("separation of duties: Warehouse boleh hitung fisik, tetapi HANYA Owner yang boleh approve", () => {
    expect(canConductOpname(["warehouse"])).toBe(true);
    expect(canConductOpname(["owner"])).toBe(true);
    expect(canConductOpname(["sales_admin"])).toBe(false);

    expect(canApproveOpname(["warehouse"])).toBe(false);
    expect(canApproveOpname(["sales_admin", "fulfillment"])).toBe(false);
    expect(canApproveOpname(["owner"])).toBe(true);
  });
});
