import { StubInventoryAdapter } from "@/modules/inventory/adapters/stub-inventory-reader";
import { getDb } from "@/shared/db/client";
import { DrizzleIdempotencyStore } from "@/shared/idempotency/idempotency-store";
import { DrizzleFulfillmentRepository } from "../repositories/drizzle-fulfillment-repository";
import { FulfillmentService } from "./fulfillment-service";

let singleton: {
  service: FulfillmentService;
  idempotencyStore: DrizzleIdempotencyStore;
} | null = null;

export function getFulfillmentRuntime() {
  if (singleton) return singleton;
  const db = getDb();
  singleton = {
    service: new FulfillmentService(
      new DrizzleFulfillmentRepository(db),
      new StubInventoryAdapter(),
    ),
    idempotencyStore: new DrizzleIdempotencyStore(db),
  };
  return singleton;
}
