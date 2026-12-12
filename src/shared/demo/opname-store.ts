import {
  computeStokAkhir,
  type AgfCategory,
  type AgfSeries,
  type OpnameSession,
  type PoMasukRecord,
  type PromosiRecord,
  type StockItem,
} from "@/modules/inventory/domain/stock-opname";

export interface OpnameState {
  items: StockItem[];
  poRecords: PoMasukRecord[];
  promosiRecords: PromosiRecord[];
  sessions: OpnameSession[];
  nextSessionId: number;
  nextPoId: number;
  nextPromosiId: number;
}

const STORAGE_KEY = "agf_opname_as_is_v2";

function makeItem(input: {
  id: number;
  sku: string;
  nama: string;
  seri: AgfSeries;
  kategori: AgfCategory;
  vendor?: string;
  lokasiRak: string;
  hpp: number;
  hargaNormal: number;
  stokAwal: number;
  masukPo: number;
  shopee: number;
  tiktokTokped: number;
  waOffline?: number;
  toco?: number;
  promosi?: number;
  adjustment?: number;
  stokMinimum?: number;
  selisihTerakhir?: number;
}): StockItem {
  const keluar = {
    shopee: input.shopee,
    tiktokTokped: input.tiktokTokped,
    waOffline: input.waOffline ?? 0,
    toco: input.toco ?? 0,
    promosi: input.promosi ?? 0,
  };
  const adjustment = input.adjustment ?? 0;
  const stokSistem = computeStokAkhir({
    stokAwal: input.stokAwal,
    masukPo: input.masukPo,
    keluar,
    adjustment,
  });

  return {
    id: input.id,
    sku: input.sku,
    nama: input.nama,
    seri: input.seri,
    kategori: input.kategori,
    vendor: input.vendor ?? "Aurora",
    lokasiRak: input.lokasiRak,
    hpp: input.hpp,
    hargaNormal: input.hargaNormal,
    stokAwal: input.stokAwal,
    masukPo: input.masukPo,
    keluar,
    adjustment,
    stokSistem,
    stokMinimum: input.stokMinimum ?? 10,
    terakhirOpnameAt: "2026-08-05T14:00:00+07:00",
    selisihTerakhir: input.selisihTerakhir ?? adjustment,
  };
}

function createInitialState(): OpnameState {
  // Data representatif langsung dari Google Sheets AS-IS AGF (Tab Inventory, PO, Promosi, Tabel Referensi)
  const items: StockItem[] = [
    // ANKLE SERIES (Ankle Motif)
    makeItem({
      id: 1,
      sku: "ANK-CSM",
      nama: "Color Shape Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      lokasiRak: "RAK-A1",
      hpp: 3800,
      hargaNormal: 40000,
      stokAwal: 7,
      masukPo: 24,
      shopee: 6,
      tiktokTokped: 2,
      adjustment: 0,
    }),
    makeItem({
      id: 2,
      sku: "ANK-DLM",
      nama: "Dark Linear Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      lokasiRak: "RAK-A1",
      hpp: 3400,
      hargaNormal: 40000,
      stokAwal: 8,
      masukPo: 24,
      shopee: 6,
      tiktokTokped: 2,
      adjustment: 1,
      selisihTerakhir: 1,
    }),
    makeItem({
      id: 3,
      sku: "ANK-LPM",
      nama: "Let's Play Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      lokasiRak: "RAK-A1",
      hpp: 3400,
      hargaNormal: 40000,
      stokAwal: 8,
      masukPo: 24,
      shopee: 5,
      tiktokTokped: 1,
      adjustment: -1,
      selisihTerakhir: -1,
    }),
    makeItem({
      id: 4,
      sku: "ANK-PNM",
      nama: "Pinin Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      lokasiRak: "RAK-A2",
      hpp: 3600,
      hargaNormal: 40000,
      stokAwal: 9,
      masukPo: 24,
      shopee: 6,
      tiktokTokped: 1,
      adjustment: 0,
    }),
    makeItem({
      id: 5,
      sku: "ANK-PPM",
      nama: "Papap Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      lokasiRak: "RAK-A2",
      hpp: 3700,
      hargaNormal: 40000,
      stokAwal: 16,
      masukPo: 12,
      shopee: 7,
      tiktokTokped: 0,
      adjustment: 0,
    }),
    makeItem({
      id: 6,
      sku: "ANK-ZBM",
      nama: "Zebra Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      lokasiRak: "RAK-A2",
      hpp: 3600,
      hargaNormal: 40000,
      stokAwal: 22,
      masukPo: 0,
      shopee: 7,
      tiktokTokped: 1,
      adjustment: 0,
    }),

    // ANKLE PLAIN SERIES (Ankle Plain)
    makeItem({
      id: 7,
      sku: "APL-BLK",
      nama: "Black Mini",
      seri: "ANKLE PLAIN SERIES",
      kategori: "Ankle Plain",
      lokasiRak: "RAK-B1",
      hpp: 3400,
      hargaNormal: 20000,
      stokAwal: 3,
      masukPo: 0,
      shopee: 3,
      tiktokTokped: 0,
      adjustment: -1,
      selisihTerakhir: -1,
    }),
    makeItem({
      id: 8,
      sku: "APL-CHC",
      nama: "Choco Mini",
      seri: "ANKLE PLAIN SERIES",
      kategori: "Ankle Plain",
      lokasiRak: "RAK-B1",
      hpp: 4000,
      hargaNormal: 20000,
      stokAwal: 17,
      masukPo: 0,
      shopee: 0,
      tiktokTokped: 0,
    }),

    // CASUAL PLAIN SERIES (AGF True & Casual Plain)
    makeItem({
      id: 9,
      sku: "1151-AGFBL",
      nama: "AGF True Black",
      seri: "CASUAL PLAIN SERIES",
      kategori: "AGF True",
      lokasiRak: "RAK-C1",
      hpp: 4300,
      hargaNormal: 34567,
      stokAwal: 11,
      masukPo: 12,
      shopee: 3,
      tiktokTokped: 4,
      promosi: 1,
    }),
    makeItem({
      id: 10,
      sku: "1159-AGFWHT",
      nama: "AGF True White",
      seri: "CASUAL PLAIN SERIES",
      kategori: "AGF True",
      lokasiRak: "RAK-C1",
      hpp: 4400,
      hargaNormal: 34567,
      stokAwal: 5,
      masukPo: 0,
      shopee: 1,
      tiktokTokped: 1,
      promosi: 1,
    }),
    makeItem({
      id: 11,
      sku: "CPL-CHC",
      nama: "Plain Choco",
      seri: "CASUAL PLAIN SERIES",
      kategori: "Casual Plain",
      lokasiRak: "RAK-C2",
      hpp: 4700,
      hargaNormal: 25000,
      stokAwal: 14,
      masukPo: 0,
      shopee: 1,
      tiktokTokped: 2,
    }),
    makeItem({
      id: 12,
      sku: "CPL-NVY",
      nama: "Plain Navy",
      seri: "CASUAL PLAIN SERIES",
      kategori: "Casual Plain",
      lokasiRak: "RAK-C2",
      hpp: 4400,
      hargaNormal: 25000,
      stokAwal: 14,
      masukPo: 0,
      shopee: 2,
      tiktokTokped: 1,
    }),

    // CASUAL SERIES (Casual Motif)
    makeItem({
      id: 13,
      sku: "CSL-VLC",
      nama: "Velocity",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      lokasiRak: "RAK-D1",
      hpp: 4700,
      hargaNormal: 45000,
      stokAwal: 14,
      masukPo: 24,
      shopee: 12,
      tiktokTokped: 4,
    }),
    makeItem({
      id: 14,
      sku: "CSL-NBS",
      nama: "Navy Brown Stripes",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      lokasiRak: "RAK-D1",
      hpp: 4600,
      hargaNormal: 45000,
      stokAwal: 9,
      masukPo: 24,
      shopee: 10,
      tiktokTokped: 3,
    }),
    makeItem({
      id: 15,
      sku: "CSL-CTC",
      nama: "Cotton Candy",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      lokasiRak: "RAK-D2",
      hpp: 4700,
      hargaNormal: 45000,
      stokAwal: 0,
      masukPo: 24,
      shopee: 8,
      tiktokTokped: 2,
    }),
    makeItem({
      id: 16,
      sku: "123-NP",
      nama: "Navy Playground",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      lokasiRak: "RAK-D2",
      hpp: 6000,
      hargaNormal: 45000,
      stokAwal: 118,
      masukPo: 0,
      shopee: 6,
      tiktokTokped: 1,
      promosi: 1,
    }),
    makeItem({
      id: 17,
      sku: "CSL-TRY",
      nama: "TryTriangle",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      lokasiRak: "RAK-D3",
      hpp: 4600,
      hargaNormal: 45000,
      stokAwal: 8,
      masukPo: 24,
      shopee: 5,
      tiktokTokped: 2,
    }),
    makeItem({
      id: 18,
      sku: "CSL-VLB",
      nama: "Veloblue",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      lokasiRak: "RAK-D3",
      hpp: 5000,
      hargaNormal: 45000,
      stokAwal: 6,
      masukPo: 24,
      shopee: 4,
      tiktokTokped: 0,
      promosi: 1,
    }),

    // MONOCHROME SERIES (Casual Motif - Monochrome)
    makeItem({
      id: 19,
      sku: "MNC-OSR",
      nama: "Osiris",
      seri: "MONOCHROME SERIES",
      kategori: "Casual Motif - Monochrome",
      lokasiRak: "RAK-E1",
      hpp: 6000,
      hargaNormal: 45000,
      stokAwal: 102,
      masukPo: 0,
      shopee: 8,
      tiktokTokped: 3,
    }),
    makeItem({
      id: 20,
      sku: "213-MS",
      nama: "Mono Sprinkles",
      seri: "MONOCHROME SERIES",
      kategori: "Casual Motif - Monochrome",
      lokasiRak: "RAK-E1",
      hpp: 4800,
      hargaNormal: 45000,
      stokAwal: 26,
      masukPo: 0,
      shopee: 5,
      tiktokTokped: 1,
    }),
    makeItem({
      id: 21,
      sku: "MNC-MCP",
      nama: "Mono Capito",
      seri: "MONOCHROME SERIES",
      kategori: "Casual Motif - Monochrome",
      lokasiRak: "RAK-E1",
      hpp: 4600,
      hargaNormal: 45000,
      stokAwal: 10,
      masukPo: 0,
      shopee: 4,
      tiktokTokped: 1,
    }),

    // WUDHU SERIES (Wudhu)
    makeItem({
      id: 22,
      sku: "WDH-HTM",
      nama: "Wudhu Hitam",
      seri: "WUDHU SERIES",
      kategori: "Wudhu",
      lokasiRak: "RAK-F1",
      hpp: 4500,
      hargaNormal: 40000,
      stokAwal: 19,
      masukPo: 0,
      shopee: 3,
      tiktokTokped: 1,
    }),
    makeItem({
      id: 23,
      sku: "WDH-NVY",
      nama: "Wudhu Navy",
      seri: "WUDHU SERIES",
      kategori: "Wudhu",
      lokasiRak: "RAK-F1",
      hpp: 4500,
      hargaNormal: 40000,
      stokAwal: 21,
      masukPo: 0,
      shopee: 2,
      tiktokTokped: 0,
    }),

    // TAWAS (60ml & 100ml)
    makeItem({
      id: 24,
      sku: "TWS-BVG60",
      nama: "Bvgatreme 60ml",
      seri: "TAWAS",
      kategori: "Tawas 60ml",
      vendor: "Tawas Lab",
      lokasiRak: "RAK-T1",
      hpp: 8500,
      hargaNormal: 24000,
      stokAwal: 10,
      masukPo: 0,
      shopee: 2,
      tiktokTokped: 0,
      stokMinimum: 5,
    }),
    makeItem({
      id: 25,
      sku: "TWS-MMG100",
      nama: "Mamagi 100ml",
      seri: "TAWAS",
      kategori: "Tawas 100ml",
      vendor: "Tawas Lab",
      lokasiRak: "RAK-T1",
      hpp: 11000,
      hargaNormal: 29000,
      stokAwal: 9,
      masukPo: 0,
      shopee: 1,
      tiktokTokped: 0,
      stokMinimum: 5,
    }),
  ];

  const poRecords: PoMasukRecord[] = [
    {
      id: 1,
      tanggal: "2026-08-04",
      noBatch: 1,
      catatan: "oven aurora tgl 3 agustus duluan",
      vendor: "Aurora",
      sku: "CSL-CTC",
      namaArtikel: "Cotton Candy",
      kategori: "Casual Motif",
      hpp: 4700,
      qty: 24,
      total: 112800,
    },
    {
      id: 2,
      tanggal: "2026-08-05",
      noBatch: 2,
      catatan: "oven aurora tgl 3 agustus",
      vendor: "Aurora",
      sku: "ANK-CSM",
      namaArtikel: "Color Shape Mini",
      kategori: "Ankle Motif",
      hpp: 3800,
      qty: 24,
      total: 91200,
    },
    {
      id: 3,
      tanggal: "2026-08-05",
      noBatch: 2,
      catatan: "oven aurora tgl 3 agustus",
      vendor: "Aurora",
      sku: "ANK-DLM",
      namaArtikel: "Dark Linear Mini",
      kategori: "Ankle Motif",
      hpp: 3400,
      qty: 24,
      total: 81600,
    },
    {
      id: 4,
      tanggal: "2026-08-05",
      noBatch: 2,
      catatan: "oven aurora tgl 3 agustus",
      vendor: "Aurora",
      sku: "CSL-VLC",
      namaArtikel: "Velocity",
      kategori: "Casual Motif",
      hpp: 4700,
      qty: 24,
      total: 112800,
    },
    {
      id: 5,
      tanggal: "2026-08-05",
      noBatch: 2,
      catatan: "oven aurora tgl 3 agustus",
      vendor: "Aurora",
      sku: "CSL-NBS",
      namaArtikel: "Navy Brown Stripes",
      kategori: "Casual Motif",
      hpp: 4600,
      qty: 24,
      total: 110400,
    },
    {
      id: 6,
      tanggal: "2026-08-08",
      noBatch: 3,
      catatan: "oven aurora tgl 6 agustus",
      vendor: "Aurora",
      sku: "ANK-PPM",
      namaArtikel: "Papap Mini",
      kategori: "Ankle Motif",
      hpp: 3700,
      qty: 12,
      total: 44400,
    },
    {
      id: 7,
      tanggal: "2026-08-08",
      noBatch: 3,
      catatan: "oven aurora tgl 6 agustus",
      vendor: "Aurora",
      sku: "1151-AGFBL",
      namaArtikel: "AGF True Black",
      kategori: "AGF True",
      hpp: 4300,
      qty: 12,
      total: 51600,
    },
  ];

  const promosiRecords: PromosiRecord[] = [
    {
      id: 1,
      tanggal: "2026-08-14",
      no: 1,
      deskripsi: "free stuf iam ( panjat pinang )",
      sku: "123-NP",
      namaArtikel: "Navy Playground",
      kategori: "Casual Motif",
      hpp: 6000,
      qty: 1,
      total: 6000,
    },
    {
      id: 2,
      tanggal: "2026-08-14",
      no: 1,
      deskripsi: "free stuf iam ( panjat pinang )",
      sku: "CSL-VLB",
      namaArtikel: "Veloblue",
      kategori: "Casual Motif",
      hpp: 5000,
      qty: 1,
      total: 5000,
    },
    {
      id: 3,
      tanggal: "2026-08-14",
      no: 1,
      deskripsi: "free stuf iam ( panjat pinang )",
      sku: "1159-AGFWHT",
      namaArtikel: "AGF True White",
      kategori: "AGF True",
      hpp: 4400,
      qty: 1,
      total: 4400,
    },
    {
      id: 4,
      tanggal: "2026-08-14",
      no: 1,
      deskripsi: "free stuf iam ( panjat pinang )",
      sku: "1151-AGFBL",
      namaArtikel: "AGF True Black",
      kategori: "AGF True",
      hpp: 4300,
      qty: 1,
      total: 4300,
    },
  ];

  const sessions: OpnameSession[] = [
    {
      id: 1,
      kodeSesi: "OPN-202608-001",
      periode: "Agustus 2026 · Cek Mingguan 1",
      lokasi: "Gudang Utama AGF — Rak A & B (Ankle)",
      dibuatOleh: "Tim Gudang",
      dibuatPada: "2026-08-05T15:30:00+07:00",
      status: "menunggu_approval",
      catatanApproval: null,
      diputuskanOleh: null,
      diputuskanPada: null,
      lines: [
        {
          itemId: 2,
          sku: "ANK-DLM",
          nama: "Dark Linear Mini",
          seri: "ANKLE SERIES",
          kategori: "Ankle Motif",
          lokasiRak: "RAK-A1",
          hpp: 3400,
          stokSistem: 25,
          stokFisik: 26,
          selisih: 1,
          catatan: "Ada 1 pasang ekstra dari batch oven Aurora #2",
        },
        {
          itemId: 3,
          sku: "ANK-LPM",
          nama: "Let's Play Mini",
          seri: "ANKLE SERIES",
          kategori: "Ankle Motif",
          lokasiRak: "RAK-A1",
          hpp: 3400,
          stokSistem: 25,
          stokFisik: 24,
          selisih: -1,
          catatan: "1 pasang defect jahitan dipisahkan",
        },
        {
          itemId: 7,
          sku: "APL-BLK",
          nama: "Black Mini",
          seri: "ANKLE PLAIN SERIES",
          kategori: "Ankle Plain",
          lokasiRak: "RAK-B1",
          hpp: 3400,
          stokSistem: -1,
          stokFisik: 0,
          selisih: 1,
          catatan: "Stok sistem minus (-1), fisik kosong (0) — perlu koreksi Adj +1",
        },
      ],
    },
  ];

  return {
    items,
    poRecords,
    promosiRecords,
    sessions,
    nextSessionId: 2,
    nextPoId: 8,
    nextPromosiId: 5,
  };
}

let memoryState: OpnameState | null = null;

function readState(): OpnameState {
  if (typeof window === "undefined") {
    return memoryState ?? createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OpnameState;
      if (parsed && Array.isArray(parsed.items) && Array.isArray(parsed.poRecords)) {
        memoryState = parsed;
        return parsed;
      }
    }
  } catch {
    // fallback ke initial state
  }
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(next: OpnameState): void {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // abaikan jika storage penuh
    }
  }
}

export function opnameGetSnapshot(): OpnameState {
  return readState();
}

export function opnameReset(): OpnameState {
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

/**
 * Mencatat PO Masuk (Produksi Aurora / Vendor) — otomatis menambah kolom `Masuk`
 * dan menghitung ulang `Stok Akhir` seperti rumus SUMIFS(PO!...) di spreadsheet AS-IS.
 */
export function opnameRecordPoMasuk(input: {
  itemId: number;
  qty: number;
  catatan: string;
  vendor?: string;
  tanggal?: string;
}): OpnameState {
  const state = readState();
  const target = state.items.find((i) => i.id === input.itemId);
  if (!target || input.qty <= 0) return state;

  const tanggal = input.tanggal || new Date().toISOString().slice(0, 10);
  const maxBatch = state.poRecords.reduce((acc, r) => Math.max(acc, r.noBatch), 0);
  const record: PoMasukRecord = {
    id: state.nextPoId,
    tanggal,
    noBatch: maxBatch + 1,
    catatan: input.catatan.trim() || `PO masuk ${target.vendor}`,
    vendor: (input.vendor?.trim() || target.vendor) || "Aurora",
    sku: target.sku,
    namaArtikel: target.nama,
    kategori: target.kategori,
    hpp: target.hpp,
    qty: input.qty,
    total: target.hpp * input.qty,
  };

  const items = state.items.map((item) => {
    if (item.id !== target.id) return item;
    const masukPo = item.masukPo + input.qty;
    const stokSistem = computeStokAkhir({
      stokAwal: item.stokAwal,
      masukPo,
      keluar: item.keluar,
      adjustment: item.adjustment,
    });
    return { ...item, masukPo, stokSistem };
  });

  const next: OpnameState = {
    ...state,
    items,
    poRecords: [record, ...state.poRecords],
    nextPoId: state.nextPoId + 1,
  };
  saveState(next);
  return next;
}

/**
 * Mencatat Pengeluaran Promosi / Sample (non-sales) — otomatis menambah `keluar.promosi`
 * dan mengurangi `Stok Akhir` sesuai tab Promosi di spreadsheet AS-IS.
 */
export function opnameRecordPromosi(input: {
  itemId: number;
  qty: number;
  deskripsi: string;
  tanggal?: string;
}): OpnameState {
  const state = readState();
  const target = state.items.find((i) => i.id === input.itemId);
  if (!target || input.qty <= 0) return state;

  const tanggal = input.tanggal || new Date().toISOString().slice(0, 10);
  const maxNo = state.promosiRecords.reduce((acc, r) => Math.max(acc, r.no), 0);
  const record: PromosiRecord = {
    id: state.nextPromosiId,
    tanggal,
    no: maxNo + 1,
    deskripsi: input.deskripsi.trim() || "Sample / promosi internal",
    sku: target.sku,
    namaArtikel: target.nama,
    kategori: target.kategori,
    hpp: target.hpp,
    qty: input.qty,
    total: target.hpp * input.qty,
  };

  const items = state.items.map((item) => {
    if (item.id !== target.id) return item;
    const keluar = { ...item.keluar, promosi: item.keluar.promosi + input.qty };
    const stokSistem = computeStokAkhir({
      stokAwal: item.stokAwal,
      masukPo: item.masukPo,
      keluar,
      adjustment: item.adjustment,
    });
    return { ...item, keluar, stokSistem };
  });

  const next: OpnameState = {
    ...state,
    items,
    promosiRecords: [record, ...state.promosiRecords],
    nextPromosiId: state.nextPromosiId + 1,
  };
  saveState(next);
  return next;
}

export function opnameCreateSession(input: {
  lokasi: string;
  dibuatOleh: string;
  seriFilter?: AgfSeries | "semua";
}): { state: OpnameState; sessionId: number } {
  const state = readState();
  const id = state.nextSessionId;
  const kode = `OPN-202608-${String(id).padStart(3, "0")}`;
  const selectedItems =
    input.seriFilter && input.seriFilter !== "semua"
      ? state.items.filter((i) => i.seri === input.seriFilter)
      : state.items;

  const newSession: OpnameSession = {
    id,
    kodeSesi: kode,
    periode: "Agustus 2026 · Hitung Fisik",
    lokasi: input.lokasi.trim() || "Gudang Utama AGF",
    dibuatOleh: input.dibuatOleh,
    dibuatPada: new Date().toISOString(),
    status: "draft",
    catatanApproval: null,
    diputuskanOleh: null,
    diputuskanPada: null,
    lines: selectedItems.map((item) => ({
      itemId: item.id,
      sku: item.sku,
      nama: item.nama,
      seri: item.seri,
      kategori: item.kategori,
      lokasiRak: item.lokasiRak,
      hpp: item.hpp,
      stokSistem: item.stokSistem,
      stokFisik: item.stokSistem,
      selisih: 0,
      catatan: "",
    })),
  };

  const next: OpnameState = {
    ...state,
    sessions: [newSession, ...state.sessions],
    nextSessionId: id + 1,
  };
  saveState(next);
  return { state: next, sessionId: id };
}

export function opnameUpdateLineCount(
  sessionId: number,
  itemId: number,
  stokFisik: number,
  catatan: string,
): OpnameState {
  const state = readState();
  const safeFisik = Number.isFinite(stokFisik) ? Math.max(0, Math.round(stokFisik)) : 0;

  const sessions = state.sessions.map((s) => {
    if (s.id !== sessionId || s.status !== "draft") return s;
    return {
      ...s,
      lines: s.lines.map((line) =>
        line.itemId === itemId
          ? {
              ...line,
              stokFisik: safeFisik,
              selisih: safeFisik - line.stokSistem,
              catatan,
            }
          : line,
      ),
    };
  });

  const next = { ...state, sessions };
  saveState(next);
  return next;
}

export function opnameSubmitForApproval(sessionId: number): OpnameState {
  const state = readState();
  const sessions = state.sessions.map((s) =>
    s.id === sessionId && s.status === "draft"
      ? { ...s, status: "menunggu_approval" as const }
      : s,
  );
  const next = { ...state, sessions };
  saveState(next);
  return next;
}

export function opnameDecideApproval(input: {
  sessionId: number;
  decision: "disetujui" | "ditolak";
  actorName: string;
  catatan: string;
}): OpnameState {
  const state = readState();
  const target = state.sessions.find((s) => s.id === input.sessionId);
  if (!target || target.status !== "menunggu_approval") return state;

  const now = new Date().toISOString();
  const sessions = state.sessions.map((s) =>
    s.id === input.sessionId
      ? {
          ...s,
          status: input.decision,
          catatanApproval: input.catatan.trim() || null,
          diputuskanOleh: input.actorName,
          diputuskanPada: now,
        }
      : s,
  );

  // Jika disetujui Owner, selisih otomatis ditambahkan ke kolom `Adj.` & memperbarui `Stok Akhir`
  let items = state.items;
  if (input.decision === "disetujui") {
    const lineMap = new Map(target.lines.map((l) => [l.itemId, l]));
    items = state.items.map((item) => {
      const line = lineMap.get(item.id);
      if (!line) return item;
      const delta = line.stokFisik - line.stokSistem;
      const adjustment = item.adjustment + delta;
      const stokSistem = computeStokAkhir({
        stokAwal: item.stokAwal,
        masukPo: item.masukPo,
        keluar: item.keluar,
        adjustment,
      });
      return {
        ...item,
        adjustment,
        stokSistem,
        selisihTerakhir: 0,
        terakhirOpnameAt: now,
      };
    });
  }

  const next = { ...state, items, sessions };
  saveState(next);
  return next;
}
