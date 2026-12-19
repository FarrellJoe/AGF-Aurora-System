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

export interface TrackingCheckpoint {
  waktu: string;
  lokasi: string;
  kota: string;
  status: string;
  keterangan: string;
}

export interface CustomerProfile {
  nama: string;
  email: string;
  provider: "google" | "email";
  avatarUrl?: string;
  avatarBg: string;
  telepon: string;
  alamat: string;
  kota: string;
  bergabungSejak: string;
}

export const GOOGLE_DEMO_ACCOUNTS: readonly CustomerProfile[] = [
  {
    nama: "Alya Pratama",
    email: "alya.pratama@gmail.com",
    provider: "google",
    avatarUrl: "/images/editorial/wanita.webp",
    avatarBg: "#0EA5E9",
    telepon: "0812-3456-7890",
    alamat: "Jl. Dipatiukur No. 48, Coblong",
    kota: "Bandung",
    bergabungSejak: "2026-01-12T08:00:00.000Z",
  },
  {
    nama: "Raka Mahendra",
    email: "raka.mahendra@gmail.com",
    provider: "google",
    avatarUrl: "/images/editorial/ootd-kantor.webp",
    avatarBg: "#111827",
    telepon: "0813-8821-4402",
    alamat: "Jl. Kemang Raya No. 19, Mampang Prapatan",
    kota: "Jakarta Selatan",
    bergabungSejak: "2026-03-04T09:30:00.000Z",
  },
  {
    nama: "Nadia Kusuma",
    email: "nadia.kusuma@gmail.com",
    provider: "google",
    avatarUrl: "/images/editorial/ootd-kampus.webp",
    avatarBg: "#C026D3",
    telepon: "0857-2201-9180",
    alamat: "Jl. Cihanjuang No. 112, Cibabat",
    kota: "Cimahi",
    bergabungSejak: "2026-06-18T11:15:00.000Z",
  },
] as const;

export interface StoreOrder {
  email: string;
  completedAt?: number;
  rating?: number;
  evidence?: string;
  id: string;
  resi?: string;
  paymentRef?: string;
  waktu: string;
  penerima: string;
  alamat?: string;
  kota: string;
  kurir: string;
  ongkir: number;
  metodeBayar: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  status: "menunggu_bayar" | "diproses" | "dikirim" | "selesai" | "retur_diajukan";
  trackingLog?: TrackingCheckpoint[];
  returCatatan?: string;
  refundStatus?: "belum_ada" | "verifikasi_foto" | "refund_diproses" | "refund_selesai";
}

export interface B2bOrder {
  id: string; // e.g. ORD-AGF-0012 or RFQ-AGF-2612...
  quotationNo: string; // e.g. Q-0012 Rev. 1
  jenis: "grosir" | "custom";
  title: string;
  perusahaan: string;
  picNama: string;
  picHp: string;
  picEmail: string;
  kota: string;
  catatan?: string;
  namaFileDesain?: string;
  total: number;
  dp30: number;
  pelunasan70: number;
  approved: boolean;
  dpPaid: boolean;
  finalPaid: boolean;
  stageIdx: number; // 0..8 (9 stages)
  batchQrCode?: string;
  resiKargo?: string;
  estimasiHariKerja: string;
  revisiCatatan?: string;
  dibuatAt: string;
  diubahAt: string;
}

export interface StorefrontState {
  email: string | null;
  profile: CustomerProfile | null;
  wishlist: Record<string, boolean>;
  quote?: { title: string; total: number };
  cart: CartItem[];
  orders: StoreOrder[];
  b2bOrders: B2bOrder[];
  b2bApproved: boolean;
  b2bStageIdx: number;
}

const STORAGE_KEY = "agf_storefront_v1";
const EVENT_NAME = "agf-storefront-changed";

export function makeSeedB2bOrder(): B2bOrder {
  return {
    id: "ORD-AGF-0012",
    quotationNo: "Q-0012 Rev. 1",
    jenis: "custom",
    title: "120 pasang Custom Motif Crew (Logo Perusahaan)",
    perusahaan: "PT Karya Kreatif Nusantara",
    picNama: "Alya Pratama",
    picHp: "0812-3456-7890",
    picEmail: "alya.pratama@gmail.com",
    kota: "Bandung",
    catatan: "Warna dasar Navy dengan logo perusahaan di sisi betis luar, kemasan individual.",
    namaFileDesain: "logo-kkn-vector.pdf",
    total: 3000000,
    dp30: 900000,
    pelunasan70: 2100000,
    approved: false,
    dpPaid: false,
    finalPaid: false,
    stageIdx: 1,
    batchQrCode: "AGF-BCH-2612-0012",
    resiKargo: "AGF-KRG-001289",
    estimasiHariKerja: "10–14 hari kerja",
    dibuatAt: "2026-12-18T03:00:00.000Z",
    diubahAt: "2026-12-18T05:30:00.000Z",
  };
}

function defaultState(): StorefrontState {
  return {
    email: null,
    profile: null,
    wishlist: {},
    cart: [],
    orders: [],
    b2bOrders: [makeSeedB2bOrder()],
    b2bApproved: false,
    b2bStageIdx: 1,
  };
}

function makeDefaultProfile(email: string): CustomerProfile {
  const local = email.includes("@") ? email.split("@")[0]! : email;
  const formattedName = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ");
  return {
    nama: formattedName || "Pelanggan AGF",
    email,
    provider: "email",
    avatarBg: "#0EA5E9",
    telepon: "0812-3456-7890",
    alamat: "Jl. Dipatiukur No. 48, Coblong",
    kota: "Bandung",
    bergabungSejak: new Date().toISOString(),
  };
}

function generateResi(kurir: string): string {
  const code = kurir.toLowerCase().includes("sicepat")
    ? "SCP"
    : kurir.toLowerCase().includes("gosend")
      ? "GSD"
      : "JNE";
  const tail = String(Date.now()).slice(-7);
  return `AGF-${code}-${tail}`;
}

export function buildOrderTrackingLog(order: StoreOrder): TrackingCheckpoint[] {
  if (order.trackingLog && order.trackingLog.length > 0) return order.trackingLog;
  const baseTime = new Date(order.waktu).getTime();
  const fmt = (offsetMin: number) => new Date(baseTime + offsetMin * 60_000).toISOString();
  const logs: TrackingCheckpoint[] = [
    {
      waktu: fmt(0),
      lokasi: "Gudang AGF Leuwigajah",
      kota: "Cimahi",
      status: "Pesanan dibuat",
      keterangan: `Pembayaran via ${order.metodeBayar} terverifikasi dan pesanan diteruskan ke gudang.`,
    },
    {
      waktu: fmt(25),
      lokasi: "Gudang AGF Leuwigajah",
      kota: "Cimahi",
      status: "Diproses & QC selesai",
      keterangan: "Tim gudang memeriksa kesesuaian artikel & mengemas paket dengan segel AGF.",
    },
  ];
  if (order.status === "dikirim" || order.status === "selesai" || order.status === "retur_diajukan") {
    logs.push(
      {
        waktu: fmt(90),
        lokasi: `Drop Point ${order.kurir.split(" ")[0]} Cimahi Selatan`,
        kota: "Cimahi",
        status: "Diserahkan ke kurir",
        keterangan: `Paket di-pickup oleh ${order.kurir} dengan nomor resi ${order.resi ?? "AGF-EXP"}.`,
      },
      {
        waktu: fmt(210),
        lokasi: "Hub Sortir Bandung (Soekarno-Hatta)",
        kota: "Bandung",
        status: "Tiba di pusat sortir",
        keterangan: `Paket selesai disortir di Bandung dan berangkat menuju ${order.kota}.`,
      },
      {
        waktu: fmt(420),
        lokasi: `Gudang Pengantaran ${order.kota}`,
        kota: order.kota,
        status: "Sedang diantar kurir",
        keterangan: `Kurir sedang menuju alamat penerima (${order.penerima}) di ${order.kota}.`,
      },
    );
  }
  if (order.status === "selesai" || order.status === "retur_diajukan") {
    logs.push({
      waktu: order.completedAt ? new Date(order.completedAt).toISOString() : fmt(540),
      lokasi: order.alamat ? `${order.alamat}, ${order.kota}` : order.kota,
      kota: order.kota,
      status: "Paket diterima",
      keterangan: `Paket diterima dengan baik oleh ${order.penerima}.`,
    });
  }
  return logs;
}

const sessionKey = "agf-customer";
function storageKey(email: string | null) {
  return email ? STORAGE_KEY + ":" + email : STORAGE_KEY;
}

export function sfLogin(input: string | null, profileOverride?: Partial<CustomerProfile>) {
  const previous = read();
  const email = input?.trim().toLowerCase() || null;
  if (!email) {
    localStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event(EVENT_NAME));
    return;
  }
  localStorage.setItem(sessionKey, email);
  const state = read();
  if (!previous.email && previous.cart.length) {
    for (const item of previous.cart) {
      const match = state.cart.find((row) => row.key === item.key);
      if (match) match.qty += item.qty;
      else state.cart.push(item);
    }
    write({ ...previous, cart: [] });
  }
  const pending = sessionStorage.getItem("agf-pending");
  sessionStorage.removeItem("agf-pending");
  if (pending) state.wishlist[pending] = true;

  const existingProfile = state.profile ?? makeDefaultProfile(email);
  state.profile = {
    ...existingProfile,
    ...profileOverride,
    email,
  };
  write(state);
}

export function sfLoginWithGoogle(account: CustomerProfile) {
  sfLogin(account.email, {
    nama: account.nama,
    provider: "google",
    avatarUrl: account.avatarUrl,
    avatarBg: account.avatarBg,
    telepon: account.telepon,
    alamat: account.alamat,
    kota: account.kota,
    bergabungSejak: account.bergabungSejak,
  });
}

export function sfUpdateProfile(patch: Partial<Omit<CustomerProfile, "email" | "provider">>) {
  const state = read();
  if (!state.email) return;
  const current = state.profile ?? makeDefaultProfile(state.email);
  write({
    ...state,
    profile: {
      ...current,
      ...patch,
    },
  });
  sfToast("Profil akun berhasil diperbarui.");
}

export function sfRequireLogin() {
  if (read().email) return true;
  window.dispatchEvent(new Event("agf-login"));
  return false;
}

export function sfToggleWishlist(id: string) {
  if (!sfRequireLogin()) {
    sessionStorage.setItem("agf-pending", id);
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
    if (!raw) {
      return {
        ...defaultState(),
        email,
        profile: email ? makeDefaultProfile(email) : null,
      };
    }
    if (raw) {
      const parsed = JSON.parse(raw) as StorefrontState;
      if (parsed && Array.isArray(parsed.cart)) {
        return {
          ...defaultState(),
          ...parsed,
          email,
          profile: email ? (parsed.profile ?? makeDefaultProfile(email)) : null,
          orders: parsed.orders ?? [],
          b2bOrders:
            Array.isArray(parsed.b2bOrders) && parsed.b2bOrders.length > 0
              ? parsed.b2bOrders
              : [makeSeedB2bOrder()],
        };
      }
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
  return state.email ? state : { ...state, orders: [] };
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
  alamat?: string;
  kota: string;
  kurir: string;
  ongkir: number;
  metodeBayar: string;
  paymentRef?: string;
}): { state: StorefrontState; order: StoreOrder } | null {
  const state = read();
  if (!state.email || !state.cart.length) return null;
  const subtotal = state.cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);
  const now = new Date();
  const resi = generateResi(input.kurir);
  const order: StoreOrder = {
    email: state.email,
    id: "WEB-AGF-" + Date.now(),
    resi,
    paymentRef: input.paymentRef,
    waktu: now.toISOString(),
    penerima: input.penerima,
    alamat: input.alamat,
    kota: input.kota,
    kurir: input.kurir,
    ongkir: input.ongkir,
    metodeBayar: input.metodeBayar,
    items: state.cart,
    subtotal,
    total: subtotal + input.ongkir,
    status: "diproses",
    trackingLog: [
      {
        waktu: now.toISOString(),
        lokasi: "Gudang AGF Leuwigajah",
        kota: "Cimahi",
        status: "Pembayaran terverifikasi",
        keterangan: `Pembayaran via ${input.metodeBayar} diterima. Pesanan masuk antrean pengemasan.`,
      },
      {
        waktu: new Date(now.getTime() + 12 * 60_000).toISOString(),
        lokasi: "Gudang AGF Leuwigajah",
        kota: "Cimahi",
        status: "QC & pengemasan selesai",
        keterangan: `Pesanan siap di-pickup oleh ${input.kurir} (Resi ${resi}).`,
      },
    ],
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

function updateOrder(id: string, change: (order: StoreOrder) => StoreOrder) {
  const state = read();
  const order = state.orders.find((o) => o.id === id);
  if (!state.email || !order || order.email !== state.email) return false;
  const next = change(order);
  if (next === order) return false;
  write({ ...state, orders: state.orders.map((o) => (o === order ? next : o)) });
  return true;
}

export function sfAdvance(id: string) {
  return updateOrder(id, (o) => {
    const existingLog = buildOrderTrackingLog(o);
    const now = Date.now();
    if (o.status === "diproses") {
      const transitSteps: TrackingCheckpoint[] = [
        {
          waktu: new Date(now).toISOString(),
          lokasi: `Drop Point ${o.kurir.split(" ")[0]} Cimahi Selatan`,
          kota: "Cimahi",
          status: "Paket diserahkan ke kurir",
          keterangan: `Paket telah di-scan keluar dari Cimahi Selatan dengan resi ${o.resi ?? "AGF-EXP"}.`,
        },
        {
          waktu: new Date(now + 45 * 60_000).toISOString(),
          lokasi: "Hub Sortir Bandung (Soekarno-Hatta)",
          kota: "Bandung",
          status: "Tiba di pusat sortir Bandung",
          keterangan: `Paket sedang disortir di Hub Bandung untuk diteruskan menuju ${o.kota}.`,
        },
        {
          waktu: new Date(now + 140 * 60_000).toISOString(),
          lokasi: `Gerai Pengantaran ${o.kota}`,
          kota: o.kota,
          status: `Dalam perjalanan menuju alamat di ${o.kota}`,
          keterangan: `Kurir ${o.kurir} membawa paket menuju ${o.alamat ? `${o.alamat}, ` : ""}${o.kota}.`,
        },
      ];
      return {
        ...o,
        status: "dikirim",
        trackingLog: [...existingLog, ...transitSteps],
      };
    }
    if (o.status === "dikirim") {
      return {
        ...o,
        status: "selesai",
        completedAt: now,
        trackingLog: [
          ...existingLog,
          {
            waktu: new Date(now).toISOString(),
            lokasi: o.alamat ? `${o.alamat}, ${o.kota}` : o.kota,
            kota: o.kota,
            status: "Paket diterima",
            keterangan: `Paket telah diterima langsung oleh ${o.penerima}.`,
          },
        ],
      };
    }
    return o;
  });
}

export function sfRate(id: string, rating: number) {
  return updateOrder(id, (o) =>
    o.completedAt && !o.rating && Number.isInteger(rating) && rating >= 1 && rating <= 5
      ? { ...o, rating }
      : o,
  );
}

export function canReturn(o: StoreOrder) {
  return o.status === "selesai" && !!o.completedAt && Date.now() - o.completedAt <= 14 * 86400000;
}

export function sfRequestReturn(id: string, note: string, evidence: string) {
  return updateOrder(id, (o) =>
    canReturn(o) &&
    note.trim().length >= 10 &&
    evidence.startsWith("data:image/jpeg;base64,") &&
    evidence.length < 1000000
      ? { ...o, status: "retur_diajukan", returCatatan: note, evidence, refundStatus: "verifikasi_foto" }
      : o,
  );
}

export function sfQuote(title: string, total: number) {
  write({ ...read(), quote: { title, total }, b2bApproved: false, b2bStageIdx: 1 });
}

export function sfCreateB2bOrder(input: {
  jenis: "grosir" | "custom";
  title: string;
  perusahaan: string;
  picNama: string;
  picHp: string;
  picEmail: string;
  kota: string;
  catatan?: string;
  namaFileDesain?: string;
  total: number;
}): B2bOrder {
  const state = read();
  const suffix = String(Date.now()).slice(-4);
  const now = new Date().toISOString();
  const order: B2bOrder = {
    id: `RFQ-AGF-${suffix}`,
    quotationNo: `Q-${suffix} Rev. 1`,
    jenis: input.jenis,
    title: input.title,
    perusahaan: input.perusahaan.trim() || "Perusahaan / Tim",
    picNama: input.picNama.trim() || "PIC Pemesan",
    picHp: input.picHp.trim() || "0812-0000-0000",
    picEmail: input.picEmail.trim() || state.email || "pic@perusahaan.co.id",
    kota: input.kota.trim() || "Bandung",
    catatan: input.catatan?.trim() || undefined,
    namaFileDesain: input.namaFileDesain,
    total: input.total,
    dp30: Math.round(input.total * 0.3),
    pelunasan70: input.total - Math.round(input.total * 0.3),
    approved: false,
    dpPaid: false,
    finalPaid: false,
    stageIdx: 0, // Menunggu tim Sales internal menerbitkan penawaran resmi
    batchQrCode: `AGF-BCH-2612-${suffix}`,
    resiKargo: `AGF-KRG-${suffix}89`,
    estimasiHariKerja: input.jenis === "grosir" ? "2–4 hari kerja" : "10–14 hari kerja",
    dibuatAt: now,
    diubahAt: now,
  };
  write({
    ...state,
    quote: { title: order.title, total: order.total },
    b2bApproved: false,
    b2bStageIdx: 1,
    b2bOrders: [order, ...state.b2bOrders],
  });
  return order;
}

export function sfUpdateB2bOrder(
  id: string,
  updater: (order: B2bOrder) => B2bOrder,
): B2bOrder | null {
  const state = read();
  let updated: B2bOrder | null = null;
  const nextOrders = state.b2bOrders.map((o) => {
    if (o.id !== id) return o;
    updated = { ...updater(o), diubahAt: new Date().toISOString() };
    return updated;
  });
  if (!updated) return null;
  const active = updated as B2bOrder;
  write({
    ...state,
    b2bApproved: active.approved,
    b2bStageIdx: active.stageIdx,
    b2bOrders: nextOrders,
  });
  return active;
}

export function sfSetB2bProgress(approved: boolean, stageIdx: number): StorefrontState {
  const state = read();
  const next = { ...state, b2bApproved: approved, b2bStageIdx: stageIdx };
  write(next);
  return next;
}
