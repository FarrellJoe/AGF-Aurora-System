export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom<T>(rng: () => number, items: readonly T[]): T {
  const idx = Math.floor(rng() * items.length);
  return items[idx] ?? items[0]!;
}

export const SAMPLE_CITIES = [
  "Bandung",
  "Jakarta Selatan",
  "Yogyakarta",
  "Surabaya",
  "Semarang",
  "Bekasi",
] as const;

export const SAMPLE_BUYER_NAMES = [
  "Budi Santoso",
  "Siti Aminah",
  "Rina Kusuma",
  "Dewi Lestari",
  "Andi Pratama",
  "Hendra Wijaya",
] as const;

export const SAMPLE_KNOWN_LISTINGS = [
  { listingId: "AGF-EC-BK-M", nama: "AGF Everyday Crew Hitam M", harga: 35000 },
  { listingId: "AGF-SA-WH-L", nama: "AGF Sport Ankle Putih L", harga: 32000 },
  { listingId: "AGF-DR-EM-M", nama: "AGF Daily Rib Emerald M", harga: 38000 },
] as const;

export const SAMPLE_REGULAR_COURIERS = [
  "SPX Standard",
  "SPX Hemat",
  "J&T Express",
  "JNE Reguler",
] as const;

export const SAMPLE_NON_SHOPEE_REGULAR_COURIERS = [
  "J&T Express",
  "JNE Reguler",
  "JNE Trucking",
  "J&T Cargo",
] as const;

export const SAMPLE_FAST_COURIERS = [
  "GoSend Same Day",
  "SPX Sameday",
] as const;

export const SAMPLE_NON_SHOPEE_FAST_COURIERS = [
  "GoSend Same Day",
] as const;
