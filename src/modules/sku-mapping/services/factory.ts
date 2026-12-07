import { getDb } from "@/shared/db/client";
import { DrizzleIdempotencyStore } from "@/shared/idempotency/idempotency-store";
import { DrizzleSkuMappingRepository } from "../repositories/drizzle-sku-mapping-repository";
import { SkuMappingService } from "./sku-mapping-service";

let singleton: {
  service: SkuMappingService;
  idempotencyStore: DrizzleIdempotencyStore;
} | null = null;

export function getSkuMappingRuntime() {
  if (singleton) return singleton;
  const db = getDb();
  singleton = {
    service: new SkuMappingService(new DrizzleSkuMappingRepository(db)),
    idempotencyStore: new DrizzleIdempotencyStore(db),
  };
  return singleton;
}
