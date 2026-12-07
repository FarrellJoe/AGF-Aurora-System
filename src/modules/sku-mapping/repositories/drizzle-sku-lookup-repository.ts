import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/shared/db/client";
import { skuMapping } from "@/shared/db/schema";

export class DrizzleSkuLookupRepository {
  constructor(private readonly db: AppDb) {}

  async findActiveItemId(tokoId: number, listingIdAsal: string): Promise<number | null> {
    const rows = await this.db
      .select({ itemId: skuMapping.itemId })
      .from(skuMapping)
      .where(
        and(
          eq(skuMapping.tokoId, tokoId),
          eq(skuMapping.listingIdAsal, listingIdAsal),
          eq(skuMapping.aktif, true),
        ),
      )
      .limit(1);
    return rows[0]?.itemId ?? null;
  }
}
