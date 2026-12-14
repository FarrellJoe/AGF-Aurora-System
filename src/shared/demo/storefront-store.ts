"use client";

import {
  BUNDLE_TIERS,
  STORE_PRODUCTS,
  type StoreProduct,
} from "@/modules/storefront/domain/catalog";

export interface CartItem {
  key: string;
  type: "product" | "bundle";
  id: string;
  sku: string;
  nama: string;
  subjudul: string;
  hargaSatuan: number;
  qty: number;
  bundleItems?: string[];
  imageSrc?: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

export interface StoreOrder {
  id: string;
  waktu: string;
  penerima: string;
  kota: string;
  kurir: string;
  ongkir: number;
  metodeBayar: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  status: "menunggu_bayar" | "diproses" | "dikirim" | "selesai" | "retur_diajukan";
  returCatatan?: string;
  refundStatus?: "belum_ada" | "verifikasi_foto" | "refund_diproses" | "refund_selesai";
}

export interface StorefrontState {
  cart: CartItem[];
  orders: StoreOrder[];
  b2bApproved: boolean;
  b2bStageIdx: number;
}

const STORAGE_KEY = "agf_storefront_v1";
const EVENT_NAME = "agf-storefront-changed";

function defaultState(): StorefrontState {
  return {
    cart: [],
    orders: [],
    b2bApproved: false,
    b2bStageIdx: 2,
  };
}

function read(): StorefrontState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StorefrontState;
      if (parsed && Array.isArray(parsed.cart)) return parsed;
    }
  } catch {
    // ignore
  }
  return defaultState();
}

function write(next: StorefrontState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    // ignore
  }
}

export function sfGetState(): StorefrontState {
  return read();
}

export function sfSubscribe(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT_NAME, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT_NAME, cb);
    window.removeEventListener("storage", cb);
  };
}

export function sfToast(message: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("agf-sf-toast", { detail: message }));
}

export function sfOpenCart(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("agf-sf-open-cart"));
}

export function sfOpenFitGuide(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("agf-sf-open-fit-guide"));
}

export function sfAddProduct(product: StoreProduct, qty = 1): StorefrontState {
  const state = read();
  const key = `prod:${product.id}`;
  const existing = state.cart.find((c) => c.key === key);
  const cart = existing
    ? state.cart.map((c) => (c.key === key ? { ...c, qty: c.qty + qty } : c))
    : [
        ...state.cart,
        {
          key,
          type: "product" as const,
          id: product.id,
          sku: product.sku,
          nama: product.nama,
          subjudul: product.subjudul,
          hargaSatuan: product.harga,
          qty,
          imageSrc: product.images[0]?.src,
          swatchPrimary: product.swatchPrimary,
          swatchSecondary: product.swatchSecondary,
        },
      ];
  const next = { ...state, cart };
  write(next);
  sfToast(`${product.nama} (${qty} psg) ditambahkan ke keranjang.`);
  return next;
}

export function sfAddBundle(tierId: "A14" | "A15", productIds: string[]): StorefrontState {
  const tier = BUNDLE_TIERS.find((t) => t.id === tierId);
  if (!tier) return read();
  const names = productIds.map(
    (pid) => STORE_PRODUCTS.find((p) => p.id === pid)?.nama ?? pid,
  );
  const state = read();
  const key = `bundle:${tier.id}:${productIds.join("-")}`;
  const existing = state.cart.find((c) => c.key === key);
  const cart = existing
    ? state.cart.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c))
    : [
        ...state.cart,
        {
          key,
          type: "bundle" as const,
          id: tier.id,
          sku: tier.sku,
          nama: `${tier.nama} (${tier.jumlahPasang} pasang)`,
          subjudul: names.join(", "),
          hargaSatuan: tier.hargaPaket,
          qty: 1,
          bundleItems: names,
          swatchPrimary: "#111111",
          swatchSecondary: "#bd3628",
        },
      ];
  const next = { ...state, cart };
  write(next);
  sfToast(`${tier.nama} ditambahkan ke keranjang.`);
  return next;
}

export function sfUpdateCartQty(key: string, delta: number): StorefrontState {
  const state = read();
  const cart = state.cart
    .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
    .filter((c) => c.qty > 0);
  const next = { ...state, cart };
  write(next);
  return next;
}

export function sfRemoveCartItem(key: string): StorefrontState {
  const state = read();
  const next = { ...state, cart: state.cart.filter((c) => c.key !== key) };
  write(next);
  return next;
}

export function sfPlaceOrder(input: {
  penerima: string;
  kota: string;
  kurir: string;
  ongkir: number;
  metodeBayar: string;
}): { state: StorefrontState; order: StoreOrder } {
  const state = read();
  const subtotal = state.cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);
  const order: StoreOrder = {
    id: `WEB-AGF-${String(Date.now()).slice(-6)}`,
    waktu: new Date().toISOString(),
    penerima: input.penerima,
    kota: input.kota,
    kurir: input.kurir,
    ongkir: input.ongkir,
    metodeBayar: input.metodeBayar,
    items: state.cart,
    subtotal,
    total: subtotal + input.ongkir,
    status: "diproses",
    refundStatus: "belum_ada",
  };
  const next: StorefrontState = {
    ...state,
    cart: [],
    orders: [order, ...state.orders],
  };
  write(next);
  return { state: next, order };
}

export function sfRequestReturn(orderId: string, catatan: string): StorefrontState {
  const state = read();
  const orders = state.orders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          status: "retur_diajukan" as const,
          returCatatan: catatan.trim() || "Pengajuan retur mandiri pelanggan",
          refundStatus: "verifikasi_foto" as const,
        }
      : o,
  );
  const next = { ...state, orders };
  write(next);
  sfToast(`Retur mandiri untuk ${orderId} diajukan.`);
  return next;
}

export function sfSetB2bProgress(approved: boolean, stageIdx: number): StorefrontState {
  const state = read();
  const next = { ...state, b2bApproved: approved, b2bStageIdx: stageIdx };
  write(next);
  return next;
}
