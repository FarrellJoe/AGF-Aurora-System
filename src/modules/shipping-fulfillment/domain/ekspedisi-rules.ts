import type { KanalSimulasi } from "@/modules/channel-ingest/domain/entities";

export type JenisEkspedisi = "reguler" | "instant" | "sameday";

export interface EkspedisiRule {
  kode: string;
  nama: string;
  jenis: JenisEkspedisi;
  kanalDiizinkan: readonly KanalSimulasi[];
  aliases: readonly string[];
}

/**
 * Master aturan ekspedisi per marketplace Indonesia:
 * - SPX (Hemat, Standard, Sameday) HANYA tersedia untuk Shopee.
 * - J&T, JNE, dan GoSend Same Day tersedia lintas kanal.
 */
export const EKSPEDISI_RULES: readonly EkspedisiRule[] = [
  {
    kode: "SPX_HEMAT",
    nama: "SPX Hemat",
    jenis: "reguler",
    kanalDiizinkan: ["shopee"],
    aliases: ["spx hemat", "spx_hemat", "shopee xpress hemat"],
  },
  {
    kode: "SPX_STANDARD",
    nama: "SPX Standard",
    jenis: "reguler",
    kanalDiizinkan: ["shopee"],
    aliases: ["spx standard", "spx_standard", "shopee xpress standard"],
  },
  {
    kode: "SPX_SAMEDAY",
    nama: "SPX Sameday",
    jenis: "sameday",
    kanalDiizinkan: ["shopee"],
    aliases: ["spx sameday", "spx_sameday", "spx same day"],
  },
  {
    kode: "JNT_EXPRESS",
    nama: "J&T Express",
    jenis: "reguler",
    kanalDiizinkan: ["shopee", "tiktok", "tokopedia"],
    aliases: ["j&t express", "jnt express", "jnt_express", "j&t"],
  },
  {
    kode: "JNT_CARGO",
    nama: "J&T Cargo",
    jenis: "reguler",
    kanalDiizinkan: ["shopee", "tiktok", "tokopedia"],
    aliases: ["j&t cargo", "jnt cargo", "jnt_cargo"],
  },
  {
    kode: "JNE_REGULER",
    nama: "JNE Reguler",
    jenis: "reguler",
    kanalDiizinkan: ["shopee", "tiktok", "tokopedia"],
    aliases: ["jne reguler", "jne_reguler", "jne reg"],
  },
  {
    kode: "JNE_TRUCKING",
    nama: "JNE Trucking",
    jenis: "reguler",
    kanalDiizinkan: ["shopee", "tiktok", "tokopedia"],
    aliases: ["jne trucking", "jne_trucking", "jne trucking (jtr)", "jtr"],
  },
  {
    kode: "GOSEND_SAMEDAY",
    nama: "GoSend Same Day",
    jenis: "sameday",
    kanalDiizinkan: ["shopee", "tiktok", "tokopedia"],
    aliases: ["gosend same day", "gosend sameday", "gosend_sameday", "sameday"],
  },
] as const;

export function findEkspedisiRule(rawKodeOrName: string | null | undefined): EkspedisiRule | null {
  if (!rawKodeOrName) return null;
  const norm = rawKodeOrName.trim().toLowerCase();
  return (
    EKSPEDISI_RULES.find(
      (r) =>
        r.kode.toLowerCase() === norm ||
        r.nama.toLowerCase() === norm ||
        r.aliases.includes(norm),
    ) ?? null
  );
}

export function normalizeEkspedisiKode(rawKodeOrName: string | null | undefined): string | null {
  return findEkspedisiRule(rawKodeOrName)?.kode ?? null;
}

export interface EkspedisiValidationResult {
  valid: boolean;
  code?: "EKSPEDISI_KANAL_MISMATCH" | "SLA_DOWNGRADE_FORBIDDEN" | "EKSPEDISI_NOT_FOUND";
  message?: string;
}

/**
 * Validasi logika ekspedisi saat Atur Pengiriman:
 * 1. Ekspedisi harus valid dan diizinkan untuk kanal pesanan (mis. SPX tidak boleh untuk TikTok/Tokopedia).
 * 2. Pesanan Instant/Sameday tidak boleh diturunkan ke layanan Reguler.
 */
export function validateEkspedisiForOrder(params: {
  kanal: KanalSimulasi;
  ekspedisiDiminta: string | null;
  ekspedisiDipilihKode: string;
}): EkspedisiValidationResult {
  const chosen = findEkspedisiRule(params.ekspedisiDipilihKode);
  if (!chosen) {
    return {
      valid: false,
      code: "EKSPEDISI_NOT_FOUND",
      message: `Ekspedisi '${params.ekspedisiDipilihKode}' tidak dikenali.`,
    };
  }

  if (!chosen.kanalDiizinkan.includes(params.kanal)) {
    return {
      valid: false,
      code: "EKSPEDISI_KANAL_MISMATCH",
      message: `${chosen.nama} tidak tersedia untuk kanal ${params.kanal.toUpperCase()}.`,
    };
  }

  const requested = findEkspedisiRule(params.ekspedisiDiminta);
  if (
    requested &&
    (requested.jenis === "sameday" || requested.jenis === "instant") &&
    chosen.jenis === "reguler"
  ) {
    return {
      valid: false,
      code: "SLA_DOWNGRADE_FORBIDDEN",
      message: `Pesanan ${requested.nama} (Instant/Sameday) tidak boleh diturunkan ke ${chosen.nama} (Reguler).`,
    };
  }

  return { valid: true };
}
