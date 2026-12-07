import { createHmac, timingSafeEqual } from "node:crypto";
import { Errors } from "@/shared/errors/app-error";

export const MAX_TIMESTAMP_DRIFT_SECONDS = 300; // 5 menit (PRD 11.4)

export function signIngestPayload(
  rawBody: string,
  timestampSeconds: number,
  hmacSecret: string,
): string {
  const digest = createHmac("sha256", hmacSecret)
    .update(`${timestampSeconds}.${rawBody}`)
    .digest("hex");
  return `sha256=${digest}`;
}

export function verifyIngestRequestAuth(params: {
  authorizationHeader: string | null;
  signatureHeader: string | null;
  timestampHeader: string | null;
  rawBody: string;
  expectedServiceToken: string;
  hmacSecret: string;
  now: Date;
}): void {
  const {
    authorizationHeader,
    signatureHeader,
    timestampHeader,
    rawBody,
    expectedServiceToken,
    hmacSecret,
    now,
  } = params;

  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    throw Errors.unauthorized("Service token diperlukan untuk endpoint ingest.");
  }
  const providedToken = authorizationHeader.slice("Bearer ".length).trim();
  const a = Buffer.from(providedToken, "utf8");
  const b = Buffer.from(expectedServiceToken, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw Errors.unauthorized("Service token tidak valid.");
  }

  if (!timestampHeader || !/^\d+$/.test(timestampHeader)) {
    throw Errors.unauthorized("Header X-Timestamp tidak valid.");
  }
  const tsSeconds = Number(timestampHeader);
  const nowSeconds = Math.floor(now.getTime() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > MAX_TIMESTAMP_DRIFT_SECONDS) {
    throw Errors.unauthorized(
      "Timestamp request kedaluwarsa (selisih lebih dari 5 menit).",
    );
  }

  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    throw Errors.unauthorized("Header X-Signature tidak valid.");
  }
  const expectedSig = signIngestPayload(rawBody, tsSeconds, hmacSecret);
  const sigA = Buffer.from(signatureHeader, "utf8");
  const sigB = Buffer.from(expectedSig, "utf8");
  if (sigA.length !== sigB.length || !timingSafeEqual(sigA, sigB)) {
    throw Errors.unauthorized("Tanda tangan HMAC-SHA256 tidak valid.");
  }
}
