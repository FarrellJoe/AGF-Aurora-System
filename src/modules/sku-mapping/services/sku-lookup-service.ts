import { DrizzleSkuLookupRepository } from "../repositories/drizzle-sku-lookup-repository";
import { getDb } from "@/shared/db/client";

export class SkuLookupService {
  constructor(private readonly repo: DrizzleSkuLookupRepository) {}

  async findActiveItemId(tokoId: number, listingIdAsal: string): Promise<number | null> {
    return this.repo.findActiveItemId(tokoId, listingIdAsal);
  }
}

export function createSkuLookupService(): SkuLookupService {
  return new SkuLookupService(new DrizzleSkuLookupRepository(getDb()));
}
