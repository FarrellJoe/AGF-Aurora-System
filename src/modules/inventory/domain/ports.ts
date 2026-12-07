export interface StockSnapshot {
  itemId: number;
  sku: string;
  tersedia: number;
  direservasi: number;
}

/**
 * Port baca inventaris (PRD Bagian 5 & Prompt Bagian 5 #7).
 * Modul pesanan hanya membaca saldo stok lewat port ini dan tidak menulis tabel modul inventaris.
 */
export interface InventoryReader {
  getStockByItemIds(itemIds: number[]): Promise<Map<number, StockSnapshot>>;
}

/**
 * Port stub untuk pencatatan mutasi stok keluar idempoten saat pickup dikonfirmasi (FR-5.6).
 */
export interface InventoryOutboundPort {
  recordPickupOutboundOnce(input: {
    pesananId: number;
    resi: string;
    items: Array<{ itemId: number; qty: number }>;
    waktu: Date;
  }): Promise<{ recorded: boolean }>;
}
