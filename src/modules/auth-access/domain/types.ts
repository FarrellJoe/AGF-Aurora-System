export const PERAN_LIST = [
  "owner",
  "finance",
  "purchasing",
  "ppc",
  "operator_rajut",
  "finishing",
  "qc",
  "warehouse",
  "sales_admin",
  "customer_service",
  "fulfillment",
  "system_admin",
  "demo_tester",
  "produksi",
] as const;

export type Peran = (typeof PERAN_LIST)[number];

export const ZONA_LIST = ["AGF-JADI", "AUR-WIP", "AUR-BAHAN"] as const;
export type ZonaKode = (typeof ZONA_LIST)[number];

export const ZONA_LABEL: Record<ZonaKode, string> = {
  "AGF-JADI": "Gudang Barang Jadi AGF",
  "AUR-WIP": "WIP Produksi Aurora",
  "AUR-BAHAN": "Gudang Bahan Baku Aurora",
};

export type SessionMode = "demo" | "live";

export interface StaffAssignment {
  id: string;
  peran: Peran;
  labelPeran: string;
  zonaKode: ZonaKode | null;
  zonaLabel: string | null;
  tokoScope: number[] | null;
  aktif: boolean;
}

export interface StaffSession {
  accountId: number;
  login: string;
  nama: string;
  mode: SessionMode;
  activeAssignmentId: string;
  assignments: StaffAssignment[];
}

export type StatusPengguna = "aktif" | "nonaktif" | "terkunci";

export type KanalToko = "shopee" | "tiktok" | "tokopedia" | "wa";

export interface TokoSummary {
  id: number;
  kanal: KanalToko;
  kodeToko: string;
  nama: string;
  aktif: boolean;
  modeUji: boolean;
}

export interface PenggunaEntity {
  id: number;
  login: string;
  nama: string;
  hashSandi: string;
  status: StatusPengguna;
}

export interface PenugasanPeranEntity {
  id: number;
  penggunaId: number;
  peran: Peran;
  tokoId: number | null; // null berarti semua toko
}

export interface SesiEntity {
  id: number;
  penggunaId: number;
  refreshHash: string;
  kedaluwarsaAt: Date;
  dicabutAt: Date | null;
}

export interface AccessTokenClaims {
  sub: string;
  nama: string;
  peran: Peran[];
  toko_scope: number[] | null; // null = semua toko (Owner / global assignment)
  jti: string;
}

export interface AuthenticatedActor {
  penggunaId: number;
  login: string;
  nama: string;
  peran: Peran[];
  /** null berarti semua toko (mis. Owner atau penugasan toko_id IS NULL) */
  tokoScope: number[] | null;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  actor: AuthenticatedActor;
}
