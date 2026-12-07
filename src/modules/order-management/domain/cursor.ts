import { Errors } from "@/shared/errors/app-error";

export interface OrderCursor {
  batasKirim: Date;
  id: number;
}

export function encodeOrderCursor(cursor: OrderCursor): string {
  const raw = `${cursor.batasKirim.toISOString()}|${cursor.id}`;
  return Buffer.from(raw, "utf8").toString("base64url");
}

export function decodeOrderCursor(token: string): OrderCursor {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 2) {
      throw new Error("Format cursor salah.");
    }
    const batasKirim = new Date(parts[0]!);
    const id = Number(parts[1]!);
    if (Number.isNaN(batasKirim.getTime()) || !Number.isInteger(id) || id <= 0) {
      throw new Error("Nilai cursor tidak valid.");
    }
    return { batasKirim, id };
  } catch {
    throw Errors.validationFailed("Parameter cursor tidak valid.", [
      { field: "cursor", issue: "Cursor tidak dapat didekode." },
    ]);
  }
}
