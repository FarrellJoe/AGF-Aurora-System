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
  email: string;
  completedAt?: number;
  rating?: number;
  evidence?: string;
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
  email: string | null;
  wishlist: Record<string, boolean>;
  quote?: {title:string; total:number};
  cart: CartItem[];
  orders: StoreOrder[];
  b2bApproved: boolean;
  b2bStageIdx: number;
}

const STORAGE_KEY = "agf_storefront_v1";
const EVENT_NAME = "agf-storefront-changed";

function defaultState(): StorefrontState {
  return {
    email: null, wishlist: {},
    cart: [],
    orders: [],
    b2bApproved: false,
    b2bStageIdx: 1,
  };
}

const sessionKey = "agf-customer";
function storageKey(email: string | null) {
  return email ? STORAGE_KEY + ":" + email : STORAGE_KEY;
}

export function sfLogin(input: string | null) {
  const previous = read();
  const email = input?.trim().toLowerCase() || null;
  if (!email) {
    localStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event(EVENT_NAME));
    return;
  }
  localStorage.setItem(sessionKey,email);
  const state = read();
  if (!previous.email && previous.cart.length) {
    for (const item of previous.cart) {
      const match = state.cart.find(row => row.key === item.key);
      if (match) match.qty += item.qty;
      else state.cart.push(item);
    }
    write({...previous,cart:[]});
  }
  const pending = sessionStorage.getItem("agf-pending");
  sessionStorage.removeItem("agf-pending");
  if (pending) state.wishlist[pending] = true;
  write(state);
}

export function sfRequireLogin() {
  if (read().email) return true;
  window.dispatchEvent(new Event("agf-login"));
  return false;
}

export function sfToggleWishlist(id:string) {
  if (!sfRequireLogin()) {
    sessionStorage.setItem("agf-pending",id);
    return;
  }
  const state = read();
  state.wishlist[id] = !state.wishlist[id];
  write(state);
  sfToast(state.wishlist[id] ? "Disimpan ke Wishlist" : "Dihapus dari Wishlist");
}

function read(): StorefrontState {
  if (typeof window === "undefined") return defaultState();
  try {
    const email = localStorage.getItem(sessionKey);
    const raw = localStorage.getItem(storageKey(email));
    if (!raw) return {...defaultState(),email};
    if (raw) {
      const parsed = JSON.parse(raw) as StorefrontState;
      if (parsed && Array.isArray(parsed.cart)) return {...defaultState(),...parsed,email,orders:parsed.orders ?? []};
    }
  } catch {
    // ignore
  }
  return defaultState();
}

function write(next: StorefrontState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(next.email), JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch {
    sfToast("Gagal menyimpan. Periksa ruang penyimpanan browser.");
    throw new Error("Penyimpanan gagal");
  }
}

export function sfGetState(): StorefrontState {
  const state = read();
  return state.email ? state : {...state,orders:[]};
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
}): { state: StorefrontState; order: StoreOrder } | null {
  const state = read();
  if (!state.email || !state.cart.length) return null;
  const subtotal = state.cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);
  const order: StoreOrder = {
    email: state.email,
    id: "WEB-AGF-" + Date.now(),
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

function updateOrder(id:string, change:(order:StoreOrder)=>StoreOrder) {
  const state = read();
  const order = state.orders.find(o=>o.id===id);
  if (!state.email || !order || order.email!==state.email) return false;
  const next = change(order);
  if (next===order) return false;
  write({...state,orders:state.orders.map(o=>o===order?next:o)});
  return true;
}

export function sfAdvance(id:string) {
  return updateOrder(id,o=> {
    if (o.status==="diproses") return {...o,status:"dikirim"};
    if (o.status==="dikirim") return {...o,status:"selesai",completedAt:Date.now()};
    return o;
  });
}

export function sfRate(id:string,rating:number) {
  return updateOrder(id,o=>o.completedAt && !o.rating && Number.isInteger(rating) && rating>=1 && rating<=5 ? {...o,rating}:o);
}

export function canReturn(o:StoreOrder) {
  return o.status==="selesai" && !!o.completedAt && Date.now()-o.completedAt<=14*86400000;
}

export function sfRequestReturn(id:string,note:string,evidence:string) {
  return updateOrder(id,o=>canReturn(o) && note.trim().length>=10 && evidence.startsWith("data:image/jpeg;base64,") && evidence.length<1000000
    ? {...o,status:"retur_diajukan",returCatatan:note,evidence,refundStatus:"verifikasi_foto"} : o);
}

export function sfQuote(title:string,total:number) {
  write({...read(),quote:{title,total},b2bApproved:false,b2bStageIdx:1});
}

export function sfSetB2bProgress(approved: boolean, stageIdx: number): StorefrontState {
  const state = read();
  const next = { ...state, b2bApproved: approved, b2bStageIdx: stageIdx };
  write(next);
  return next;
}
