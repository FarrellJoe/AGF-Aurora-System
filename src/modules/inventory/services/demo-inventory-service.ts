import {
  canAccessInventoryModule,
  canAccessZona,
  canConductStockOpname,
  canViewHppAndMargin,
  evaluateStockApprovalPermission,
  getActiveAssignment,
} from "@/modules/auth-access/domain/portal-rbac";
import type { StaffSession } from "@/modules/auth-access/domain/types";
import { AppError, Errors } from "@/shared/errors/app-error";
import {
  computeOpnameSummary,
  computeStokAkhir,
  type AgfCategory,
  type AgfSeries,
  type OpnameAuditLog,
  type OpnameLine,
  type OpnameSession,
  type PoMasukRecord,
  type PromosiRecord,
  type StockItem,
  type StockMutationEntry,
  type StockZonaKode,
} from "../domain/stock-opname";

export interface InventoryWorkspaceState {
  items: StockItem[];
  poRecords: PoMasukRecord[];
  promosiRecords: PromosiRecord[];
  sessions: OpnameSession[];
  mutations: StockMutationEntry[];
  audits: OpnameAuditLog[];
  nextSessionId: number;
  nextPoId: number;
  nextPromosiId: number;
}

export interface SanitizedStockItem {
  id: number;
  sku: string;
  nama: string;
  seri: AgfSeries;
  kategori: AgfCategory;
  vendor: string;
  zonaKode: StockZonaKode;
  lokasiRak: string;
  hargaNormal: number;
  stokAwal: number;
  masukPo: number;
  keluar: StockItem["keluar"];
  adjustment: number;
  stokSistem: number;
  stokMinimum: number;
  terakhirOpnameAt: string;
  selisihTerakhir: number;
  hpp?: number;
}

export interface SanitizedOpnameLine {
  itemId: number;
  sku: string;
  nama: string;
  seri: AgfSeries;
  kategori: AgfCategory;
  lokasiRak: string;
  kodeBatch?: string | null;
  stokSistem: number;
  stokFisik: number;
  selisih: number;
  catatan: string;
  versi: number;
  riwayatRevisi: NonNullable<OpnameLine["riwayatRevisi"]>;
  hpp?: number;
}

export interface SanitizedOpnameSession {
  id: number;
  kodeSesi: string;
  periode: string;
  zonaKode: StockZonaKode;
  lokasi: string;
  dibuatOleh: string;
  dibuatOlehAccountId: number;
  dibuatPada: string;
  status: OpnameSession["status"];
  diajukanOlehAccountId: number | null;
  diajukanOlehNama: string | null;
  diajukanOlehPeran: string | null;
  diajukanPada: string | null;
  alasanPengajuan: string | null;
  buktiRef: string | null;
  catatanApproval: string | null;
  diputuskanOleh: string | null;
  diputuskanOlehAccountId: number | null;
  diputuskanOlehPeran: string | null;
  diputuskanPada: string | null;
  mutasiDibukukan: boolean;
  mutasiLedgerIds: string[];
  lines: SanitizedOpnameLine[];
  ringkasan: {
    totalSku: number;
    cocok: number;
    selisihItem: number;
    totalSelisihUnit: number;
    dampakNilaiHpp?: number;
  };
}

export interface SanitizedPoRecord {
  id: number;
  tanggal: string;
  noBatch: number;
  catatan: string;
  vendor: string;
  sku: string;
  namaArtikel: string;
  kategori: AgfCategory;
  qty: number;
  hpp?: number;
  total?: number;
}

export interface SanitizedPromosiRecord {
  id: number;
  tanggal: string;
  no: number;
  deskripsi: string;
  sku: string;
  namaArtikel: string;
  kategori: AgfCategory;
  qty: number;
  hpp?: number;
  total?: number;
}

export interface InventoryWorkspaceDto {
  mode: "demo";
  canViewHpp: boolean;
  canCount: boolean;
  canApprove: boolean;
  allowedZones: StockZonaKode[];
  activeZona: StockZonaKode | null;
  items: SanitizedStockItem[];
  poRecords: SanitizedPoRecord[];
  promosiRecords: SanitizedPromosiRecord[];
  sessions: SanitizedOpnameSession[];
  mutations: StockMutationEntry[];
  audits: OpnameAuditLog[];
}

function makeItem(input: {
  id: number;
  sku: string;
  nama: string;
  seri: AgfSeries;
  kategori: AgfCategory;
  zonaKode: StockZonaKode;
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
    zonaKode: input.zonaKode,
    lokasiRak: input.lokasiRak,
    hpp: input.hpp,
    hargaNormal: input.hargaNormal,
    stokAwal: input.stokAwal,
    masukPo: input.masukPo,
    keluar,
    adjustment,
    stokSistem,
    stokMinimum: input.stokMinimum ?? 10,
    terakhirOpnameAt: "2026-08-05T07:00:00.000Z",
    selisihTerakhir: input.selisihTerakhir ?? adjustment,
  };
}

function createInitialInventoryState(): InventoryWorkspaceState {
  const items: StockItem[] = [
    // Zona AGF-JADI (Gudang Barang Jadi AGF)
    makeItem({
      id: 1,
      sku: "ANK-CSM",
      nama: "Color Shape Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      zonaKode: "AGF-JADI",
      lokasiRak: "RAK-A1",
      hpp: 3800,
      hargaNormal: 40000,
      stokAwal: 7,
      masukPo: 24,
      shopee: 6,
      tiktokTokped: 2,
    }),
    makeItem({
      id: 2,
      sku: "ANK-DLM",
      nama: "Dark Linear Mini",
      seri: "ANKLE SERIES",
      kategori: "Ankle Motif",
      zonaKode: "AGF-JADI",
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
      zonaKode: "AGF-JADI",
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
      zonaKode: "AGF-JADI",
      lokasiRak: "RAK-A2",
      hpp: 3600,
      hargaNormal: 40000,
      stokAwal: 9,
      masukPo: 24,
      shopee: 6,
      tiktokTokped: 1,
    }),
    makeItem({
      id: 7,
      sku: "APL-BLK",
      nama: "Black Mini",
      seri: "ANKLE PLAIN SERIES",
      kategori: "Ankle Plain",
      zonaKode: "AGF-JADI",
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
      id: 9,
      sku: "1151-AGFBL",
      nama: "AGF True Black",
      seri: "CASUAL PLAIN SERIES",
      kategori: "AGF True",
      zonaKode: "AGF-JADI",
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
      id: 13,
      sku: "CSL-VLC",
      nama: "Velocity",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      zonaKode: "AGF-JADI",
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
      zonaKode: "AGF-JADI",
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
      zonaKode: "AGF-JADI",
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
      zonaKode: "AGF-JADI",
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
      id: 19,
      sku: "MNC-OSR",
      nama: "Osiris",
      seri: "MONOCHROME SERIES",
      kategori: "Casual Motif - Monochrome",
      zonaKode: "AGF-JADI",
      lokasiRak: "RAK-E1",
      hpp: 6000,
      hargaNormal: 45000,
      stokAwal: 102,
      masukPo: 0,
      shopee: 8,
      tiktokTokped: 3,
    }),
    makeItem({
      id: 22,
      sku: "WDH-HTM",
      nama: "Wudhu Hitam",
      seri: "WUDHU SERIES",
      kategori: "Wudhu",
      zonaKode: "AGF-JADI",
      lokasiRak: "RAK-F1",
      hpp: 4500,
      hargaNormal: 40000,
      stokAwal: 19,
      masukPo: 0,
      shopee: 3,
      tiktokTokped: 1,
    }),
    makeItem({
      id: 24,
      sku: "TWS-BVG60",
      nama: "Bvgatreme 60ml",
      seri: "TAWAS",
      kategori: "Tawas 60ml",
      vendor: "Tawas Lab",
      zonaKode: "AGF-JADI",
      lokasiRak: "RAK-T1",
      hpp: 8500,
      hargaNormal: 24000,
      stokAwal: 10,
      masukPo: 0,
      shopee: 2,
      tiktokTokped: 0,
      stokMinimum: 5,
    }),
    // Zona AUR-WIP (WIP Produksi Aurora — terpisah dari Gudang AGF-JADI)
    makeItem({
      id: 31,
      sku: "WIP-CSL-VLC",
      nama: "WIP Rajut Velocity (Belum Oven)",
      seri: "CASUAL SERIES",
      kategori: "Casual Motif",
      zonaKode: "AUR-WIP",
      lokasiRak: "AUR-WIP-01",
      hpp: 3100,
      hargaNormal: 45000,
      stokAwal: 48,
      masukPo: 24,
      shopee: 0,
      tiktokTokped: 0,
      stokMinimum: 12,
    }),
    makeItem({
      id: 32,
      sku: "WIP-WDH-HTM",
      nama: "WIP Rajut Wudhu Hitam (Di Obras)",
      seri: "WUDHU SERIES",
      kategori: "Wudhu",
      zonaKode: "AUR-WIP",
      lokasiRak: "AUR-WIP-02",
      hpp: 2900,
      hargaNormal: 40000,
      stokAwal: 24,
      masukPo: 0,
      shopee: 0,
      tiktokTokped: 0,
      stokMinimum: 12,
    }),
    // Zona AUR-BAHAN (Bahan Baku Aurora)
    makeItem({
      id: 41,
      sku: "BHN-PE-BLK",
      nama: "Benang PE Hitam (Cones)",
      seri: "PLAIN RIB SERIES",
      kategori: "Plain Rib",
      vendor: "Supplier Benang Bandung",
      zonaKode: "AUR-BAHAN",
      lokasiRak: "AUR-BHN-01",
      hpp: 18000,
      hargaNormal: 0,
      stokAwal: 40,
      masukPo: 10,
      shopee: 0,
      tiktokTokped: 0,
      stokMinimum: 15,
    }),
  ];

  const poRecords: PoMasukRecord[] = [
    {
      id: 1,
      tanggal: "2026-08-04",
      noBatch: 1,
      catatan: "Oven Aurora batch #1",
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
      catatan: "Oven Aurora batch #2",
      vendor: "Aurora",
      sku: "CSL-VLC",
      namaArtikel: "Velocity",
      kategori: "Casual Motif",
      hpp: 4700,
      qty: 24,
      total: 112800,
    },
  ];

  const promosiRecords: PromosiRecord[] = [
    {
      id: 1,
      tanggal: "2026-08-14",
      no: 1,
      deskripsi: "Sample konten produk",
      sku: "123-NP",
      namaArtikel: "Navy Playground",
      kategori: "Casual Motif",
      hpp: 6000,
      qty: 1,
      total: 6000,
    },
  ];

  const sessions: OpnameSession[] = [
    {
      id: 1,
      kodeSesi: "OPN-202608-001",
      periode: "Agustus 2026 · Cek Mingguan 1",
      zonaKode: "AGF-JADI",
      lokasi: "Gudang Barang Jadi AGF — Rak A & B",
      dibuatOleh: "Akun Uji Gudang AGF",
      dibuatOlehAccountId: 9003,
      dibuatPada: "2026-08-05T08:30:00.000Z",
      status: "menunggu_approval",
      diajukanOlehAccountId: 9003,
      diajukanOlehNama: "Akun Uji Gudang AGF",
      diajukanOlehPeran: "warehouse",
      diajukanPada: "2026-08-05T09:10:00.000Z",
      alasanPengajuan: "Selisih fisik hasil hitung mingguan Rak A & B",
      buktiRef: "FOTO-OPN-202608-001.jpg",
      catatanApproval: null,
      diputuskanOleh: null,
      diputuskanOlehAccountId: null,
      diputuskanOlehPeran: null,
      diputuskanPada: null,
      mutasiDibukukan: false,
      mutasiLedgerIds: [],
      lines: [
        {
          itemId: 2,
          sku: "ANK-DLM",
          nama: "Dark Linear Mini",
          seri: "ANKLE SERIES",
          kategori: "Ankle Motif",
          lokasiRak: "RAK-A1",
          kodeBatch: "B-0803-01",
          hpp: 3400,
          stokSistem: 25,
          stokFisik: 26,
          selisih: 1,
          catatan: "Ekstra 1 pasang dari batch oven #2",
          versi: 1,
          riwayatRevisi: [],
        },
        {
          itemId: 3,
          sku: "ANK-LPM",
          nama: "Let's Play Mini",
          seri: "ANKLE SERIES",
          kategori: "Ankle Motif",
          lokasiRak: "RAK-A1",
          kodeBatch: "B-0803-02",
          hpp: 3400,
          stokSistem: 25,
          stokFisik: 24,
          selisih: -1,
          catatan: "1 pasang defect jahitan dipisahkan",
          versi: 1,
          riwayatRevisi: [],
        },
        {
          itemId: 7,
          sku: "APL-BLK",
          nama: "Black Mini",
          seri: "ANKLE PLAIN SERIES",
          kategori: "Ankle Plain",
          lokasiRak: "RAK-B1",
          kodeBatch: "B-0806-01",
          hpp: 3400,
          stokSistem: -1,
          stokFisik: 0,
          selisih: 1,
          catatan: "Stok sistem minus (-1), fisik kosong (0)",
          versi: 1,
          riwayatRevisi: [],
        },
      ],
    },
    {
      id: 2,
      kodeSesi: "OPN-202608-002",
      periode: "Agustus 2026 · Opname Rak D (Draft)",
      zonaKode: "AGF-JADI",
      lokasi: "Gudang Barang Jadi AGF — Rak D",
      dibuatOleh: "Akun Uji Gudang AGF",
      dibuatOlehAccountId: 9003,
      dibuatPada: "2026-08-12T02:00:00.000Z",
      status: "draft",
      diajukanOlehAccountId: null,
      diajukanOlehNama: null,
      diajukanOlehPeran: null,
      diajukanPada: null,
      alasanPengajuan: null,
      buktiRef: null,
      catatanApproval: null,
      diputuskanOleh: null,
      diputuskanOlehAccountId: null,
      diputuskanOlehPeran: null,
      diputuskanPada: null,
      mutasiDibukukan: false,
      mutasiLedgerIds: [],
      lines: [
        {
          itemId: 13,
          sku: "CSL-VLC",
          nama: "Velocity",
          seri: "CASUAL SERIES",
          kategori: "Casual Motif",
          lokasiRak: "RAK-D1",
          kodeBatch: "B-0803-01",
          hpp: 4700,
          stokSistem: 22,
          stokFisik: 22,
          selisih: 0,
          catatan: "",
          versi: 1,
          riwayatRevisi: [],
        },
        {
          itemId: 14,
          sku: "CSL-NBS",
          nama: "Navy Brown Stripes",
          seri: "CASUAL SERIES",
          kategori: "Casual Motif",
          lokasiRak: "RAK-D1",
          kodeBatch: "B-0803-02",
          hpp: 4600,
          stokSistem: 20,
          stokFisik: 19,
          selisih: -1,
          catatan: "1 pasang perlu verifikasi ulang di rak bawah",
          versi: 1,
          riwayatRevisi: [],
        },
      ],
    },
    {
      id: 3,
      kodeSesi: "OPN-202608-AUR-001",
      periode: "Agustus 2026 · Opname WIP Aurora",
      zonaKode: "AUR-WIP",
      lokasi: "WIP Produksi Aurora",
      dibuatOleh: "Akun Uji Gudang Aurora",
      dibuatOlehAccountId: 9004,
      dibuatPada: "2026-08-12T03:00:00.000Z",
      status: "draft",
      diajukanOlehAccountId: null,
      diajukanOlehNama: null,
      diajukanOlehPeran: null,
      diajukanPada: null,
      alasanPengajuan: null,
      buktiRef: null,
      catatanApproval: null,
      diputuskanOleh: null,
      diputuskanOlehAccountId: null,
      diputuskanOlehPeran: null,
      diputuskanPada: null,
      mutasiDibukukan: false,
      mutasiLedgerIds: [],
      lines: [
        {
          itemId: 31,
          sku: "WIP-CSL-VLC",
          nama: "WIP Rajut Velocity (Belum Oven)",
          seri: "CASUAL SERIES",
          kategori: "Casual Motif",
          lokasiRak: "AUR-WIP-01",
          kodeBatch: "B-0809-01",
          hpp: 3100,
          stokSistem: 72,
          stokFisik: 72,
          selisih: 0,
          catatan: "",
          versi: 1,
          riwayatRevisi: [],
        },
      ],
    },
  ];

  return {
    items,
    poRecords,
    promosiRecords,
    sessions,
    mutations: [],
    audits: [],
    nextSessionId: 4,
    nextPoId: 3,
    nextPromosiId: 2,
  };
}

const globalForInv = globalThis as typeof globalThis & {
  __agfDemoInventoryState?: InventoryWorkspaceState;
};

function getState(): InventoryWorkspaceState {
  if (!globalForInv.__agfDemoInventoryState) {
    globalForInv.__agfDemoInventoryState = createInitialInventoryState();
  }
  return globalForInv.__agfDemoInventoryState;
}

export function resetDemoInventoryState(): InventoryWorkspaceState {
  globalForInv.__agfDemoInventoryState = createInitialInventoryState();
  return globalForInv.__agfDemoInventoryState;
}

function assertDemoMode(session: StaffSession): void {
  if (session.mode !== "demo") {
    throw new AppError(
      501,
      "LIVE_MODULE_UNAVAILABLE",
      "Backend PostgreSQL live untuk modul Stok & Opname belum dihubungkan. Data demo tidak ditampilkan pada sesi live.",
    );
  }
}

function sanitizeStateForSession(
  session: StaffSession,
  requestedZona?: StockZonaKode | null,
): InventoryWorkspaceDto {
  assertDemoMode(session);
  if (!canAccessInventoryModule(session)) {
    throw Errors.forbiddenRole("Peran aktif Anda tidak memiliki akses ke modul Stok & Opname.");
  }

  const active = getActiveAssignment(session)!;
  const allowHpp = canViewHppAndMargin(session);
  const allowedZones: StockZonaKode[] =
    active.peran === "owner"
      ? ["AGF-JADI", "AUR-WIP", "AUR-BAHAN"]
      : active.zonaKode
        ? [active.zonaKode]
        : [];

  if (requestedZona && !canAccessZona(session, requestedZona)) {
    throw Errors.forbiddenScope(
      `Akses ditolak: penugasan aktif Anda tidak mencakup zona ${requestedZona}.`,
    );
  }

  const state = getState();
  const effectiveZones = requestedZona ? [requestedZona] : allowedZones;

  const visibleItems: SanitizedStockItem[] = state.items
    .filter((i) => effectiveZones.includes(i.zonaKode ?? "AGF-JADI"))
    .map((item) => {
      const base: SanitizedStockItem = {
        id: item.id,
        sku: item.sku,
        nama: item.nama,
        seri: item.seri,
        kategori: item.kategori,
        vendor: item.vendor,
        zonaKode: item.zonaKode ?? "AGF-JADI",
        lokasiRak: item.lokasiRak,
        hargaNormal: item.hargaNormal,
        stokAwal: item.stokAwal,
        masukPo: item.masukPo,
        keluar: { ...item.keluar },
        adjustment: item.adjustment,
        stokSistem: item.stokSistem,
        stokMinimum: item.stokMinimum,
        terakhirOpnameAt: item.terakhirOpnameAt,
        selisihTerakhir: item.selisihTerakhir,
      };
      if (allowHpp) {
        base.hpp = item.hpp;
      }
      return base;
    });

  const visibleSessions: SanitizedOpnameSession[] = state.sessions
    .filter((s) => effectiveZones.includes(s.zonaKode ?? "AGF-JADI"))
    .map((s) => {
      const summary = computeOpnameSummary(s.lines);
      return {
        id: s.id,
        kodeSesi: s.kodeSesi,
        periode: s.periode,
        zonaKode: s.zonaKode ?? "AGF-JADI",
        lokasi: s.lokasi,
        dibuatOleh: s.dibuatOleh,
        dibuatOlehAccountId: s.dibuatOlehAccountId ?? 0,
        dibuatPada: s.dibuatPada,
        status: s.status,
        diajukanOlehAccountId: s.diajukanOlehAccountId ?? null,
        diajukanOlehNama: s.diajukanOlehNama ?? null,
        diajukanOlehPeran: s.diajukanOlehPeran ?? null,
        diajukanPada: s.diajukanPada ?? null,
        alasanPengajuan: s.alasanPengajuan ?? null,
        buktiRef: s.buktiRef ?? null,
        catatanApproval: s.catatanApproval,
        diputuskanOleh: s.diputuskanOleh,
        diputuskanOlehAccountId: s.diputuskanOlehAccountId ?? null,
        diputuskanOlehPeran: s.diputuskanOlehPeran ?? null,
        diputuskanPada: s.diputuskanPada,
        mutasiDibukukan: Boolean(s.mutasiDibukukan),
        mutasiLedgerIds: s.mutasiLedgerIds ?? [],
        lines: s.lines.map((line) => {
          const safeLine: SanitizedOpnameLine = {
            itemId: line.itemId,
            sku: line.sku,
            nama: line.nama,
            seri: line.seri,
            kategori: line.kategori,
            lokasiRak: line.lokasiRak,
            kodeBatch: line.kodeBatch ?? null,
            stokSistem: line.stokSistem,
            stokFisik: line.stokFisik,
            selisih: line.selisih,
            catatan: line.catatan,
            versi: line.versi ?? 1,
            riwayatRevisi: line.riwayatRevisi ?? [],
          };
          if (allowHpp) safeLine.hpp = line.hpp;
          return safeLine;
        }),
        ringkasan: {
          totalSku: summary.totalSku,
          cocok: summary.cocok,
          selisihItem: summary.selisihItem,
          totalSelisihUnit: summary.totalSelisihUnit,
          ...(allowHpp ? { dampakNilaiHpp: summary.dampakNilaiHpp } : {}),
        },
      };
    });

  const visiblePo: SanitizedPoRecord[] = (
    effectiveZones.includes("AGF-JADI") ? state.poRecords : []
  ).map((po) => ({
    id: po.id,
    tanggal: po.tanggal,
    noBatch: po.noBatch,
    catatan: po.catatan,
    vendor: po.vendor,
    sku: po.sku,
    namaArtikel: po.namaArtikel,
    kategori: po.kategori,
    qty: po.qty,
    ...(allowHpp ? { hpp: po.hpp, total: po.total } : {}),
  }));

  const visiblePromosi: SanitizedPromosiRecord[] = (
    effectiveZones.includes("AGF-JADI") ? state.promosiRecords : []
  ).map((pr) => ({
    id: pr.id,
    tanggal: pr.tanggal,
    no: pr.no,
    deskripsi: pr.deskripsi,
    sku: pr.sku,
    namaArtikel: pr.namaArtikel,
    kategori: pr.kategori,
    qty: pr.qty,
    ...(allowHpp ? { hpp: pr.hpp, total: pr.total } : {}),
  }));

  return {
    mode: "demo",
    canViewHpp: allowHpp,
    canCount: canConductStockOpname(session),
    canApprove: active.peran === "owner",
    allowedZones,
    activeZona: active.zonaKode,
    items: visibleItems,
    poRecords: visiblePo,
    promosiRecords: visiblePromosi,
    sessions: visibleSessions,
    mutations: state.mutations.filter((m) => effectiveZones.includes(m.zonaKode)),
    audits: state.audits.filter((a) => effectiveZones.includes(a.zonaKode)),
  };
}

export function getDemoInventoryWorkspace(
  session: StaffSession,
  requestedZona?: StockZonaKode | null,
): InventoryWorkspaceDto {
  return sanitizeStateForSession(session, requestedZona);
}

export function createDemoOpnameSession(
  session: StaffSession,
  input: { zonaKode?: StockZonaKode; lokasi?: string; seriFilter?: AgfSeries | "semua" },
): { workspace: InventoryWorkspaceDto; sessionId: number } {
  assertDemoMode(session);
  if (!canConductStockOpname(session)) {
    throw Errors.forbiddenRole("Hanya Staf Gudang atau Owner yang dapat membuat sesi opname.");
  }
  const active = getActiveAssignment(session)!;
  const targetZona: StockZonaKode = input.zonaKode ?? active.zonaKode ?? "AGF-JADI";
  if (!canAccessZona(session, targetZona)) {
    throw Errors.forbiddenScope(`Anda tidak berhak membuat sesi opname di zona ${targetZona}.`);
  }

  const state = getState();
  const zonaItems = state.items.filter((i) => (i.zonaKode ?? "AGF-JADI") === targetZona);
  const selectedItems =
    input.seriFilter && input.seriFilter !== "semua"
      ? zonaItems.filter((i) => i.seri === input.seriFilter)
      : zonaItems;

  const id = state.nextSessionId;
  const now = new Date().toISOString();
  const kode = `OPN-202608-${String(id).padStart(3, "0")}`;

  const created: OpnameSession = {
    id,
    kodeSesi: kode,
    periode: "Agustus 2026 · Hitung Fisik",
    zonaKode: targetZona,
    lokasi: input.lokasi?.trim() || `Zona ${targetZona}`,
    dibuatOleh: session.nama,
    dibuatOlehAccountId: session.accountId,
    dibuatPada: now,
    status: "draft",
    diajukanOlehAccountId: null,
    diajukanOlehNama: null,
    diajukanOlehPeran: null,
    diajukanPada: null,
    alasanPengajuan: null,
    buktiRef: null,
    catatanApproval: null,
    diputuskanOleh: null,
    diputuskanOlehAccountId: null,
    diputuskanOlehPeran: null,
    diputuskanPada: null,
    mutasiDibukukan: false,
    mutasiLedgerIds: [],
    lines: selectedItems.map((item) => ({
      itemId: item.id,
      sku: item.sku,
      nama: item.nama,
      seri: item.seri,
      kategori: item.kategori,
      lokasiRak: item.lokasiRak,
      kodeBatch: null,
      hpp: item.hpp,
      stokSistem: item.stokSistem,
      stokFisik: item.stokSistem,
      selisih: 0,
      catatan: "",
      versi: 1,
      riwayatRevisi: [],
    })),
  };

  state.sessions = [created, ...state.sessions];
  state.nextSessionId += 1;
  state.audits.unshift({
    id: `AUD-OPN-${Date.now()}-${id}`,
    waktu: now,
    akunId: session.accountId,
    akunNama: session.nama,
    peranAktif: active.peran,
    zonaKode: targetZona,
    aksi: "buat_sesi",
    alasan: `Buka sesi opname ${kode}`,
    buktiRef: null,
    nilaiSebelum: {},
    nilaiSesudah: { kodeSesi: kode, totalBaris: created.lines.length },
  });

  return { workspace: sanitizeStateForSession(session), sessionId: id };
}

export function updateDemoOpnameLine(
  session: StaffSession,
  input: {
    sessionId: number;
    itemId: number;
    stokFisik: number;
    catatan: string;
    alasanRevisi?: string;
    expectedVersi?: number;
  },
): InventoryWorkspaceDto {
  assertDemoMode(session);
  if (!canConductStockOpname(session)) {
    throw Errors.forbiddenRole("Hanya Staf Gudang atau Owner yang dapat mencatat hitungan fisik.");
  }

  const state = getState();
  const target = state.sessions.find((s) => s.id === input.sessionId);
  if (!target) {
    throw Errors.notFound("Sesi opname tidak ditemukan.");
  }
  const zona = target.zonaKode ?? "AGF-JADI";
  if (!canAccessZona(session, zona)) {
    throw Errors.forbiddenScope(`Sesi ini berada di zona ${zona} di luar cakupan penugasan Anda.`);
  }
  if (target.status !== "draft") {
    throw Errors.conflict("Hanya sesi berstatus Draft yang dapat diubah hitungannya.");
  }
  if (!Number.isFinite(input.stokFisik) || input.stokFisik < 0) {
    throw Errors.badRequest("Jumlah fisik harus angka bulat ≥ 0.");
  }

  const line = target.lines.find((l) => l.itemId === input.itemId);
  if (!line) {
    throw Errors.notFound("Item tidak ditemukan pada sesi opname ini.");
  }
  const currentVersi = line.versi ?? 1;
  if (input.expectedVersi !== undefined && input.expectedVersi !== currentVersi) {
    throw Errors.conflict("Baris hitungan telah diperbarui perangkat lain. Muat ulang terlebih dahulu.");
  }

  const safeFisik = Math.round(input.stokFisik);
  const prevFisik = line.stokFisik;
  const now = new Date().toISOString();

  if (prevFisik !== safeFisik) {
    const rev = line.riwayatRevisi ?? [];
    rev.push({
      waktu: now,
      akunNama: session.nama,
      fisikSebelum: prevFisik,
      fisikSesudah: safeFisik,
      alasan: input.alasanRevisi?.trim() || input.catatan.trim() || "Hitung fisik",
    });
    line.riwayatRevisi = rev;
  }

  line.stokFisik = safeFisik;
  line.selisih = safeFisik - line.stokSistem;
  line.catatan = input.catatan.trim();
  line.versi = currentVersi + 1;

  // Catatan: saldo buku pada `state.items` TIDAK berubah selama masih draft (UC-11)
  return sanitizeStateForSession(session);
}

export function submitDemoOpnameSession(
  session: StaffSession,
  input: { sessionId: number; alasanPengajuan: string; buktiRef: string },
): InventoryWorkspaceDto {
  assertDemoMode(session);
  if (!canConductStockOpname(session)) {
    throw Errors.forbiddenRole("Hanya Staf Gudang atau Owner yang dapat mengajukan koreksi stok.");
  }
  const active = getActiveAssignment(session)!;
  const state = getState();
  const target = state.sessions.find((s) => s.id === input.sessionId);
  if (!target) {
    throw Errors.notFound("Sesi opname tidak ditemukan.");
  }
  const zona = target.zonaKode ?? "AGF-JADI";
  if (!canAccessZona(session, zona)) {
    throw Errors.forbiddenScope(`Anda tidak berhak mengajukan sesi untuk zona ${zona}.`);
  }
  if (target.status !== "draft") {
    throw Errors.conflict("Sesi ini sudah diajukan atau sudah diputuskan.");
  }
  if (!input.alasanPengajuan || input.alasanPengajuan.trim().length < 5) {
    throw Errors.badRequest("Alasan pengajuan koreksi wajib diisi (minimal 5 karakter).");
  }
  if (!input.buktiRef || input.buktiRef.trim().length < 3) {
    throw Errors.badRequest("Referensi bukti hitung (mis. nomor foto/berita acara) wajib diisi.");
  }

  const now = new Date().toISOString();
  target.status = "menunggu_approval";
  target.diajukanOlehAccountId = session.accountId;
  target.diajukanOlehNama = session.nama;
  target.diajukanOlehPeran = active.peran;
  target.diajukanPada = now;
  target.alasanPengajuan = input.alasanPengajuan.trim();
  target.buktiRef = input.buktiRef.trim();

  // UC-12A: Saldo buku TETAP selama menunggu persetujuan Owner.
  state.audits.unshift({
    id: `AUD-SUB-${Date.now()}-${target.id}`,
    waktu: now,
    akunId: session.accountId,
    akunNama: session.nama,
    peranAktif: active.peran,
    zonaKode: zona,
    aksi: "ajukan_koreksi",
    alasan: target.alasanPengajuan,
    buktiRef: target.buktiRef,
    nilaiSebelum: { status: "draft" },
    nilaiSesudah: { status: "menunggu_approval", selisihBaris: target.lines.filter((l) => l.selisih !== 0).length },
  });

  return sanitizeStateForSession(session);
}

/**
 * UC-12B: Keputusan koreksi stok oleh Owner dari akun BERBEDA.
 * - Mencegah self-approval meskipun akun merangkap peran Gudang + Owner lalu berganti peran.
 * - Alasan keputusan wajib diisi.
 * - Persetujuan berulang tidak pernah menambah mutasi kedua (single-mutation guard).
 * - Bila ditolak, saldo buku tetap tidak berubah.
 */
export function decideDemoOpnameSession(
  session: StaffSession,
  input: { sessionId: number; decision: "disetujui" | "ditolak"; alasan: string },
): InventoryWorkspaceDto {
  assertDemoMode(session);
  const state = getState();
  const target = state.sessions.find((s) => s.id === input.sessionId);
  if (!target) {
    throw Errors.notFound("Sesi opname tidak ditemukan.");
  }

  const submitterId = target.diajukanOlehAccountId ?? target.dibuatOlehAccountId ?? null;
  const check = evaluateStockApprovalPermission(session, submitterId);
  if (!check.allowed) {
    throw new AppError(403, check.code, check.message);
  }

  if (!input.alasan || input.alasan.trim().length < 5) {
    throw Errors.badRequest("Alasan keputusan Owner wajib diisi (minimal 5 karakter).");
  }

  if (target.status !== "menunggu_approval" || target.mutasiDibukukan) {
    throw new AppError(
      409,
      "ALREADY_DECIDED",
      `Pengajuan ${target.kodeSesi} sudah berstatus "${target.status}". Keputusan tidak dapat diulang.`,
    );
  }

  const active = getActiveAssignment(session)!;
  const zona = target.zonaKode ?? "AGF-JADI";
  const now = new Date().toISOString();

  const saldoSebelumMap: Record<string, number> = {};
  const saldoSesudahMap: Record<string, number> = {};
  const ledgerIds: string[] = [];

  if (input.decision === "disetujui") {
    for (const line of target.lines) {
      const item = state.items.find((i) => i.id === line.itemId);
      if (!item) continue;
      const delta = line.stokFisik - line.stokSistem;
      const sumberRef = `${target.kodeSesi}:ITEM-${item.id}`;
      // Idempotensi sumber mutasi: tolak duplikasi bila sumberRef sudah tercatat
      if (state.mutations.some((m) => m.sumberRef === sumberRef)) {
        continue;
      }

      const beforeSaldo = item.stokSistem;
      saldoSebelumMap[item.sku] = beforeSaldo;

      if (delta !== 0) {
        item.adjustment += delta;
        item.stokSistem = computeStokAkhir({
          stokAwal: item.stokAwal,
          masukPo: item.masukPo,
          keluar: item.keluar,
          adjustment: item.adjustment,
        });
        const mutId = `MUT-OPN-${target.id}-${item.id}`;
        ledgerIds.push(mutId);
        state.mutations.unshift({
          id: mutId,
          sumberRef,
          waktu: now,
          zonaKode: zona,
          itemId: item.id,
          sku: item.sku,
          jenis: "opname_adj",
          delta,
          saldoSebelum: beforeSaldo,
          saldoSesudah: item.stokSistem,
          akunId: session.accountId,
          akunNama: session.nama,
          peranAktif: active.peran,
          alasan: input.alasan.trim(),
        });
      }

      item.selisihTerakhir = 0;
      item.terakhirOpnameAt = now;
      saldoSesudahMap[item.sku] = item.stokSistem;
    }
    target.mutasiDibukukan = true;
    target.mutasiLedgerIds = ledgerIds;
  } else {
    for (const line of target.lines) {
      const item = state.items.find((i) => i.id === line.itemId);
      if (!item) continue;
      saldoSebelumMap[item.sku] = item.stokSistem;
      saldoSesudahMap[item.sku] = item.stokSistem;
    }
  }

  target.status = input.decision;
  target.catatanApproval = input.alasan.trim();
  target.diputuskanOleh = session.nama;
  target.diputuskanOlehAccountId = session.accountId;
  target.diputuskanOlehPeran = active.peran;
  target.diputuskanPada = now;

  state.audits.unshift({
    id: `AUD-DEC-${Date.now()}-${target.id}`,
    waktu: now,
    akunId: session.accountId,
    akunNama: session.nama,
    peranAktif: active.peran,
    zonaKode: zona,
    aksi: input.decision === "disetujui" ? "setujui_koreksi" : "tolak_koreksi",
    alasan: input.alasan.trim(),
    buktiRef: target.buktiRef ?? null,
    nilaiSebelum: saldoSebelumMap,
    nilaiSesudah: saldoSesudahMap,
  });

  return sanitizeStateForSession(session);
}

/**
 * Helper internal antar-service (dipanggil saat Gudang mengonfirmasi terima batch UC-09D
 * atau disposisi retur layak jual UC-19D) dengan jaminan sumberRef unik (satu mutasi saja).
 */
export function postDemoStockInboundMutation(input: {
  sumberRef: string;
  itemId: number;
  qty: number;
  jenis: "terima_batch" | "po_masuk" | "disposisi_retur";
  vendor?: string;
  catatan: string;
  akunId: number;
  akunNama: string;
  peranAktif: string;
}): { posted: boolean; noBatch?: number } {
  const state = getState();
  if (input.qty <= 0) return { posted: false };
  if (state.mutations.some((m) => m.sumberRef === input.sumberRef)) {
    return { posted: false };
  }
  const item = state.items.find((i) => i.id === input.itemId);
  if (!item) return { posted: false };

  const now = new Date().toISOString();
  const beforeSaldo = item.stokSistem;
  item.masukPo += input.qty;
  item.stokSistem = computeStokAkhir({
    stokAwal: item.stokAwal,
    masukPo: item.masukPo,
    keluar: item.keluar,
    adjustment: item.adjustment,
  });

  let noBatch: number | undefined;
  if (input.jenis === "terima_batch" || input.jenis === "po_masuk") {
    const maxBatch = state.poRecords.reduce((acc, r) => Math.max(acc, r.noBatch), 0);
    noBatch = maxBatch + 1;
    state.poRecords.unshift({
      id: state.nextPoId++,
      tanggal: now.slice(0, 10),
      noBatch,
      catatan: input.catatan,
      vendor: input.vendor ?? "Aurora",
      sku: item.sku,
      namaArtikel: item.nama,
      kategori: item.kategori,
      hpp: item.hpp,
      qty: input.qty,
      total: item.hpp * input.qty,
    });
  }

  state.mutations.unshift({
    id: `MUT-IN-${Date.now()}-${item.id}`,
    sumberRef: input.sumberRef,
    waktu: now,
    zonaKode: item.zonaKode ?? "AGF-JADI",
    itemId: item.id,
    sku: item.sku,
    jenis: input.jenis,
    delta: input.qty,
    saldoSebelum: beforeSaldo,
    saldoSesudah: item.stokSistem,
    akunId: input.akunId,
    akunNama: input.akunNama,
    peranAktif: input.peranAktif,
    alasan: input.catatan,
  });

  return { posted: true, noBatch };
}

export function getDemoInventoryStatsForPortal(session: StaffSession): {
  pendingApprovals: number;
  draftSessions: number;
  lowOrMinusCount: number;
} {
  if (session.mode !== "demo" || !canAccessInventoryModule(session)) {
    return { pendingApprovals: 0, draftSessions: 0, lowOrMinusCount: 0 };
  }
  const active = getActiveAssignment(session)!;
  const state = getState();
  const visibleSessions = state.sessions.filter((s) =>
    active.peran === "owner" ? true : (s.zonaKode ?? "AGF-JADI") === active.zonaKode,
  );
  const visibleItems = state.items.filter((i) =>
    active.peran === "owner" ? true : (i.zonaKode ?? "AGF-JADI") === active.zonaKode,
  );
  return {
    pendingApprovals: visibleSessions.filter((s) => s.status === "menunggu_approval").length,
    draftSessions: visibleSessions.filter((s) => s.status === "draft").length,
    lowOrMinusCount: visibleItems.filter((i) => i.stokSistem <= i.stokMinimum).length,
  };
}

export function findDemoItemBrief(itemId: number): {
  id: number;
  sku: string;
  nama: string;
  kategori: string;
  hpp: number;
} | null {
  const item = getState().items.find((i) => i.id === itemId);
  if (!item) return null;
  return {
    id: item.id,
    sku: item.sku,
    nama: item.nama,
    kategori: item.kategori,
    hpp: item.hpp,
  };
}
