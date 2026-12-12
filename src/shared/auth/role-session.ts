"use client";

import type { Peran } from "@/modules/auth-access/domain/types";

export interface ActiveStaffProfile {
  id: number;
  login: string;
  nama: string;
  jabatanLabel: string;
  peran: Peran[];
  deskripsiAkses: string;
  mode: "demo" | "live";
}

export const DEMO_ROLE_PROFILES: readonly ActiveStaffProfile[] = [
  {
    id: 1,
    login: "wimar@agf.id",
    nama: "Kak Wimar",
    jabatanLabel: "Owner",
    peran: ["owner"],
    deskripsiAkses:
      "Akses penuh ke Omnichannel Pesanan, Stok Opname (termasuk Approval Selisih), Simulator, dan Pengaturan.",
    mode: "demo",
  },
  {
    id: 2,
    login: "ilham@agf.id",
    nama: "Mas Ilham",
    jabatanLabel: "Sales Admin & Fulfillment",
    peran: ["sales_admin", "fulfillment"],
    deskripsiAkses:
      "Kelola pesanan 3 kanal, pemetaan SKU, atur pengiriman, scan QR resi, packing, dan pickup kurir.",
    mode: "demo",
  },
  {
    id: 4,
    login: "gudang@agf.id",
    nama: "Tim Gudang",
    jabatanLabel: "Warehouse Staff",
    peran: ["warehouse"],
    deskripsiAkses:
      "Jalankan sesi Stok Opname fisik, catat selisih, ajukan approval ke Owner, konfirmasi terima batch dari Aurora, dan pantau pesanan (read-only).",
    mode: "demo",
  },
  {
    id: 5,
    login: "produksi@aurora.id",
    nama: "Tim Produksi Aurora",
    jabatanLabel: "Rajut, Finishing & QC",
    peran: ["produksi"],
    deskripsiAkses:
      "Buat batch rajut, catat serah obras/makloon, terbitkan QR batch sebelum oven, catat hasil QC, dan lepas barang baik ke Gudang AGF.",
    mode: "demo",
  },
  {
    id: 3,
    login: "tester@agf.id",
    nama: "Demo Tester",
    jabatanLabel: "Penguji Simulator",
    peran: ["demo_tester"],
    deskripsiAkses:
      "Jalankan 7 skenario simulator kanal (Shopee, TikTok, Tokopedia) pada toko uji tanpa menyentuh data produksi.",
    mode: "demo",
  },
] as const;

const PROFILE_KEY = "agf_active_profile_v1";

export function getActiveStaffProfile(): ActiveStaffProfile {
  if (typeof window === "undefined") return DEMO_ROLE_PROFILES[0]!;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEMO_ROLE_PROFILES[0]!;
    return JSON.parse(raw) as ActiveStaffProfile;
  } catch {
    return DEMO_ROLE_PROFILES[0]!;
  }
}

export function setActiveStaffProfile(profile: ActiveStaffProfile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new Event("agf-profile-changed"));
}

export function clearActiveStaffProfile(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PROFILE_KEY);
  window.sessionStorage.removeItem("agf_access_token");
  window.dispatchEvent(new Event("agf-profile-changed"));
}
