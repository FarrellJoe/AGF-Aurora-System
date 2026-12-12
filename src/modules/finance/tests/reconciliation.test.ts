import { describe, expect, it } from "vitest";
import {
  buildFinanceCsvExport,
  canViewFinance,
  computeCombinedRecap,
  computeGrossProfit,
  computeTotalPotongan,
  isNettBalanced,
  type PayoutEntry,
} from "../domain/reconciliation";

const SAMPLE_ENTRIES: PayoutEntry[] = [
  {
    id: 1,
    noPesanan: "26080169W6R3Y0",
    kanal: "shopee",
    periode: "2026-08",
    tanggalOrder: "2026-08-01",
    tanggalCair: "2026-08-06",
    statusPencairan: "cair_bulan_ini",
    ringkasanItem: "Paket 5 - Casual (Osiris, Mono Capito, Velocity, NBS, Pinin)",
    grossSales: 83210,
    potongan: {
      biayaAdminKomisi: -8487,
      biayaLayananDanXtra: -5659,
      biayaProsesPesanan: -1250,
      biayaIklanDanAms: -2771,
      selisihOngkirDanSubsidi: 0,
      voucherDanLainnya: 0,
    },
    nettDiterima: 65043,
    hpp: 23600,
    kerugianHilang: 0,
    catatan: "Cair ke Saldo Penjual",
  },
  {
    id: 2,
    noPesanan: "260829PENDING1",
    kanal: "shopee",
    periode: "2026-08",
    tanggalOrder: "2026-08-29",
    tanggalCair: null,
    statusPencairan: "pending_bulan_depan",
    ringkasanItem: "Velocity x2",
    grossSales: 60000,
    potongan: {
      biayaAdminKomisi: -6000,
      biayaLayananDanXtra: -3000,
      biayaProsesPesanan: -1250,
      biayaIklanDanAms: 0,
      selisihOngkirDanSubsidi: 0,
      voucherDanLainnya: 0,
    },
    nettDiterima: 49750,
    hpp: 9400,
    kerugianHilang: 0,
    catatan: "Cair awal September",
  },
  {
    id: 3,
    noPesanan: "260830UNMATCH1",
    kanal: "shopee",
    periode: "2026-08",
    tanggalOrder: "2026-08-30",
    tanggalCair: null,
    statusPencairan: "belum_cocok",
    ringkasanItem: "Color Shape Mini x1",
    grossSales: 35000,
    potongan: {
      biayaAdminKomisi: 0,
      biayaLayananDanXtra: 0,
      biayaProsesPesanan: 0,
      biayaIklanDanAms: 0,
      selisihOngkirDanSubsidi: 0,
      voucherDanLainnya: 0,
    },
    nettDiterima: 35000,
    hpp: 3800,
    kerugianHilang: 0,
    catatan: "Belum masuk laporan pencairan",
  },
  {
    id: 4,
    noPesanan: "585311876016866682",
    kanal: "tiktok_tokopedia",
    periode: "2026-08",
    tanggalOrder: "2026-08-01",
    tanggalCair: "2026-08-07",
    statusPencairan: "cair_bulan_ini",
    ringkasanItem: "TryTriangle + Plain Set 1",
    grossSales: 42375,
    potongan: {
      biayaAdminKomisi: -6530,
      biayaLayananDanXtra: -2458,
      biayaProsesPesanan: -1250,
      biayaIklanDanAms: 0,
      selisihOngkirDanSubsidi: -990,
      voucherDanLainnya: 0,
    },
    nettDiterima: 31147,
    hpp: 18200,
    kerugianHilang: 0,
    catatan: "Settlement TikTok Shop",
  },
];

describe("finance · rekonsiliasi payout & Recap PL (AS-IS AGF)", () => {
  it("hanya peran Owner yang diizinkan mengakses data keuangan (HPP & margin)", () => {
    expect(canViewFinance(["owner"])).toBe(true);
    expect(canViewFinance(["sales_admin", "fulfillment"])).toBe(false);
    expect(canViewFinance(["warehouse"])).toBe(false);
    expect(canViewFinance(["produksi"])).toBe(false);
    expect(canViewFinance(["demo_tester"])).toBe(false);
  });

  it("memverifikasi rumus AS-IS Gross + Potongan = NETT dan Gross Profit = NETT - HPP - Hilang", () => {
    const shopeeOrder = SAMPLE_ENTRIES[0]!;
    expect(computeTotalPotongan(shopeeOrder.potongan)).toBe(-18167);
    expect(isNettBalanced(shopeeOrder)).toBe(true);
    expect(computeGrossProfit(shopeeOrder)).toBe(41443);

    const mismatched = { ...shopeeOrder, nettDiterima: 65000 };
    expect(isNettBalanced(mismatched)).toBe(false);
  });

  it("menghitung Recap PL akrual 3 kolom (Order Bulan Ini = Cair Bulan Ini + Pending) dan alarm belum cocok", () => {
    const combined = computeCombinedRecap(SAMPLE_ENTRIES);

    expect(combined.belumCocokCount).toBe(1);
    expect(combined.belumCocokGross).toBe(35000);

    // Order Bulan Ini = id 1 + id 2 + id 4 (id 3 belum_cocok dipisah agar tidak mendistorsi angka resmi)
    expect(combined.orderBulanIni.jumlahOrder).toBe(3);
    expect(combined.orderBulanIni.grossSales).toBe(83210 + 60000 + 42375);
    expect(combined.orderBulanIni.nettDiterima).toBe(65043 + 49750 + 31147);
    expect(combined.orderBulanIni.nettCocok).toBe(true);
    expect(combined.orderBulanIni.grossSales).toBe(
      combined.dicairkanBulanIni.grossSales + combined.pendingBulanDepan.grossSales,
    );
    expect(combined.orderBulanIni.grossProfit).toBe(
      combined.dicairkanBulanIni.grossProfit + combined.pendingBulanDepan.grossProfit,
    );
  });

  it("menghasilkan ekspor CSV siap tempel ke Combined Income Statement", () => {
    const csv = buildFinanceCsvExport(SAMPLE_ENTRIES.slice(0, 1));
    const lines = csv.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("No Pesanan,Kanal,Tanggal Order");
    expect(lines[1]).toContain("26080169W6R3Y0,Shopee,2026-08-01,2026-08-06");
    expect(lines[1]).toContain("41443,COCOK");
  });
});
