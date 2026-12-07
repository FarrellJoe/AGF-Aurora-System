import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import type { AppDb } from "@/shared/db/client";
import { idempotencyKeys } from "@/shared/db/schema";
import { Errors } from "@/shared/errors/app-error";

export interface StoredIdempotencyRecord {
  key: string;
  endpoint: string;
  payloadHash: string;
  statusCode: number;
  responseBody: unknown;
}

export interface IdempotencyStore {
  find(key: string): Promise<StoredIdempotencyRecord | null>;
  save(record: StoredIdempotencyRecord): Promise<void>;
}

export function hashCanonicalJson(value: unknown): string {
  return createHash("sha256").update(canonicalize(value)).digest("hex");
}

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalize(v)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`).join(",")}}`;
}

export async function executeIdempotent<T>(params: {
  store: IdempotencyStore;
  key: string | null;
  endpoint: string;
  payload: unknown;
  execute: () => Promise<{ statusCode: number; body: T }>;
}): Promise<{ statusCode: number; body: T; replayed: boolean }> {
  const { store, key, endpoint, payload, execute } = params;
  if (!key || key.trim().length === 0) {
    throw Errors.badRequest("Header Idempotency-Key wajib disertakan pada operasi tulis.");
  }

  const trimmedKey = key.trim();
  const payloadHash = hashCanonicalJson(payload);

  const existing = await store.find(trimmedKey);
  if (existing) {
    if (existing.payloadHash !== payloadHash || existing.endpoint !== endpoint) {
      throw Errors.idempotencyMismatch();
    }
    return {
      statusCode: existing.statusCode,
      body: existing.responseBody as T,
      replayed: true,
    };
  }

  const result = await execute();
  await store.save({
    key: trimmedKey,
    endpoint,
    payloadHash,
    statusCode: result.statusCode,
    responseBody: result.body,
  });

  return { statusCode: result.statusCode, body: result.body, replayed: false };
}

export class DrizzleIdempotencyStore implements IdempotencyStore {
  constructor(private readonly db: AppDb) {}

  async find(key: string): Promise<StoredIdempotencyRecord | null> {
    const rows = await this.db
      .select()
      .from(idempotencyKeys)
      .where(eq(idempotencyKeys.key, key))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      key: row.key,
      endpoint: row.endpoint,
      payloadHash: row.payloadHash,
      statusCode: row.statusCode,
      responseBody: row.responseBody,
    };
  }

  async save(record: StoredIdempotencyRecord): Promise<void> {
    await this.db
      .insert(idempotencyKeys)
      .values({
        key: record.key,
        endpoint: record.endpoint,
        payloadHash: record.payloadHash,
        statusCode: record.statusCode,
        responseBody: record.responseBody,
      })
      .onConflictDoNothing({ target: idempotencyKeys.key });
  }
}

export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly records = new Map<string, StoredIdempotencyRecord>();

  async find(key: string): Promise<StoredIdempotencyRecord | null> {
    return this.records.get(key) ?? null;
  }

  async save(record: StoredIdempotencyRecord): Promise<void> {
    if (!this.records.has(record.key)) {
      this.records.set(record.key, record);
    }
  }
}
