import { getEnv } from "@/shared/config/env";
import { getDb } from "@/shared/db/client";
import { DrizzleIdempotencyStore } from "@/shared/idempotency/idempotency-store";
import { AesGcmPiiEncryptor } from "@/shared/security/encryption";
import { createSkuLookupService } from "@/modules/sku-mapping/services/sku-lookup-service";
import { ShopeeSimulatorAdapter } from "../adapters/shopee-simulator-adapter";
import { TikTokSimulatorAdapter } from "../adapters/tiktok-simulator-adapter";
import { TokopediaSimulatorAdapter } from "../adapters/tokopedia-simulator-adapter";
import { DrizzleIngestRepository } from "../repositories/drizzle-ingest-repository";
import { IngestService } from "./ingest-service";

let singleton: {
  ingestService: IngestService;
  idempotencyStore: DrizzleIdempotencyStore;
} | null = null;

export function getIngestRuntime() {
  if (singleton) return singleton;
  const env = getEnv();
  const db = getDb();
  const repo = new DrizzleIngestRepository(db);
  const encryptor = new AesGcmPiiEncryptor({
    keyId: env.ENCRYPTION_KEY_ID,
    keyHex: env.ENCRYPTION_KEY_HEX,
    blindIndexKeyHex: env.BLIND_INDEX_KEY_HEX,
  });

  const ingestService = new IngestService({
    repo,
    skuLookup: createSkuLookupService(),
    statusMapping: repo,
    encryptor,
    adapters: {
      shopee: new ShopeeSimulatorAdapter(),
      tiktok: new TikTokSimulatorAdapter(),
      tokopedia: new TokopediaSimulatorAdapter(),
    },
    clock: { now: () => new Date() },
  });

  singleton = {
    ingestService,
    idempotencyStore: new DrizzleIdempotencyStore(db),
  };
  return singleton;
}
