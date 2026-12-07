import { randomBytes } from "node:crypto";
import { AppError } from "@/shared/errors/app-error";

export const RESI_QR_PREFIX = "AGF-RSI-";
export const BATCH_QR_PREFIX = "AGF-BCH-";

const COURIER_SHORT_CODES: Readonly<Record<string, string>> = {
  SPX_HEMAT: "SPXH",
  SPX_STANDARD: "SPXS",
  SPX_SAMEDAY: "SPXD",
  JNT_EXPRESS: "JNTE",
  JNT_CARGO: "JNTC",
  JNE_REGULER: "JNER",
  JNE_TRUCKING: "JNET",
  GOSEND_SAMEDAY: "GSD",
};

/**
 * Membangkitkan nomor resi uji unik yang mudah dibedakan dari resi kurir nyata
 * dengan prefix uji tetap `AGF-RSI-<EKSP>-<HEX8>`.
 */
export function generateTestResi(ekspedisiKode: string): string {
  const normalized = ekspedisiKode.trim().toUpperCase();
  const short = COURIER_SHORT_CODES[normalized] ?? normalized.replace(/[^A-Z0-9]/g, "").slice(0, 4);
  const rand = randomBytes(4).toString("hex").toUpperCase();
  return `${RESI_QR_PREFIX}${short}-${rand}`;
}

/**
 * Validasi kode QR pada layar scan resi (FR-5.3, PRD 12.2.6, UAT-09):
 * - Menerima QR resi (prefix AGF-RSI-)
 * - Menolak QR batch produksi (prefix AGF-BCH-) dengan 422 WRONG_CODE_TYPE (prefix_batch)
 */
export function validateQrResiCode(kode: string): string {
  const trimmed = kode.trim().toUpperCase();
  if (trimmed.startsWith(BATCH_QR_PREFIX) || trimmed.startsWith("BATCH-")) {
    throw new AppError(422, "WRONG_CODE_TYPE", "Kode ini bukan QR resi.", [
      { field: "kode", issue: "prefix_batch" },
    ]);
  }
  if (!trimmed.startsWith(RESI_QR_PREFIX) || trimmed.length < RESI_QR_PREFIX.length + 4) {
    throw new AppError(422, "WRONG_CODE_TYPE", "Format kode QR resi tidak dikenali.", [
      { field: "kode", issue: "invalid_resi_format" },
    ]);
  }
  return trimmed;
}
