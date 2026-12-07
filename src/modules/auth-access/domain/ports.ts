import type {
  AccessTokenClaims,
  PenggunaEntity,
  PenugasanPeranEntity,
  SesiEntity,
  TokoSummary,
} from "./types";

export interface AuthRepository {
  findPenggunaByLogin(login: string): Promise<PenggunaEntity | null>;
  findPenggunaById(id: number): Promise<PenggunaEntity | null>;
  findPenugasanByPenggunaId(penggunaId: number): Promise<PenugasanPeranEntity[]>;
  findRecentFailedLogins(login: string, since: Date): Promise<Date[]>;
  recordFailedLogin(login: string, failedAt: Date): Promise<void>;
  clearFailedLogins(login: string): Promise<void>;
  createSesi(input: {
    penggunaId: number;
    refreshHash: string;
    kedaluwarsaAt: Date;
  }): Promise<SesiEntity>;
  findSesiByRefreshHash(refreshHash: string): Promise<SesiEntity | null>;
  revokeSesiById(sesiId: number, revokedAt: Date): Promise<void>;
  revokeAllSesiForPengguna(penggunaId: number, revokedAt: Date): Promise<void>;
  listTokoByScope(tokoIds: number[] | null, onlyModeUji: boolean): Promise<TokoSummary[]>;
  findTokoById(tokoId: number): Promise<TokoSummary | null>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(hash: string, plain: string): Promise<boolean>;
}

export interface TokenSigner {
  signAccessToken(claims: Omit<AccessTokenClaims, "jti">, now: Date): Promise<string>;
  verifyAccessToken(token: string, now?: Date): Promise<AccessTokenClaims>;
  generateRefreshToken(): { raw: string; hash: string };
  hashRefreshToken(raw: string): string;
}

export interface Clock {
  now(): Date;
}

export interface AuditWriter {
  write(entry: {
    pelakuId: number | null;
    aksi: string;
    ref: string;
    perubahan: Record<string, unknown>;
    waktu: Date;
  }): Promise<void>;
}
