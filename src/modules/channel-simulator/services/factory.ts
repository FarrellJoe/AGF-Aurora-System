import { getIngestRuntime } from "@/modules/channel-ingest/services/factory";
import { getDb } from "@/shared/db/client";
import { DrizzleIdempotencyStore } from "@/shared/idempotency/idempotency-store";
import { DrizzleSimulatorRepository } from "../repositories/drizzle-simulator-repository";
import { SimulatorService } from "./simulator-service";

let singleton: {
  service: SimulatorService;
  idempotencyStore: DrizzleIdempotencyStore;
} | null = null;

export function getSimulatorRuntime() {
  if (singleton) return singleton;
  const db = getDb();
  const { ingestService } = getIngestRuntime();
  singleton = {
    service: new SimulatorService(new DrizzleSimulatorRepository(db), ingestService),
    idempotencyStore: new DrizzleIdempotencyStore(db),
  };
  return singleton;
}
