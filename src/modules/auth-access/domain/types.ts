export const PERAN_LIST = [
  "owner",
  "sales_admin",
  "fulfillment",
  "warehouse",
  "demo_tester",
  "produksi",
] as const;

export type Peran = (typeof PERAN_LIST)[number];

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
