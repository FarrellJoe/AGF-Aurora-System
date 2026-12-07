import { getEnv } from "@/shared/config/env";
import { getDb } from "@/shared/db/client";
import { DrizzleIdempotencyStore } from "@/shared/idempotency/idempotency-store";
import { AesGcmPiiEncryptor } from "@/shared/security/encryption";
import { DrizzleOrderRepository } from "../repositories/drizzle-order-repository";
import { OrderService } from "./order-service";

let singleton: {
  service: OrderService;
  idempotencyStore: DrizzleIdempotencyStore;
} | null = null;

export function getOrderRuntime() {
  if (singleton) return singleton;
  const env = getEnv();
  const db = getDb();
  const encryptor = new AesGcmPiiEncryptor({
    keyId: env.ENCRYPTION_KEY_ID,
    keyHex: env.ENCRYPTION_KEY_HEX,
    blindIndexKeyHex: env.BLIND_INDEX_KEY_HEX,
  });

  singleton = {
    service: new OrderService(new DrizzleOrderRepository(db), encryptor),
    idempotencyStore: new DrizzleIdempotencyStore(db),
  };
  return singleton;
}
