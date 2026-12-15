import {
  ZONA_LABEL,
  type Peran,
  type StaffAssignment,
  type StaffSession,
  type ZonaKode,
} from "./types";

/**
 * Domain murni untuk matriks hak akses, pemisahan tugas, navigasi per peran,
 * dan akun uji sintetis (demo). Dipakai bersama oleh server API dan komponen UI.
 *
 * Acuan: Laporan_Analisis_AGF_Rapi.docx §7.1, §7.3, Bab 8, §10.6, §12.7.
 */

export const DEMO_EMAIL_DOMAIN = "@agf.test";

export function isDemoAccountEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(DEMO_EMAIL_DOMAIN);
}

export const PERAN_LABEL: Record<Peran, string> = {
  owner: "Owner",
  finance: "Finance",
  purchasing: "Purchasing",
  ppc: "PPC",
  operator_rajut: "Operator Rajut",
  finishing: "Staf Finishing",
  qc: "Pemeriksa Mutu (QC)",
  warehouse: "Staf Gudang",
  sales_admin: "Sales Admin",
  customer_service: "Customer Service",
  fulfillment: "Fulfillment",
  system_admin: "System Admin",
  demo_tester: "Penguji Simulator",
  produksi: "Tim Produksi (Legacy)",
};

export interface DemoAccountCredential {
  id: string;
  optionLabel: string;
  accountId: number;
  email: string;
  password: string;
  nama: string;
  ringkasanTugas: string;
  assignments: StaffAssignment[];
}

/**
 * Akun demo sintetis (bukan email/sandi produksi) khusus mode prototipe.
 * Dropdown login hanya mengisi form, autentikasi tetap dilakukan oleh endpoint demo-login.
 */
export const DEMO_ACCOUNTS: readonly DemoAccountCredential[] = [
  {
    id: "demo-owner",
    optionLabel: "Owner",
    accountId: 9001,
    email: "owner.demo@agf.test",
    password: "DemoOwner!2026",
    nama: "Akun Uji Owner",
    ringkasanTugas: "Keputusan koreksi stok, refund, tutup periode, HPP & laporan lengkap.",
    assignments: [
      {
        id: "asg-owner-all",
        peran: "owner",
        labelPeran: PERAN_LABEL.owner,
        zonaKode: null,
        zonaLabel: "Semua zona",
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-finance",
    optionLabel: "Finance",
    accountId: 9002,
    email: "finance.demo@agf.test",
    password: "DemoFinance!2026",
    nama: "Akun Uji Finance",
    ringkasanTugas: "Rekonsiliasi payout, mutasi bank, beban, dan proses refund disetujui.",
    assignments: [
      {
        id: "asg-finance-ops",
        peran: "finance",
        labelPeran: PERAN_LABEL.finance,
        zonaKode: null,
        zonaLabel: "Transaksi ditugaskan",
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-gudang-agf",
    optionLabel: "Staf Gudang (Zona AGF-JADI)",
    accountId: 9003,
    email: "gudang.agf.demo@agf.test",
    password: "DemoGudang!2026",
    nama: "Akun Uji Gudang AGF",
    ringkasanTugas: "Opname zona AGF-JADI, terima batch barang jadi, dan retur fisik.",
    assignments: [
      {
        id: "asg-gudang-agf",
        peran: "warehouse",
        labelPeran: PERAN_LABEL.warehouse,
        zonaKode: "AGF-JADI",
        zonaLabel: ZONA_LABEL["AGF-JADI"],
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-gudang-aurora",
    optionLabel: "Staf Gudang (Zona AUR-WIP)",
    accountId: 9004,
    email: "gudang.aurora.demo@agf.test",
    password: "DemoAurora!2026",
    nama: "Akun Uji Gudang Aurora",
    ringkasanTugas: "Opname dan kartu stok khusus zona WIP Aurora (terpisah dari AGF-JADI).",
    assignments: [
      {
        id: "asg-gudang-aurora",
        peran: "warehouse",
        labelPeran: PERAN_LABEL.warehouse,
        zonaKode: "AUR-WIP",
        zonaLabel: ZONA_LABEL["AUR-WIP"],
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-rajut",
    optionLabel: "Operator Rajut",
    accountId: 9005,
    email: "rajut.demo@agf.test",
    password: "DemoRajut!2026",
    nama: "Akun Uji Rajut",
    ringkasanTugas: "Catat hasil rajut, buat batch, dan serah batch ke obras/makloon.",
    assignments: [
      {
        id: "asg-rajut",
        peran: "operator_rajut",
        labelPeran: PERAN_LABEL.operator_rajut,
        zonaKode: "AUR-WIP",
        zonaLabel: ZONA_LABEL["AUR-WIP"],
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-finishing",
    optionLabel: "Staf Finishing",
    accountId: 9006,
    email: "finishing.demo@agf.test",
    password: "DemoFinish!2026",
    nama: "Akun Uji Finishing",
    ringkasanTugas: "Terima kembali obras, terbitkan QR sebelum oven, dan lepas barang jadi.",
    assignments: [
      {
        id: "asg-finishing",
        peran: "finishing",
        labelPeran: PERAN_LABEL.finishing,
        zonaKode: "AUR-WIP",
        zonaLabel: ZONA_LABEL["AUR-WIP"],
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-qc",
    optionLabel: "Pemeriksa Mutu (QC)",
    accountId: 9007,
    email: "qc.demo@agf.test",
    password: "DemoQc!2026",
    nama: "Akun Uji QC",
    ringkasanTugas: "Inspeksi baik/cacat batch produksi dan kelayakan fisik barang retur.",
    assignments: [
      {
        id: "asg-qc",
        peran: "qc",
        labelPeran: PERAN_LABEL.qc,
        zonaKode: "AUR-WIP",
        zonaLabel: ZONA_LABEL["AUR-WIP"],
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-sales",
    optionLabel: "Sales Admin",
    accountId: 9008,
    email: "sales.demo@agf.test",
    password: "DemoSales!2026",
    nama: "Akun Uji Sales Admin",
    ringkasanTugas: "Pemetaan SKU kanal, pengecualian order, dan manajemen order kanal.",
    assignments: [
      {
        id: "asg-sales",
        peran: "sales_admin",
        labelPeran: PERAN_LABEL.sales_admin,
        zonaKode: null,
        zonaLabel: "Kanal penjualan",
        tokoScope: [1, 2, 3],
        aktif: true,
      },
    ],
  },
  {
    id: "demo-cs",
    optionLabel: "Customer Service",
    accountId: 9009,
    email: "cs.demo@agf.test",
    password: "DemoCs!2026",
    nama: "Akun Uji CS",
    ringkasanTugas: "Tinjau permohonan retur dan sampaikan status ke pelanggan.",
    assignments: [
      {
        id: "asg-cs",
        peran: "customer_service",
        labelPeran: PERAN_LABEL.customer_service,
        zonaKode: null,
        zonaLabel: "Layanan pelanggan",
        tokoScope: null,
        aktif: true,
      },
    ],
  },
  {
    id: "demo-fulfillment",
    optionLabel: "Fulfillment",
    accountId: 9010,
    email: "fulfillment.demo@agf.test",
    password: "DemoFulfill!2026",
    nama: "Akun Uji Fulfillment",
    ringkasanTugas: "Siapkan paket, terbitkan resi, scan QR resi, dan serah ke kurir.",
    assignments: [
      {
        id: "asg-fulfillment",
        peran: "fulfillment",
        labelPeran: PERAN_LABEL.fulfillment,
        zonaKode: "AGF-JADI",
        zonaLabel: ZONA_LABEL["AGF-JADI"],
        tokoScope: [1, 2, 3],
        aktif: true,
      },
    ],
  },
  {
    id: "demo-tester",
    optionLabel: "Penguji Simulator",
    accountId: 9011,
    email: "tester.demo@agf.test",
    password: "DemoTester!2026",
    nama: "Akun Uji Simulator",
    ringkasanTugas: "Jalankan skenario simulator kanal khusus toko uji (mode uji).",
    assignments: [
      {
        id: "asg-tester",
        peran: "demo_tester",
        labelPeran: PERAN_LABEL.demo_tester,
        zonaKode: null,
        zonaLabel: "Toko uji saja",
        tokoScope: [1],
        aktif: true,
      },
    ],
  },
  {
    id: "demo-rangkap",
    optionLabel: "Akun Rangkap (Gudang + Owner · Uji Pemisahan)",
    accountId: 9012,
    email: "rangkap.demo@agf.test",
    password: "DemoRangkap!2026",
    nama: "Akun Uji Rangkap",
    ringkasanTugas: "Satu akun dengan penugasan Gudang & Owner untuk uji anti-self-approval.",
    assignments: [
      {
        id: "asg-rangkap-gudang",
        peran: "warehouse",
        labelPeran: PERAN_LABEL.warehouse,
        zonaKode: "AGF-JADI",
        zonaLabel: ZONA_LABEL["AGF-JADI"],
        tokoScope: null,
        aktif: true,
      },
      {
        id: "asg-rangkap-owner",
        peran: "owner",
        labelPeran: PERAN_LABEL.owner,
        zonaKode: null,
        zonaLabel: "Semua zona",
        tokoScope: null,
        aktif: true,
      },
    ],
  },
];

export function getActiveAssignment(session: StaffSession | null): StaffAssignment | null {
  if (!session) return null;
  const active = session.assignments.find(
    (a) => a.id === session.activeAssignmentId && a.aktif,
  );
  if (active) return active;
  return session.assignments.find((a) => a.aktif) ?? null;
}

export function getActiveRole(session: StaffSession | null): Peran | null {
  return getActiveAssignment(session)?.peran ?? null;
}

export function getActiveZona(session: StaffSession | null): ZonaKode | null {
  return getActiveAssignment(session)?.zonaKode ?? null;
}

/**
 * Hanya peran aktif Owner yang berhak melihat HPP, margin, dan Recap P/L lengkap.
 * Finance hanya mendapat data operasional (payout, bank, beban, refund disetujui).
 */
export function canViewHppAndMargin(session: StaffSession | null): boolean {
  return getActiveRole(session) === "owner";
}

export function canAccessFinanceModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "finance";
}

export function canManagePeriods(session: StaffSession | null): boolean {
  return getActiveRole(session) === "owner";
}

export function canReconcilePayoutOrBank(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "finance";
}

export function canAccessInventoryModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return (
    role === "owner" ||
    role === "warehouse" ||
    role === "ppc" ||
    role === "operator_rajut" ||
    role === "finishing" ||
    role === "qc" ||
    role === "produksi"
  );
}

export function canConductStockOpname(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "warehouse" || role === "owner";
}

export function canAccessZona(session: StaffSession | null, targetZona: ZonaKode): boolean {
  const active = getActiveAssignment(session);
  if (!active) return false;
  if (active.peran === "owner") return true;
  if (active.zonaKode === null) return false;
  return active.zonaKode === targetZona;
}

/**
 * UC-12B: Hanya Owner dari akun BERBEDA yang boleh memutuskan koreksi stok.
 * Mengganti peran pada akun yang sama tidak meloloskan persetujuan sendiri.
 */
export function evaluateStockApprovalPermission(
  session: StaffSession | null,
  submittedByAccountId: number | null,
): { allowed: true } | { allowed: false; code: "FORBIDDEN_ROLE" | "SELF_APPROVAL_FORBIDDEN"; message: string } {
  const role = getActiveRole(session);
  if (!session || role !== "owner") {
    return {
      allowed: false,
      code: "FORBIDDEN_ROLE",
      message: "Hanya peran Owner yang berwenang memutuskan pengajuan koreksi stok.",
    };
  }
  if (submittedByAccountId !== null && session.accountId === submittedByAccountId) {
    return {
      allowed: false,
      code: "SELF_APPROVAL_FORBIDDEN",
      message:
        "Pemisahan petugas: pengaju koreksi tidak boleh menyetujui atau menolak pengajuannya sendiri meski berganti peran.",
    };
  }
  return { allowed: true };
}

export function canAccessProductionModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return (
    role === "owner" ||
    role === "operator_rajut" ||
    role === "finishing" ||
    role === "qc" ||
    role === "warehouse" ||
    role === "ppc" ||
    role === "produksi"
  );
}

export type BatchActionName =
  | "buat_batch"
  | "kirim_obras"
  | "terima_obras"
  | "terbitkan_qr"
  | "mulai_oven"
  | "catat_qc"
  | "lepas_ke_agf"
  | "terima_gudang";

/**
 * Matriks aksi produksi sesuai UC-08A/B/C, UC-35A, UC-09A–D:
 * - Operator Rajut: buat_batch, kirim_obras
 * - Finishing: terima_obras, terbitkan_qr, mulai_oven, lepas_ke_agf
 * - QC: catat_qc
 * - Gudang (AGF-JADI): terima_gudang
 * - Owner: dapat meninjau/backup seluruh tahap (kecuali self-receive bila dipisah)
 */
export function canPerformBatchAction(
  session: StaffSession | null,
  action: BatchActionName,
): boolean {
  const active = getActiveAssignment(session);
  if (!active) return false;
  const role = active.peran;
  if (role === "owner") return true;
  if (role === "produksi") {
    return action !== "terima_gudang";
  }
  switch (action) {
    case "buat_batch":
    case "kirim_obras":
      return role === "operator_rajut";
    case "terima_obras":
    case "terbitkan_qr":
    case "mulai_oven":
    case "lepas_ke_agf":
      return role === "finishing";
    case "catat_qc":
      return role === "qc";
    case "terima_gudang":
      return role === "warehouse" && active.zonaKode === "AGF-JADI";
  }
}

export function canAccessOrdersModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "sales_admin" || role === "fulfillment";
}

export function canResolveSkuReview(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "sales_admin";
}

export function canExecuteFulfillment(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "fulfillment";
}

export function canTrackPackage(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return (
    role === "owner" ||
    role === "fulfillment" ||
    role === "sales_admin" ||
    role === "customer_service"
  );
}

export function canAccessReturnsModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return (
    role === "owner" ||
    role === "customer_service" ||
    role === "warehouse" ||
    role === "qc" ||
    role === "finance" ||
    role === "sales_admin"
  );
}

export type ReturnActionName =
  | "cs_tinjau"
  | "gudang_terima_fisik"
  | "qc_inspeksi"
  | "gudang_disposisi"
  | "owner_putuskan_refund"
  | "finance_proses_refund";

export function canPerformReturnAction(
  session: StaffSession | null,
  action: ReturnActionName,
): boolean {
  const active = getActiveAssignment(session);
  if (!active) return false;
  const role = active.peran;
  switch (action) {
    case "cs_tinjau":
      return role === "customer_service" || role === "owner";
    case "gudang_terima_fisik":
    case "gudang_disposisi":
      return (role === "warehouse" && active.zonaKode === "AGF-JADI") || role === "owner";
    case "qc_inspeksi":
      return role === "qc" || role === "owner";
    case "owner_putuskan_refund":
      return role === "owner";
    case "finance_proses_refund":
      return role === "finance" || role === "owner";
  }
}

export function canAccessSimulatorModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "demo_tester";
}

export function canAccessSettingsModule(session: StaffSession | null): boolean {
  const role = getActiveRole(session);
  return role === "owner" || role === "system_admin";
}

export function canAccessStafRoute(session: StaffSession | null, pathname: string): boolean {
  if (pathname === "/staf/login") return true;
  if (!session) return false;
  if (pathname === "/staf/portal" || pathname === "/staf") return true;
  if (pathname.startsWith("/staf/keuangan")) return canAccessFinanceModule(session);
  if (pathname.startsWith("/staf/stok-opname")) return canAccessInventoryModule(session);
  if (pathname.startsWith("/staf/produksi")) return canAccessProductionModule(session);
  if (pathname.startsWith("/staf/retur")) return canAccessReturnsModule(session);
  if (pathname.startsWith("/staf/tinjauan")) return canResolveSkuReview(session);
  if (pathname.startsWith("/staf/scan")) return canExecuteFulfillment(session);
  if (pathname.startsWith("/staf/lacak")) return canTrackPackage(session);
  if (pathname.startsWith("/staf/pesanan")) return canAccessOrdersModule(session);
  if (pathname.startsWith("/staf/simulator")) return canAccessSimulatorModule(session);
  if (pathname.startsWith("/staf/pengaturan")) return canAccessSettingsModule(session);
  return false;
}

export type NavIconKey =
  | "home"
  | "orders"
  | "review"
  | "scan"
  | "track"
  | "returns"
  | "inventory"
  | "production"
  | "batch_qr"
  | "finance"
  | "simulator"
  | "settings";

export interface PortalNavItem {
  href: string;
  label: string;
  mobileLabel: string;
  icon: NavIconKey;
  mobilePrimary?: boolean;
}

/**
 * Menghasilkan daftar menu navigasi tunggal berdasarkan peran aktif.
 * Menu yang tidak berhak diakses tidak ditampilkan.
 */
export function getNavigationForSession(session: StaffSession | null): PortalNavItem[] {
  const role = getActiveRole(session);
  if (!role) return [];

  const items: PortalNavItem[] = [
    {
      href: "/staf/portal",
      label: role === "warehouse" ? "Tugas" : "Ringkasan",
      mobileLabel: role === "warehouse" ? "Tugas" : "Beranda",
      icon: "home",
      mobilePrimary: true,
    },
  ];

  switch (role) {
    case "owner":
      items.push(
        { href: "/staf/stok-opname", label: "Stok & Opname", mobileLabel: "Stok", icon: "inventory", mobilePrimary: true },
        { href: "/staf/retur", label: "Retur & Refund", mobileLabel: "Retur", icon: "returns", mobilePrimary: true },
        { href: "/staf/keuangan", label: "Keuangan", mobileLabel: "Keuangan", icon: "finance", mobilePrimary: true },
        { href: "/staf/produksi", label: "Produksi", mobileLabel: "Produksi", icon: "production" },
        { href: "/staf/pesanan", label: "Pesanan", mobileLabel: "Pesanan", icon: "orders" },
        { href: "/staf/tinjauan", label: "Tinjauan SKU", mobileLabel: "Tinjauan", icon: "review" },
        { href: "/staf/scan", label: "Scan Resi", mobileLabel: "Scan", icon: "scan" },
        { href: "/staf/simulator", label: "Simulator", mobileLabel: "Simulator", icon: "simulator" },
        { href: "/staf/pengaturan", label: "Pengaturan", mobileLabel: "Setelan", icon: "settings" },
      );
      break;
    case "finance":
      items.push(
        { href: "/staf/keuangan", label: "Rekonsiliasi", mobileLabel: "Keuangan", icon: "finance", mobilePrimary: true },
        { href: "/staf/retur", label: "Proses Refund", mobileLabel: "Refund", icon: "returns", mobilePrimary: true },
      );
      break;
    case "warehouse":
      items.push(
        { href: "/staf/stok-opname", label: "Stok & Opname", mobileLabel: "Stok", icon: "inventory", mobilePrimary: true },
        { href: "/staf/produksi", label: "Terima Batch", mobileLabel: "Batch", icon: "production", mobilePrimary: true },
        { href: "/staf/produksi/telusuri", label: "Telusuri QR", mobileLabel: "QR", icon: "batch_qr" },
        { href: "/staf/retur", label: "Retur Fisik", mobileLabel: "Retur", icon: "returns", mobilePrimary: true },
      );
      break;
    case "operator_rajut":
    case "finishing":
    case "produksi":
      items.push(
        { href: "/staf/produksi", label: "Batch Produksi", mobileLabel: "Batch", icon: "production", mobilePrimary: true },
        { href: "/staf/produksi/telusuri", label: "Telusuri QR", mobileLabel: "QR", icon: "batch_qr", mobilePrimary: true },
        { href: "/staf/stok-opname", label: "Pantau Stok", mobileLabel: "Stok", icon: "inventory", mobilePrimary: true },
      );
      break;
    case "qc":
      items.push(
        { href: "/staf/produksi", label: "Inspeksi Batch", mobileLabel: "Batch", icon: "production", mobilePrimary: true },
        { href: "/staf/retur", label: "Inspeksi Retur", mobileLabel: "Retur", icon: "returns", mobilePrimary: true },
        { href: "/staf/produksi/telusuri", label: "Telusuri QR", mobileLabel: "QR", icon: "batch_qr", mobilePrimary: true },
      );
      break;
    case "sales_admin":
      items.push(
        { href: "/staf/pesanan", label: "Pesanan", mobileLabel: "Pesanan", icon: "orders", mobilePrimary: true },
        { href: "/staf/tinjauan", label: "Tinjauan SKU", mobileLabel: "Tinjauan", icon: "review", mobilePrimary: true },
        { href: "/staf/retur", label: "Retur Kanal", mobileLabel: "Retur", icon: "returns", mobilePrimary: true },
        { href: "/staf/lacak", label: "Lacak Paket", mobileLabel: "Lacak", icon: "track" },
      );
      break;
    case "customer_service":
      items.push(
        { href: "/staf/retur", label: "Permohonan Retur", mobileLabel: "Retur", icon: "returns", mobilePrimary: true },
        { href: "/staf/lacak", label: "Lacak Paket", mobileLabel: "Lacak", icon: "track", mobilePrimary: true },
      );
      break;
    case "fulfillment":
      items.push(
        { href: "/staf/pesanan", label: "Pesanan", mobileLabel: "Pesanan", icon: "orders", mobilePrimary: true },
        { href: "/staf/scan", label: "Scan Resi", mobileLabel: "Scan", icon: "scan", mobilePrimary: true },
        { href: "/staf/lacak", label: "Lacak Paket", mobileLabel: "Lacak", icon: "track", mobilePrimary: true },
      );
      break;
    case "demo_tester":
      items.push({
        href: "/staf/simulator",
        label: "Simulator Kanal",
        mobileLabel: "Simulator",
        icon: "simulator",
        mobilePrimary: true,
      });
      break;
    case "ppc":
      items.push(
        { href: "/staf/produksi", label: "Pantau Batch", mobileLabel: "Batch", icon: "production", mobilePrimary: true },
        { href: "/staf/stok-opname", label: "Pantau Stok", mobileLabel: "Stok", icon: "inventory", mobilePrimary: true },
      );
      break;
    case "system_admin":
      items.push({
        href: "/staf/pengaturan",
        label: "Sistem & Cadangan",
        mobileLabel: "Sistem",
        icon: "settings",
        mobilePrimary: true,
      });
      break;
    case "purchasing":
      // Modul PO pemasok & klaim vendor belum dibangun; jangan samakan dengan peran lebih luas
      break;
  }

  return items;
}
