"use client";

import type {
  KanalSimulasi,
  SimSkenario,
} from "@/modules/channel-ingest/domain/entities";
import type { StatusPesanan } from "@/modules/channel-ingest/domain/order-status";
import {
  STATUS_LABELS,
  SUMMARY_STAGES,
  type BatasFilter,
  type OrderCardDto,
  type OrderDetailDto,
  type OrderSummaryDto,
} from "@/modules/order-management/domain/types";
import type {
  AssignShipmentsResult,
  ScanResiResult,
  TrackPackageResult,
} from "@/modules/shipping-fulfillment/domain/types";
import {
  findEkspedisiRule,
  normalizeEkspedisiKode,
  validateEkspedisiForOrder,
} from "@/modules/shipping-fulfillment/domain/ekspedisi-rules";
import type { ReviewQueueItem } from "@/modules/sku-mapping/domain/types";

export interface DemoSimRun {
  id: number;
  kanal: KanalSimulasi;
  tokoKode: string;
  skenario: SimSkenario;
  seed: number;
  jumlahBaru: number;
  jumlahDuplikat: number;
  jumlahTinjauan: number;
  jumlahGagal: number;
  status: "selesai";
  mulaiAt: string;
}

interface DemoOrderInternal extends OrderDetailDto {
  pii_nama: string;
  pii_hp: string;
  pii_alamat: string;
}

interface DemoState {
  orders: DemoOrderInternal[];
  reviews: ReviewQueueItem[];
  runs: DemoSimRun[];
  nextOrderId: number;
  nextRunId: number;
  lastSyncAt: string;
}

const STORAGE_KEY = "agf_omnichannel_demo_v2";

function hoursFromNow(deltaHours: number): string {
  return new Date(Date.now() + deltaHours * 3600_000).toISOString();
}

function createInitialState(): DemoState {
  const orders: DemoOrderInternal[] = [
    {
      id: 88231,
      id_asal: "2611193PA8A2HC",
      kanal: "shopee",
      toko: { id: 1, kode: "agf-official-shopee", nama: "AGF Official Shopee", mode_uji: true },
      status: "diproses_admin",
      status_label: "Diproses Admin",
      batas_kirim: hoursFromNow(-3),
      terlambat: true,
      lewat_jam: 3,
      versi: 1,
      ada_tinjauan_terbuka: false,
      catatan_tim: "dh input · prioritas sameday",
      pembayaran: { metode: "Prepaid", total: 105000 },
      penerima: {
        kota: "Bandung",
        nama: "Bu** *******",
        hp: "08xx-xxxx-7890",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Budi Santoso",
      pii_hp: "081234567890",
      pii_alamat: "Jl. Braga No. 42, Kec. Sumur Bandung, Bandung 40111",
      pii_terbuka: false,
      pengiriman: { ekspedisi: "GoSend Same Day", status: "belum_diatur", resi: null, diatur_oleh: "marketplace" },
      baris: [
        {
          id: 101,
          listing_id_asal: "SHP-AGF-EC-BK-M",
          sku: "AGF-EC-BK-M",
          nama: "AGF Everyday Crew — Hitam (M)",
          qty: 2,
          harga: 35000,
          status_pemetaan: "terpetakan",
        },
        {
          id: 102,
          listing_id_asal: "SHP-AGF-SA-WH-L",
          sku: "AGF-SA-WH-L",
          nama: "AGF Sport Ankle — Putih (L)",
          qty: 1,
          harga: 35000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-9), dibayar: hoursFromNow(-8.8) },
      status_log: [
        {
          id: 1,
          dari_status: null,
          ke_status: "diproses_admin",
          sumber: "simulator",
          alasan: "Pesanan masuk dari kanal Shopee",
          waktu: hoursFromNow(-8.8),
        },
      ],
      catatan: [
        {
          id: 1,
          penulis_nama: "Mas Ilham",
          isi: "dh input · prioritas sameday",
          dibuat_at: hoursFromNow(-5),
        },
      ],
    },
    {
      id: 88232,
      id_asal: "TTK-261119-0042",
      kanal: "tiktok",
      toko: { id: 2, kode: "agf-official-tiktok", nama: "AGF Official TikTok", mode_uji: true },
      status: "diproses_admin",
      status_label: "Diproses Admin",
      batas_kirim: hoursFromNow(-2),
      terlambat: true,
      lewat_jam: 2,
      versi: 1,
      ada_tinjauan_terbuka: false,
      catatan_tim: null,
      pembayaran: { metode: "Prepaid", total: 76000 },
      penerima: {
        kota: "Jakarta Selatan",
        nama: "Si** ******",
        hp: "08xx-xxxx-4412",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Siti Aminah",
      pii_hp: "081398764412",
      pii_alamat: "Jl. Kemang Raya No. 18, Jakarta Selatan 12730",
      pii_terbuka: false,
      pengiriman: { ekspedisi: "GoSend Same Day", status: "belum_diatur", resi: null, diatur_oleh: "marketplace" },
      baris: [
        {
          id: 103,
          listing_id_asal: "TTK-AGF-DR-EM-M",
          sku: "AGF-DR-EM-M",
          nama: "AGF Daily Rib — Emerald (M)",
          qty: 2,
          harga: 38000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-7), dibayar: hoursFromNow(-6.9) },
      status_log: [
        {
          id: 2,
          dari_status: null,
          ke_status: "diproses_admin",
          sumber: "simulator",
          alasan: "Pesanan masuk dari kanal TikTok Shop",
          waktu: hoursFromNow(-6.9),
        },
      ],
      catatan: [],
    },
    {
      id: 88233,
      id_asal: "TKP-INV-20261207-001",
      kanal: "tokopedia",
      toko: { id: 3, kode: "agf-official-tokopedia", nama: "AGF Official Tokopedia", mode_uji: true },
      status: "diproses_admin",
      status_label: "Diproses Admin",
      batas_kirim: hoursFromNow(14),
      terlambat: false,
      lewat_jam: null,
      versi: 1,
      ada_tinjauan_terbuka: false,
      catatan_tim: "bungkus kado",
      pembayaran: { metode: "Prepaid", total: 111000 },
      penerima: {
        kota: "Yogyakarta",
        nama: "Ri** ******",
        hp: "08xx-xxxx-9031",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Rina Kusuma",
      pii_hp: "081522339031",
      pii_alamat: "Jl. Kaliurang KM 6, Sleman, Yogyakarta",
      pii_terbuka: false,
      pengiriman: { ekspedisi: "JNE Reguler", status: "belum_diatur", resi: null, diatur_oleh: "marketplace" },
      baris: [
        {
          id: 104,
          listing_id_asal: "TKP-AGF-EC-BK-M",
          sku: "AGF-EC-BK-M",
          nama: "AGF Everyday Crew — Hitam (M)",
          qty: 3,
          harga: 37000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-4), dibayar: hoursFromNow(-3.8) },
      status_log: [
        {
          id: 3,
          dari_status: null,
          ke_status: "diproses_admin",
          sumber: "simulator",
          alasan: "Pesanan masuk dari kanal Tokopedia",
          waktu: hoursFromNow(-3.8),
        },
      ],
      catatan: [
        {
          id: 2,
          penulis_nama: "Mas Ilham",
          isi: "bungkus kado",
          dibuat_at: hoursFromNow(-2),
        },
      ],
    },
    {
      id: 88234,
      id_asal: "SHP-SKU-UNKNOWN-09",
      kanal: "shopee",
      toko: { id: 1, kode: "agf-official-shopee", nama: "AGF Official Shopee", mode_uji: true },
      status: "diproses_admin",
      status_label: "Diproses Admin",
      batas_kirim: hoursFromNow(18),
      terlambat: false,
      lewat_jam: null,
      versi: 1,
      ada_tinjauan_terbuka: true,
      catatan_tim: "menunggu pemetaan SKU baru",
      pembayaran: { metode: "Prepaid", total: 64000 },
      penerima: {
        kota: "Surabaya",
        nama: "De** *******",
        hp: "08xx-xxxx-5518",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Dewi Lestari",
      pii_hp: "081277885518",
      pii_alamat: "Jl. Darmo Permai No. 9, Surabaya",
      pii_terbuka: false,
      pengiriman: { ekspedisi: "J&T Express", status: "belum_diatur", resi: null, diatur_oleh: "marketplace" },
      baris: [
        {
          id: 105,
          listing_id_asal: "SHP-NEW-CREW-NAVY-L",
          sku: null,
          nama: null,
          qty: 2,
          harga: 32000,
          status_pemetaan: "tinjauan",
        },
      ],
      waktu: { order: hoursFromNow(-2), dibayar: hoursFromNow(-1.9) },
      status_log: [
        {
          id: 4,
          dari_status: null,
          ke_status: "diproses_admin",
          sumber: "simulator",
          alasan: "SKU belum terpetakan — masuk antrean tinjauan",
          waktu: hoursFromNow(-1.9),
        },
      ],
      catatan: [],
    },
    {
      id: 88235,
      id_asal: "2611197KQ9Z1LM",
      kanal: "shopee",
      toko: { id: 1, kode: "agf-official-shopee", nama: "AGF Official Shopee", mode_uji: true },
      status: "menunggu_diresi",
      status_label: "Menunggu Diresi",
      batas_kirim: hoursFromNow(10),
      terlambat: false,
      lewat_jam: null,
      versi: 2,
      ada_tinjauan_terbuka: false,
      catatan_tim: "siap scan QR resi",
      pembayaran: { metode: "Prepaid", total: 70000 },
      penerima: {
        kota: "Semarang",
        nama: "An** *******",
        hp: "08xx-xxxx-3321",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Andi Pratama",
      pii_hp: "081299003321",
      pii_alamat: "Jl. Pandanaran No. 55, Semarang",
      pii_terbuka: false,
      pengiriman: {
        ekspedisi: "GoSend Same Day",
        status: "menunggu_diresi",
        resi: "AGF-RSI-GSD-7F3C9A2B",
        diatur_oleh: "marketplace",
      },
      baris: [
        {
          id: 106,
          listing_id_asal: "SHP-AGF-EC-BK-M",
          sku: "AGF-EC-BK-M",
          nama: "AGF Everyday Crew — Hitam (M)",
          qty: 2,
          harga: 35000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-12), dibayar: hoursFromNow(-11.5) },
      status_log: [
        {
          id: 5,
          dari_status: null,
          ke_status: "diproses_admin",
          sumber: "simulator",
          alasan: "Pesanan masuk dari Shopee",
          waktu: hoursFromNow(-11.5),
        },
        {
          id: 6,
          dari_status: "diproses_admin",
          ke_status: "menunggu_diresi",
          sumber: "staf",
          alasan: "Atur pengiriman (GoSend Same Day)",
          waktu: hoursFromNow(-2),
        },
      ],
      catatan: [],
    },
    {
      id: 88236,
      id_asal: "TTK-261118-0118",
      kanal: "tiktok",
      toko: { id: 2, kode: "agf-official-tiktok", nama: "AGF Official TikTok", mode_uji: true },
      status: "sudah_diresi",
      status_label: "Sudah Diresi",
      batas_kirim: hoursFromNow(20),
      terlambat: false,
      lewat_jam: null,
      versi: 3,
      ada_tinjauan_terbuka: false,
      catatan_tim: null,
      pembayaran: { metode: "Prepaid", total: 96000 },
      penerima: {
        kota: "Bekasi",
        nama: "He**** ******",
        hp: "08xx-xxxx-8810",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Hendra Wijaya",
      pii_hp: "081311228810",
      pii_alamat: "Summarecon Bekasi Blok C4, Bekasi",
      pii_terbuka: false,
      pengiriman: {
        ekspedisi: "J&T Express",
        status: "sudah_diresi",
        resi: "AGF-RSI-JNTE-4A19C02E",
        diatur_oleh: "marketplace",
      },
      baris: [
        {
          id: 107,
          listing_id_asal: "TTK-AGF-SA-WH-L",
          sku: "AGF-SA-WH-L",
          nama: "AGF Sport Ankle — Putih (L)",
          qty: 3,
          harga: 32000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-16), dibayar: hoursFromNow(-15.5) },
      status_log: [
        {
          id: 7,
          dari_status: null,
          ke_status: "diproses_admin",
          sumber: "simulator",
          alasan: "Pesanan masuk dari TikTok",
          waktu: hoursFromNow(-15.5),
        },
        {
          id: 8,
          dari_status: "diproses_admin",
          ke_status: "menunggu_diresi",
          sumber: "staf",
          alasan: "Atur pengiriman (SPX Standard)",
          waktu: hoursFromNow(-6),
        },
        {
          id: 9,
          dari_status: "menunggu_diresi",
          ke_status: "sudah_diresi",
          sumber: "staf",
          alasan: "Scan QR resi di meja_packing_1",
          waktu: hoursFromNow(-1),
        },
      ],
      catatan: [],
    },
    {
      id: 88237,
      id_asal: "TKP-INV-20261206-088",
      kanal: "tokopedia",
      toko: { id: 3, kode: "agf-official-tokopedia", nama: "AGF Official Tokopedia", mode_uji: true },
      status: "menunggu_pickup",
      status_label: "Menunggu Pickup",
      batas_kirim: hoursFromNow(26),
      terlambat: false,
      lewat_jam: null,
      versi: 4,
      ada_tinjauan_terbuka: false,
      catatan_tim: "sudah di-packing rapi",
      pembayaran: { metode: "Prepaid", total: 114000 },
      penerima: {
        kota: "Bandung",
        nama: "Fi*** ******",
        hp: "08xx-xxxx-6022",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Fitri Rahma",
      pii_hp: "081544556022",
      pii_alamat: "Jl. Dago Asri No. 12, Bandung",
      pii_terbuka: false,
      pengiriman: {
        ekspedisi: "JNE Reguler",
        status: "menunggu_pickup",
        resi: "AGF-RSI-JNER-9C02B41A",
        diatur_oleh: "marketplace",
      },
      baris: [
        {
          id: 108,
          listing_id_asal: "TKP-AGF-DR-EM-M",
          sku: "AGF-DR-EM-M",
          nama: "AGF Daily Rib — Emerald (M)",
          qty: 3,
          harga: 38000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-20), dibayar: hoursFromNow(-19.5) },
      status_log: [
        {
          id: 10,
          dari_status: "sudah_diresi",
          ke_status: "menunggu_pickup",
          sumber: "staf",
          alasan: "Packing selesai",
          waktu: hoursFromNow(-3),
        },
      ],
      catatan: [],
    },
    {
      id: 88238,
      id_asal: "2611174AB2C9DF",
      kanal: "shopee",
      toko: { id: 1, kode: "agf-official-shopee", nama: "AGF Official Shopee", mode_uji: true },
      status: "dikirim",
      status_label: "Dikirim",
      batas_kirim: hoursFromNow(-10),
      terlambat: false,
      lewat_jam: null,
      versi: 5,
      ada_tinjauan_terbuka: false,
      catatan_tim: null,
      pembayaran: { metode: "Prepaid", total: 140000 },
      penerima: {
        kota: "Depok",
        nama: "Re** ******",
        hp: "08xx-xxxx-2109",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Reza Mahendra",
      pii_hp: "081266772109",
      pii_alamat: "Jl. Margonda Raya No. 88, Depok",
      pii_terbuka: false,
      pengiriman: {
        ekspedisi: "SPX Hemat",
        status: "dikirim",
        resi: "AGF-RSI-SPXH-1E88F20C",
        diatur_oleh: "marketplace",
      },
      baris: [
        {
          id: 109,
          listing_id_asal: "SHP-AGF-EC-BK-M",
          sku: "AGF-EC-BK-M",
          nama: "AGF Everyday Crew — Hitam (M)",
          qty: 4,
          harga: 35000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-36), dibayar: hoursFromNow(-35.5) },
      status_log: [
        {
          id: 11,
          dari_status: "menunggu_pickup",
          ke_status: "dikirim",
          sumber: "staf",
          alasan: "Serah kurir (pickup dikonfirmasi)",
          waktu: hoursFromNow(-12),
        },
      ],
      catatan: [],
    },
    {
      id: 88239,
      id_asal: "2611151XY7M4PQ",
      kanal: "shopee",
      toko: { id: 1, kode: "agf-official-shopee", nama: "AGF Official Shopee", mode_uji: true },
      status: "selesai",
      status_label: "Selesai",
      batas_kirim: hoursFromNow(-48),
      terlambat: false,
      lewat_jam: null,
      versi: 6,
      ada_tinjauan_terbuka: false,
      catatan_tim: null,
      pembayaran: { metode: "Prepaid", total: 70000 },
      penerima: {
        kota: "Malang",
        nama: "Na*** ******",
        hp: "08xx-xxxx-7745",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Nadia Putri",
      pii_hp: "081233447745",
      pii_alamat: "Jl. Ijen No. 21, Malang",
      pii_terbuka: false,
      pengiriman: {
        ekspedisi: "J&T Express",
        status: "selesai",
        resi: "AGF-RSI-JNTE-6B11D93A",
        diatur_oleh: "marketplace",
      },
      baris: [
        {
          id: 110,
          listing_id_asal: "SHP-AGF-EC-BK-M",
          sku: "AGF-EC-BK-M",
          nama: "AGF Everyday Crew — Hitam (M)",
          qty: 2,
          harga: 35000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-72), dibayar: hoursFromNow(-71) },
      status_log: [
        {
          id: 12,
          dari_status: "dikirim",
          ke_status: "selesai",
          sumber: "simulator",
          alasan: "Paket diterima pelanggan",
          waktu: hoursFromNow(-24),
        },
      ],
      catatan: [],
    },
    {
      id: 88240,
      id_asal: "TTK-UNPAID-261119",
      kanal: "tiktok",
      toko: { id: 2, kode: "agf-official-tiktok", nama: "AGF Official TikTok", mode_uji: true },
      status: "belum_dibayar",
      status_label: "Belum Dibayar",
      batas_kirim: hoursFromNow(24),
      terlambat: false,
      lewat_jam: null,
      versi: 1,
      ada_tinjauan_terbuka: false,
      catatan_tim: null,
      pembayaran: { metode: "Pending", total: 38000 },
      penerima: {
        kota: "Tangerang",
        nama: "Ar** ******",
        hp: "08xx-xxxx-1920",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Arif Nugroho",
      pii_hp: "081355661920",
      pii_alamat: "BSD City Sektor 7, Tangerang",
      pii_terbuka: false,
      pengiriman: { ekspedisi: "JNE Reguler", status: "belum_diatur", resi: null, diatur_oleh: "marketplace" },
      baris: [
        {
          id: 111,
          listing_id_asal: "TTK-AGF-DR-EM-M",
          sku: "AGF-DR-EM-M",
          nama: "AGF Daily Rib — Emerald (M)",
          qty: 1,
          harga: 38000,
          status_pemetaan: "terpetakan",
        },
      ],
      waktu: { order: hoursFromNow(-1), dibayar: null },
      status_log: [
        {
          id: 13,
          dari_status: null,
          ke_status: "belum_dibayar",
          sumber: "simulator",
          alasan: "Menunggu pembayaran pelanggan",
          waktu: hoursFromNow(-1),
        },
      ],
      catatan: [],
    },
  ];

  const reviews: ReviewQueueItem[] = [
    {
      id: 501,
      barisId: 105,
      pesananId: 88234,
      tokoId: 1,
      tokoKode: "agf-official-shopee",
      kanal: "shopee",
      idAsal: "SHP-SKU-UNKNOWN-09",
      listingIdAsal: "SHP-NEW-CREW-NAVY-L",
      alasan: "sku_tak_dikenal",
      status: "terbuka",
      pesananVersi: 1,
    },
  ];

  const runs: DemoSimRun[] = [
    {
      id: 5001,
      kanal: "shopee",
      tokoKode: "agf-official-shopee",
      skenario: "normal",
      seed: 42,
      jumlahBaru: 5,
      jumlahDuplikat: 0,
      jumlahTinjauan: 1,
      jumlahGagal: 0,
      status: "selesai",
      mulaiAt: hoursFromNow(-1),
    },
  ];

  return {
    orders,
    reviews,
    runs,
    nextOrderId: 88241,
    nextRunId: 5002,
    lastSyncAt: new Date().toISOString(),
  };
}

function loadState(): DemoState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as DemoState;
  } catch {
    return createInitialState();
  }
}

function saveState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan kuota storage penuh
  }
}

export function resetDemoState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function demoGetSummary(kanal?: string): OrderSummaryDto {
  const state = loadState();
  const filtered = kanal
    ? state.orders.filter((o) => o.kanal === kanal)
    : state.orders;

  const counts: Record<string, number> = {};
  let terlambat = 0;
  for (const o of filtered) {
    counts[o.status] = (counts[o.status] ?? 0) + 1;
    if (o.terlambat && !["dikirim", "selesai", "dibatalkan", "retur"].includes(o.status)) {
      terlambat += 1;
    }
  }

  return {
    tahap: SUMMARY_STAGES.map((s) => ({
      kode: s.kode,
      label: s.label,
      keterangan: s.keterangan,
      jumlah: counts[s.kode] ?? 0,
    })),
    belum_dibayar: counts["belum_dibayar"] ?? 0,
    terlambat,
    dibuat_pada: state.lastSyncAt,
    cache_detik: 15,
  };
}

export function demoListOrders(params: {
  status?: string;
  kanal?: string;
  tokoKode?: string;
  ekspedisi?: string;
  batas?: "" | BatasFilter;
  q?: string;
}): {
  data: OrderCardDto[];
  next_cursor: string | null;
  limit: number;
  facets: {
    byKanal: Record<string, number>;
    byEkspedisi: Record<string, number>;
    kurang24Jam: number;
    sudahLewat: number;
    adaCatatan: number;
  };
} {
  const state = loadState();
  const statusFiltered = params.status
    ? state.orders.filter((o) => o.status === params.status)
    : state.orders;

  const nowMs = Date.now();
  const byKanal: Record<string, number> = {};
  const byEkspedisi: Record<string, number> = {};
  let kurang24Jam = 0;
  let sudahLewat = 0;
  let adaCatatan = 0;

  for (const o of statusFiltered) {
    byKanal[o.kanal] = (byKanal[o.kanal] ?? 0) + 1;
    if (o.pengiriman.ekspedisi) {
      byEkspedisi[o.pengiriman.ekspedisi] = (byEkspedisi[o.pengiriman.ekspedisi] ?? 0) + 1;
    }
    if (o.terlambat) sudahLewat += 1;
    if (o.batas_kirim) {
      const diff = new Date(o.batas_kirim).getTime() - nowMs;
      if (diff >= 0 && diff <= 24 * 3600_000) kurang24Jam += 1;
    }
    if (o.catatan_tim) adaCatatan += 1;
  }

  let list = [...statusFiltered];
  if (params.kanal) list = list.filter((o) => o.kanal === params.kanal);
  if (params.tokoKode) list = list.filter((o) => o.toko.kode === params.tokoKode);
  if (params.ekspedisi) {
    list = list.filter((o) => {
      const rule = findEkspedisiRule(o.pengiriman.ekspedisi);
      if (params.ekspedisi === "INSTANT_SAMEDAY") {
        return rule?.jenis === "sameday" || rule?.jenis === "instant";
      }
      return rule?.kode === params.ekspedisi;
    });
  }
  if (params.batas === "sudah_lewat") list = list.filter((o) => o.terlambat);
  if (params.batas === "kurang_24_jam") {
    list = list.filter((o) => {
      if (!o.batas_kirim) return false;
      const diff = new Date(o.batas_kirim).getTime() - nowMs;
      return diff >= 0 && diff <= 24 * 3600_000;
    });
  }
  if (params.batas === "ada_catatan") list = list.filter((o) => Boolean(o.catatan_tim));
  if (params.q && params.q.trim()) {
    const q = params.q.trim().toLowerCase();
    list = list.filter(
      (o) =>
        o.id_asal.toLowerCase().includes(q) ||
        (o.pengiriman.resi ?? "").toLowerCase().includes(q) ||
        o.pii_nama.toLowerCase().includes(q) ||
        o.baris.some(
          (b) =>
            (b.sku ?? "").toLowerCase().includes(q) ||
            b.listing_id_asal.toLowerCase().includes(q),
        ),
    );
  }

  list.sort((a, b) => {
    const tA = a.batas_kirim ? new Date(a.batas_kirim).getTime() : Number.MAX_SAFE_INTEGER;
    const tB = b.batas_kirim ? new Date(b.batas_kirim).getTime() : Number.MAX_SAFE_INTEGER;
    return tA - tB;
  });

  return {
    data: list,
    next_cursor: null,
    limit: 50,
    facets: { byKanal, byEkspedisi, kurang24Jam, sudahLewat, adaCatatan },
  };
}

export function demoGetOrderDetail(
  orderId: number,
  revealPii: boolean,
): OrderDetailDto | null {
  const state = loadState();
  const found = state.orders.find((o) => o.id === orderId);
  if (!found) return null;
  if (!revealPii) return { ...found, pii_terbuka: false };
  return {
    ...found,
    pii_terbuka: true,
    penerima: {
      kota: found.penerima.kota,
      nama: found.pii_nama,
      hp: found.pii_hp,
      alamat: found.pii_alamat,
    },
  };
}

export function demoAddNote(orderId: number, isi: string): boolean {
  const state = loadState();
  const found = state.orders.find((o) => o.id === orderId);
  if (!found) return false;
  found.catatan_tim = isi;
  found.catatan.unshift({
    id: found.catatan.length + 1,
    penulis_nama: "Mas Ilham (Demo)",
    isi,
    dibuat_at: new Date().toISOString(),
  });
  saveState(state);
  return true;
}

export function demoAssignShipments(
  pesananIds: number[],
  ekspedisiKode: string,
): AssignShipmentsResult {
  const state = loadState();
  const useOrderRequested = ekspedisiKode.trim().toUpperCase() === "SESUAI_PESANAN";
  const hasil: AssignShipmentsResult["hasil"] = [];
  let berhasil = 0;
  let gagal = 0;

  for (const id of pesananIds) {
    const order = state.orders.find((o) => o.id === id);
    if (!order || order.status !== "diproses_admin") {
      gagal += 1;
      hasil.push({
        pesanan_id: id,
        status: "gagal",
        error: { code: "INVALID_TRANSITION", message: "Status pesanan tidak valid." },
      });
      continue;
    }
    if (order.ada_tinjauan_terbuka) {
      gagal += 1;
      hasil.push({
        pesanan_id: id,
        status: "gagal",
        error: { code: "REVIEW_PENDING", message: "Pesanan memiliki baris tinjauan terbuka." },
      });
      continue;
    }

    const effectiveKode = useOrderRequested
      ? normalizeEkspedisiKode(order.pengiriman.ekspedisi) ?? "JNT_EXPRESS"
      : ekspedisiKode;

    const validation = validateEkspedisiForOrder({
      kanal: order.kanal as KanalSimulasi,
      ekspedisiDiminta: order.pengiriman.ekspedisi,
      ekspedisiDipilihKode: effectiveKode,
    });

    if (!validation.valid) {
      gagal += 1;
      hasil.push({
        pesanan_id: id,
        status: "gagal",
        error: {
          code: validation.code ?? "VALIDATION_FAILED",
          message: validation.message ?? "Ekspedisi tidak valid untuk pesanan ini.",
        },
      });
      continue;
    }

    const rule = findEkspedisiRule(effectiveKode);
    const namaEksp = rule?.nama ?? effectiveKode;
    const short = effectiveKode.replace(/[^A-Z]/g, "").slice(0, 4) || "EXP";
    const rand = Math.floor(Math.random() * 0xffffffff)
      .toString(16)
      .toUpperCase()
      .padStart(8, "0");
    const resi = `AGF-RSI-${short}-${rand}`;
    const diaturOleh = useOrderRequested ? "marketplace" : "internal";

    order.status = "menunggu_diresi";
    order.status_label = STATUS_LABELS["menunggu_diresi"];
    order.versi += 1;
    order.pengiriman = {
      ekspedisi: namaEksp,
      status: "menunggu_diresi",
      resi,
      diatur_oleh: diaturOleh,
    };
    order.status_log.push({
      id: order.status_log.length + 1,
      dari_status: "diproses_admin",
      ke_status: "menunggu_diresi",
      sumber: "staf",
      alasan: order.terlambat
        ? `Atur pengiriman (${namaEksp} · diatur ${diaturOleh === "marketplace" ? "Marketplace" : "Internal"}) — lewat batas kirim ${order.lewat_jam ?? 1} jam`
        : `Atur pengiriman (${namaEksp} · diatur ${diaturOleh === "marketplace" ? "Marketplace" : "Internal"})`,
      waktu: new Date().toISOString(),
    });
    berhasil += 1;
    hasil.push({ pesanan_id: id, status: "berhasil", status_baru: "menunggu_diresi", resi });
  }

  saveState(state);
  return { ringkasan: { berhasil, gagal }, hasil };
}

export function demoScanResi(
  kode: string,
): { ok: true; data: ScanResiResult } | { ok: false; code: string; message: string } {
  const norm = kode.trim().toUpperCase();
  if (norm.startsWith("AGF-BCH-") || norm.startsWith("BATCH-")) {
    return { ok: false, code: "WRONG_CODE_TYPE", message: "Kode ini bukan QR resi." };
  }
  if (!norm.startsWith("AGF-RSI-")) {
    return {
      ok: false,
      code: "WRONG_CODE_TYPE",
      message: "Format kode QR resi tidak dikenali (gunakan AGF-RSI-...).",
    };
  }

  const state = loadState();
  const order = state.orders.find((o) => o.pengiriman.resi?.toUpperCase() === norm);
  if (!order) {
    return { ok: false, code: "NOT_FOUND", message: `Resi ${norm} tidak ditemukan.` };
  }

  if (order.status === "sudah_diresi") {
    return {
      ok: true,
      data: {
        pesanan_id: order.id,
        status_sebelum: "sudah_diresi",
        status_sesudah: "sudah_diresi",
        perubahan: false,
      },
    };
  }

  const prev = order.status;
  order.status = "sudah_diresi";
  order.status_label = STATUS_LABELS["sudah_diresi"];
  order.pengiriman.status = "sudah_diresi";
  order.versi += 1;
  order.status_log.push({
    id: order.status_log.length + 1,
    dari_status: prev,
    ke_status: "sudah_diresi",
    sumber: "staf",
    alasan: "Scan QR resi",
    waktu: new Date().toISOString(),
  });
  saveState(state);

  return {
    ok: true,
    data: {
      pesanan_id: order.id,
      status_sebelum: prev,
      status_sesudah: "sudah_diresi",
      perubahan: true,
    },
  };
}

export function demoAdvanceOrderStatus(
  orderId: number,
  keStatus: StatusPesanan,
  alasan: string,
): boolean {
  const state = loadState();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return false;
  const prev = order.status;
  order.status = keStatus;
  order.status_label = STATUS_LABELS[keStatus];
  order.pengiriman.status = keStatus;
  if (keStatus === "dikirim" || keStatus === "selesai") {
    order.terlambat = false;
  }
  order.versi += 1;
  order.status_log.push({
    id: order.status_log.length + 1,
    dari_status: prev,
    ke_status: keStatus,
    sumber: "staf",
    alasan,
    waktu: new Date().toISOString(),
  });
  saveState(state);
  return true;
}

export function demoTrackResi(resi: string): TrackPackageResult | null {
  const norm = resi.trim().toUpperCase();
  const state = loadState();
  const order = state.orders.find((o) => o.pengiriman.resi?.toUpperCase() === norm);
  if (!order) return null;
  return {
    resi: order.pengiriman.resi!,
    ekspedisi: order.pengiriman.ekspedisi ?? "Ekspedisi Uji",
    status_saat_ini: order.status,
    riwayat: order.status_log.map((l) => ({
      status: l.ke_status,
      waktu: l.waktu,
      sumber: l.sumber,
    })),
  };
}

export function demoListReviewQueue(): ReviewQueueItem[] {
  return loadState().reviews.filter((r) => r.status === "terbuka");
}

export function demoResolveReview(reviewId: number, itemSku: string): boolean {
  const state = loadState();
  const rev = state.reviews.find((r) => r.id === reviewId && r.status === "terbuka");
  if (!rev) return false;
  rev.status = "selesai";
  const order = state.orders.find((o) => o.id === rev.pesananId);
  if (order) {
    order.ada_tinjauan_terbuka = false;
    order.versi += 1;
    for (const b of order.baris) {
      if (b.status_pemetaan === "tinjauan") {
        b.sku = itemSku;
        b.nama = `Produk Terpetakan (${itemSku})`;
        b.status_pemetaan = "terpetakan";
      }
    }
  }
  saveState(state);
  return true;
}

export function demoListRuns(): DemoSimRun[] {
  return loadState().runs;
}

export function demoRunSimulator(input: {
  kanal: KanalSimulasi;
  tokoKode: string;
  skenario: SimSkenario;
  jumlah: number;
  seed: number;
}): DemoSimRun {
  const state = loadState();
  const runId = state.nextRunId++;
  let baru = 0;
  let duplikat = 0;
  let tinjauan = 0;

  for (let i = 1; i <= input.jumlah; i++) {
    const idAsal = `${input.kanal.slice(0, 3).toUpperCase()}-${input.seed}-${String(i).padStart(4, "0")}`;
    const exists = state.orders.some((o) => o.id_asal === idAsal);
    if (exists && input.skenario === "duplikat") {
      duplikat += 1;
      continue;
    }

    const orderId = state.nextOrderId++;
    const isUnknownSku = input.skenario === "sku_tak_dikenal";
    const isLate = input.skenario === "instant_sameday";
    const status: StatusPesanan =
      input.skenario === "batal"
        ? "dibatalkan"
        : input.skenario === "belum_dibayar"
          ? "belum_dibayar"
          : "diproses_admin";

    const newOrder: DemoOrderInternal = {
      id: orderId,
      id_asal: exists ? `${idAsal}-${orderId}` : idAsal,
      kanal: input.kanal,
      toko: {
        id: input.kanal === "shopee" ? 1 : input.kanal === "tiktok" ? 2 : 3,
        kode: input.tokoKode,
        nama: `AGF Simulasi ${input.kanal.toUpperCase()}`,
        mode_uji: true,
      },
      status,
      status_label: STATUS_LABELS[status],
      batas_kirim: isLate ? hoursFromNow(-3) : hoursFromNow(16),
      terlambat: isLate,
      lewat_jam: isLate ? 3 : null,
      versi: 1,
      ada_tinjauan_terbuka: isUnknownSku,
      catatan_tim: null,
      pembayaran: {
        metode: status === "belum_dibayar" ? "Pending" : "Prepaid",
        total: 35000,
      },
      penerima: {
        kota: "Bandung",
        nama: "Pe**** ***",
        hp: "08xx-xxxx-1234",
        alamat: "Jl. *** (terlindungi)",
      },
      pii_nama: "Pembeli Simulasi",
      pii_hp: "081200001234",
      pii_alamat: "Jl. Simulasi AGF No. 1, Bandung",
      pii_terbuka: false,
      pengiriman: {
        ekspedisi: isLate
          ? "GoSend Same Day"
          : input.kanal === "shopee"
            ? "SPX Standard"
            : input.kanal === "tiktok"
              ? "J&T Express"
              : "JNE Reguler",
        status: "belum_diatur",
        resi: null,
        diatur_oleh: "marketplace",
      },
      baris: [
        {
          id: orderId * 10,
          listing_id_asal: isUnknownSku
            ? `UNK-${input.seed}-${i}`
            : `${input.kanal.slice(0, 3).toUpperCase()}-AGF-EC-BK-M`,
          sku: isUnknownSku ? null : "AGF-EC-BK-M",
          nama: isUnknownSku ? null : "AGF Everyday Crew — Hitam (M)",
          qty: 1,
          harga: 35000,
          status_pemetaan: isUnknownSku ? "tinjauan" : "terpetakan",
        },
      ],
      waktu: {
        order: new Date().toISOString(),
        dibayar: status === "belum_dibayar" ? null : new Date().toISOString(),
      },
      status_log: [
        {
          id: 1,
          dari_status: null,
          ke_status: status,
          sumber: "simulator",
          alasan: `Run simulator #${runId} (${input.skenario})`,
          waktu: new Date().toISOString(),
        },
      ],
      catatan: [],
    };

    state.orders.unshift(newOrder);
    if (isUnknownSku) {
      tinjauan += 1;
      state.reviews.unshift({
        id: orderId,
        barisId: orderId * 10,
        pesananId: orderId,
        tokoId: newOrder.toko.id,
        tokoKode: input.tokoKode,
        kanal: input.kanal,
        idAsal: newOrder.id_asal,
        listingIdAsal: `UNK-${input.seed}-${i}`,
        alasan: "sku_tak_dikenal",
        status: "terbuka",
        pesananVersi: 1,
      });
    } else {
      baru += 1;
    }
  }

  const run: DemoSimRun = {
    id: runId,
    kanal: input.kanal,
    tokoKode: input.tokoKode,
    skenario: input.skenario,
    seed: input.seed,
    jumlahBaru: baru,
    jumlahDuplikat: duplikat,
    jumlahTinjauan: tinjauan,
    jumlahGagal: 0,
    status: "selesai",
    mulaiAt: new Date().toISOString(),
  };

  state.runs.unshift(run);
  state.lastSyncAt = new Date().toISOString();
  saveState(state);
  return run;
}
