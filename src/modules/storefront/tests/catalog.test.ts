import { describe, expect, it } from "vitest";
import {
  BUNDLE_TIERS,
  STORE_PRODUCTS,
  computeBundleComparison,
  computeCustomQuoteEstimate,
  filterProducts,
  getWholesaleDiscount,
  validateWholesaleQty,
} from "../domain/catalog";

describe("storefront · katalog, bundle builder & kalkulasi grosir B2B", () => {
  it("memfilter 13 produk katalog berdasarkan kategori dan kata kunci", () => {
    expect(STORE_PRODUCTS).toHaveLength(13);
    expect(filterProducts(STORE_PRODUCTS, "polos", "")).toHaveLength(4);
    expect(filterProducts(STORE_PRODUCTS, "bermotif", "")).toHaveLength(8);
    expect(filterProducts(STORE_PRODUCTS, "wudhu", "")).toHaveLength(1);
    expect(filterProducts(STORE_PRODUCTS, "semua", "playground")).toHaveLength(1);
  });

  it("menghitung perbandingan harga satuan vs harga paket 3 & 5 pasang", () => {
    const tier3 = BUNDLE_TIERS[0]!;
    const partial = computeBundleComparison(tier3, ["A02", "A06"]);
    expect(partial.lengkap).toBe(false);
    expect(partial.sisaSlot).toBe(1);

    const full = computeBundleComparison(tier3, ["A02", "A06", "A08"]);
    expect(full.lengkap).toBe(true);
    expect(full.jumlahSatuan).toBe(19332 * 3);
    expect(full.hemat).toBe(19332 * 3 - 53755);
  });

  it("memvalidasi MOQ 24 pasang kelipatan 12 dan diskon bertingkat grosir B2B", () => {
    expect(validateWholesaleQty(12).ok).toBe(false);
    expect(validateWholesaleQty(30).ok).toBe(false);
    expect(validateWholesaleQty(24).ok).toBe(true);
    expect(validateWholesaleQty(120).ok).toBe(true);

    expect(getWholesaleDiscount(24)).toBe(0);
    expect(getWholesaleDiscount(60)).toBe(5);
    expect(getWholesaleDiscount(120)).toBe(10);
    expect(getWholesaleDiscount(240)).toBe(15);
  });

  it("menghitung estimasi pesanan custom termasuk kemasan individual dan DP 30%", () => {
    const est = computeCustomQuoteEstimate({
      jenis: "motif",
      qty: 120,
      kemasan: "individual",
    });
    expect(est.biayaKemasanPerPasang).toBe(1500);
    expect(est.totalEstimasi).toBe((est.hargaPerPasang + 1500) * 120);
    expect(est.dp30Persen).toBe(Math.round(est.totalEstimasi * 0.3));
  });
});
