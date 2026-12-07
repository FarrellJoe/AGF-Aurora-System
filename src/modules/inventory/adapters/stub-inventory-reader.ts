import type {
  InventoryOutboundPort,
  InventoryReader,
  StockSnapshot,
} from "../domain/ports";

export class StubInventoryAdapter implements InventoryReader, InventoryOutboundPort {
  private readonly outboundRecordedForOrders = new Set<number>();

  async getStockByItemIds(itemIds: number[]): Promise<Map<number, StockSnapshot>> {
    const result = new Map<number, StockSnapshot>();
    for (const itemId of itemIds) {
      result.set(itemId, {
        itemId,
        sku: `AGF-ITEM-${itemId}`,
        tersedia: 100,
        direservasi: 0,
      });
    }
    return result;
  }

  async recordPickupOutboundOnce(input: {
    pesananId: number;
    resi: string;
    items: Array<{ itemId: number; qty: number }>;
    waktu: Date;
  }): Promise<{ recorded: boolean }> {
    if (this.outboundRecordedForOrders.has(input.pesananId)) {
      return { recorded: false };
    }
    this.outboundRecordedForOrders.add(input.pesananId);
    return { recorded: true };
  }

  hasRecordedOutbound(pesananId: number): boolean {
    return this.outboundRecordedForOrders.has(pesananId);
  }
}
