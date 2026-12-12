"use client";

import {
  computeExpectedNett,
  type KanalKeuangan,
  type PayoutEntry,
  type StatusPencairan,
} from "@/modules/finance/domain/reconciliation";

export interface FinanceState {
  periode: string;
  entries: PayoutEntry[];
  nextId: number;
}

const STORAGE_KEY = "agf_finance_reconciliation_v1";

function createInitialState(): FinanceState {
  // Data representatif langsung dari Google Sheets AS-IS AGF (Sales Shopee, Sales TikTok-Tokopedia, Dana Cair, Income TikTok, Recap PL)
  const entries: PayoutEntry[] = [
    {
      id: 1,
      noPesanan: "26080169W6R3Y0",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-01",
      tanggalCair: "2026-08-06",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Paket 5 - Casual (Osiris, Mono Capito, Velocity, NBS, Pinin Stripes)",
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
      catatan: "Cair ke Saldo Penjual · Normal Order",
    },
    {
      id: 2,
      noPesanan: "260828H862ACR8",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-28",
      tanggalCair: "2026-08-31",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Navy Playground x1, Mono Sprinkles x1",
      grossSales: 61234,
      potongan: {
        biayaAdminKomisi: -6246,
        biayaLayananDanXtra: -4164,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -2039,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 47535,
      hpp: 10800,
      kerugianHilang: 0,
      catatan: "Dana Cair Bulan Ini · Saldo Penjual",
    },
    {
      id: 3,
      noPesanan: "260828GYA9CMU5",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-28",
      tanggalCair: "2026-08-31",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Color Shape Mini x1, Pinin Mini x1",
      grossSales: 39876,
      potongan: {
        biayaAdminKomisi: -4067,
        biayaLayananDanXtra: -2712,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -1328,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 30519,
      hpp: 7400,
      kerugianHilang: 0,
      catatan: "Dana Cair Bulan Ini · Saldo Penjual",
    },
    {
      id: 4,
      noPesanan: "260829SHP99102",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-29",
      tanggalCair: null,
      statusPencairan: "pending_bulan_depan",
      ringkasanItem: "Paket 3 - Casual (Velocity, Cotton Candy, TryTriangle)",
      grossSales: 112500,
      potongan: {
        biayaAdminKomisi: -11475,
        biayaLayananDanXtra: -7650,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -3750,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: -5000,
      },
      nettDiterima: 83375,
      hpp: 14000,
      kerugianHilang: 0,
      catatan: "Dana Cair Bulan Depan (pencairan awal September)",
    },
    {
      id: 5,
      noPesanan: "260819HILANG01",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-19",
      tanggalCair: "2026-08-25",
      statusPencairan: "hilang_tanpa_kompensasi",
      ringkasanItem: "Paket 5 - Ankle (klaim kurir ditolak)",
      grossSales: 0,
      potongan: {
        biayaAdminKomisi: 0,
        biayaLayananDanXtra: 0,
        biayaProsesPesanan: 0,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 0,
      hpp: 0,
      kerugianHilang: 24700,
      catatan: "Kerugian barang hilang tanpa kompensasi (Recap PL Agustus)",
    },
    {
      id: 6,
      noPesanan: "260830UNMATCH9",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-30",
      tanggalCair: null,
      statusPencairan: "belum_cocok",
      ringkasanItem: "Wudhu Hitam x2, Wudhu Navy x1",
      grossSales: 96000,
      potongan: {
        biayaAdminKomisi: -9792,
        biayaLayananDanXtra: -6528,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -3200,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 75230,
      hpp: 13500,
      kerugianHilang: 0,
      catatan: "Selesai kirim · menunggu pencocokan laporan Dana Cair",
    },
    {
      id: 7,
      noPesanan: "585311876016866682",
      kanal: "tiktok_tokopedia",
      periode: "2026-08",
      tanggalOrder: "2026-08-01",
      tanggalCair: "2026-08-07",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "TryTriangle + Plain Set 1 (Plain Jane, Maroon, Navy)",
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
      catatan: "Income TikTok Bulan Ini · Selesai",
    },
    {
      id: 8,
      noPesanan: "585314356386038998",
      kanal: "tiktok_tokopedia",
      periode: "2026-08",
      tanggalOrder: "2026-08-01",
      tanggalCair: "2026-08-08",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Plain Choco x1, Plain Navy x1",
      grossSales: 23544,
      potongan: {
        biayaAdminKomisi: -3629,
        biayaLayananDanXtra: -1366,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: -990,
        voucherDanLainnya: 0,
      },
      nettDiterima: 16309,
      hpp: 9300,
      kerugianHilang: 0,
      catatan: "Income TikTok Bulan Ini · Selesai",
    },
    {
      id: 9,
      noPesanan: "585698990271661586",
      kanal: "tiktok_tokopedia",
      periode: "2026-08",
      tanggalOrder: "2026-08-24",
      tanggalCair: "2026-08-27",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "AGF True Black x3, AGF True White x1",
      grossSales: 79876,
      potongan: {
        biayaAdminKomisi: -12301,
        biayaLayananDanXtra: -6236,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: -1990,
        voucherDanLainnya: 0,
      },
      nettDiterima: 58099,
      hpp: 17300,
      kerugianHilang: 0,
      catatan: "Income TikTok Bulan Ini · Selesai",
    },
    {
      id: 10,
      noPesanan: "585819195905180691",
      kanal: "tiktok_tokopedia",
      periode: "2026-08",
      tanggalOrder: "2026-08-30",
      tanggalCair: null,
      statusPencairan: "pending_bulan_depan",
      ringkasanItem: "AGF True White x1, AGF True Black x3",
      grossSales: 67600,
      potongan: {
        biayaAdminKomisi: -10410,
        biayaLayananDanXtra: -3921,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: -990,
        voucherDanLainnya: 0,
      },
      nettDiterima: 51029,
      hpp: 17300,
      kerugianHilang: 0,
      catatan: "Income TikTok Bulan Depan (menunggu settlement)",
    },
    {
      id: 11,
      noPesanan: "WA-202608-001",
      kanal: "whatsapp_offline",
      periode: "2026-08",
      tanggalOrder: "2026-08-18",
      tanggalCair: "2026-08-18",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Velocity x4, Osiris x2 (Transfer BCA langsung)",
      grossSales: 240000,
      potongan: {
        biayaAdminKomisi: 0,
        biayaLayananDanXtra: 0,
        biayaProsesPesanan: 0,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 240000,
      hpp: 30800,
      kerugianHilang: 0,
      catatan: "Tunai/transfer langsung — tidak ada potongan marketplace",
    },
  ];

  return { periode: "2026-08", entries, nextId: 12 };
}

let memoryState: FinanceState | null = null;

function save(next: FinanceState): void {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // abaikan storage penuh
    }
  }
}

export function financeGetSnapshot(): FinanceState {
  if (typeof window === "undefined") return memoryState ?? createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FinanceState;
      if (parsed && Array.isArray(parsed.entries)) {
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

export function financeReset(): FinanceState {
  const init = createInitialState();
  save(init);
  return init;
}

export function financeUpdatePayoutStatus(input: {
  id: number;
  statusPencairan: StatusPencairan;
  tanggalCair?: string | null;
  catatan?: string;
}): FinanceState {
  const state = financeGetSnapshot();
  const entries = state.entries.map((e) => {
    if (e.id !== input.id) return e;
    const tanggalCair =
      input.statusPencairan === "cair_bulan_ini"
        ? (input.tanggalCair ?? new Date().toISOString().slice(0, 10))
        : null;
    return {
      ...e,
      statusPencairan: input.statusPencairan,
      tanggalCair,
      catatan: input.catatan?.trim() || e.catatan,
    };
  });
  const next = { ...state, entries };
  save(next);
  return next;
}

export function financeAddDirectSale(input: {
  kanal: KanalKeuangan;
  ringkasanItem: string;
  grossSales: number;
  hpp: number;
  catatan: string;
}): FinanceState {
  const state = financeGetSnapshot();
  const today = new Date().toISOString().slice(0, 10);
  const prefix = input.kanal === "toco" ? "TOCO" : "WA";
  const entry: PayoutEntry = {
    id: state.nextId,
    noPesanan: `${prefix}-202608-${String(state.nextId).padStart(3, "0")}`,
    kanal: input.kanal,
    periode: state.periode,
    tanggalOrder: today,
    tanggalCair: today,
    statusPencairan: "cair_bulan_ini",
    ringkasanItem: input.ringkasanItem.trim() || "Penjualan langsung",
    grossSales: Math.max(0, Math.round(input.grossSales)),
    potongan: {
      biayaAdminKomisi: 0,
      biayaLayananDanXtra: 0,
      biayaProsesPesanan: 0,
      biayaIklanDanAms: 0,
      selisihOngkirDanSubsidi: 0,
      voucherDanLainnya: 0,
    },
    nettDiterima: 0,
    hpp: Math.max(0, Math.round(input.hpp)),
    kerugianHilang: 0,
    catatan: input.catatan.trim() || "Transfer langsung tanpa potongan kanal",
  };
  entry.nettDiterima = computeExpectedNett(entry);

  const next: FinanceState = {
    ...state,
    entries: [entry, ...state.entries],
    nextId: state.nextId + 1,
  };
  save(next);
  return next;
}
