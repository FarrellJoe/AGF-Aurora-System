"use client";

import { ArrowLeft, CheckCircle2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  sfGetState,
  sfPlaceOrder,
  sfRequestReturn,
  sfSubscribe,
  type CartItem,
  type StoreOrder,
} from "@/shared/demo/storefront-store";

const COURIERS = [
  { id: "jne", label: "JNE Reguler (2–3 hari)", ongkir: 10000 },
  { id: "sicepat", label: "SiCepat BEST (1–2 hari)", ongkir: 18000 },
  { id: "gosend", label: "GoSend Instant / Same Day", ongkir: 25000 },
] as const;

const PAYMENTS = [
  { id: "qris", label: "QRIS (Simulasi instan)" },
  { id: "va", label: "Virtual Account BCA / Mandiri (Simulasi)" },
  { id: "ewallet", label: "E-Wallet GoPay / OVO / ShopeePay (Simulasi)" },
] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [penerima, setPenerima] = useState("Alya Pratama");
  const [hp, setHp] = useState("0812-3456-7890");
  const [alamat, setAlamat] = useState("Jl. Dipatiukur No. 48, Coblong");
  const [kota, setKota] = useState("Bandung");
  const [kurirId, setKurirId] = useState<(typeof COURIERS)[number]["id"]>("jne");
  const [bayarId, setBayarId] = useState<(typeof PAYMENTS)[number]["id"]>("qris");
  const [lastOrder, setLastOrder] = useState<StoreOrder | null>(null);
  const [returnNote, setReturnNote] = useState("");

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setCart(s.cart);
      setOrders(s.orders);
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  const selectedCourier = COURIERS.find((c) => c.id === kurirId) ?? COURIERS[0]!;
  const selectedPayment = PAYMENTS.find((p) => p.id === bayarId) ?? PAYMENTS[0]!;
  const subtotal = cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);
  const total = subtotal + (cart.length > 0 ? selectedCourier.ongkir : 0);

  function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    const res = sfPlaceOrder({
      penerima,
      kota,
      kurir: selectedCourier.label,
      ongkir: selectedCourier.ongkir,
      metodeBayar: selectedPayment.label,
    });
    setLastOrder(res.order);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#66635d] hover:text-[#111111]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke koleksi
      </Link>

      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
        CHECKOUT SIMULASI
      </p>
      <h1 className="mt-2 text-[48px] font-bold uppercase leading-[0.88] tracking-[-0.03em] sm:text-[64px]">
        SELESAIKAN <em className="sf-serif-italic">langkahmu.</em>
      </h1>

      {lastOrder ? (
        <section className="mt-10 border-2 border-[#111111] bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-[100px] w-[100px] items-center justify-center rounded-full bg-[#deeee5] text-[#1d9567]">
            <CheckCircle2 className="h-12 w-12" />
          </span>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            PESANAN SIMULASI TERCATAT
          </p>
          <h2 className="mt-1 text-4xl font-bold uppercase">{lastOrder.id}</h2>
          <p className="mt-2 text-sm text-[#66635d]">
            {lastOrder.penerima} ({lastOrder.kota}) · {lastOrder.kurir} · {lastOrder.metodeBayar}
          </p>
          <p className="mt-3 text-2xl font-bold text-[#111111]">{formatRp(lastOrder.total)}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-[50px] items-center bg-[#111111] px-6 text-sm font-bold uppercase text-white"
            >
              Belanja lagi
            </Link>
          </div>
        </section>
      ) : (
        <form onSubmit={handleCheckout} className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            {/* 01 Alamat */}
            <fieldset className="space-y-4 border border-[#e4e4e4] p-6">
              <legend className="px-2 text-xs font-bold uppercase tracking-[0.17em]">
                01. Alamat pengiriman
              </legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-nama" className="mb-1 block text-xs font-bold uppercase">
                    Nama penerima
                  </label>
                  <input
                    id="chk-nama"
                    required
                    value={penerima}
                    onChange={(e) => setPenerima(e.target.value)}
                    className="h-12 w-full border border-[#111111] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="chk-hp" className="mb-1 block text-xs font-bold uppercase">
                    No. WhatsApp
                  </label>
                  <input
                    id="chk-hp"
                    required
                    value={hp}
                    onChange={(e) => setHp(e.target.value)}
                    className="h-12 w-full border border-[#111111] px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="chk-alamat" className="mb-1 block text-xs font-bold uppercase">
                  Alamat lengkap
                </label>
                <input
                  id="chk-alamat"
                  required
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="h-12 w-full border border-[#111111] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="chk-kota" className="mb-1 block text-xs font-bold uppercase">
                  Kota / Kabupaten
                </label>
                <input
                  id="chk-kota"
                  required
                  value={kota}
                  onChange={(e) => setKota(e.target.value)}
                  className="h-12 w-full border border-[#111111] px-3 text-sm"
                />
              </div>
            </fieldset>

            {/* 02 Kurir */}
            <fieldset className="space-y-3 border border-[#e4e4e4] p-6">
              <legend className="px-2 text-xs font-bold uppercase tracking-[0.17em]">
                02. Kurir
              </legend>
              {COURIERS.map((c) => (
                <label
                  key={c.id}
                  className="flex cursor-pointer items-center justify-between border border-[#111111] p-4 text-sm"
                  style={{
                    backgroundColor: kurirId === c.id ? "#f6f3ed" : "#ffffff",
                  }}
                >
                  <span className="flex items-center gap-3 font-bold">
                    <input
                      type="radio"
                      name="kurir"
                      checked={kurirId === c.id}
                      onChange={() => setKurirId(c.id)}
                    />
                    {c.label}
                  </span>
                  <strong>{formatRp(c.ongkir)}</strong>
                </label>
              ))}
            </fieldset>

            {/* 03 Pembayaran */}
            <fieldset className="space-y-3 border border-[#e4e4e4] p-6">
              <legend className="px-2 text-xs font-bold uppercase tracking-[0.17em]">
                03. Pembayaran contoh (QRIS / Virtual Account)
              </legend>
              {PAYMENTS.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-3 border border-[#111111] p-4 text-sm font-bold"
                  style={{
                    backgroundColor: bayarId === p.id ? "#f6f3ed" : "#ffffff",
                  }}
                >
                  <input
                    type="radio"
                    name="bayar"
                    checked={bayarId === p.id}
                    onChange={() => setBayarId(p.id)}
                  />
                  {p.label}
                </label>
              ))}
            </fieldset>
          </div>

          {/* Right Sticky Dark Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 bg-[#111111] p-6 text-white">
              <h2 className="text-3xl font-bold uppercase">RINGKASAN</h2>
              {cart.length === 0 ? (
                <p className="mt-4 text-sm text-white/70">
                  Keranjang kosong. Tambahkan produk di halaman Beranda terlebih dahulu.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-white/15 text-sm">
                  {cart.map((c) => (
                    <li key={c.key} className="flex justify-between gap-2 py-2.5">
                      <span>
                        {c.nama} × {c.qty}
                      </span>
                      <strong>{formatRp(c.hargaSatuan * c.qty)}</strong>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 space-y-2 border-t border-white/20 pt-4 text-sm">
                <div className="flex justify-between text-white/75">
                  <span>Subtotal</span>
                  <span>{formatRp(subtotal)}</span>
                </div>
                <div className="flex justify-between text-white/75">
                  <span>Ongkir ({selectedCourier.label})</span>
                  <span>{cart.length > 0 ? formatRp(selectedCourier.ongkir) : "Rp0"}</span>
                </div>
                <div className="flex justify-between pt-2 text-lg font-bold">
                  <span>Total</span>
                  <span>{formatRp(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="mt-6 inline-flex h-[52px] w-full items-center justify-center bg-[#bd3628] px-5 text-sm font-bold uppercase tracking-[0.04em] text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Konfirmasi simulasi · {formatRp(total)}
              </button>
            </div>
          </aside>
        </form>
      )}

      {/* Riwayat Pesanan & Retur Mandiri (Bab 10 Laporan Analisis) */}
      {orders.length > 0 && (
        <section className="mt-14 border-t border-[#e4e4e4] pt-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            LACAK PESANAN &amp; RETUR MANDIRI
          </p>
          <h2 className="mt-1 text-3xl font-bold uppercase">RIWAYAT PESANAN SAYA</h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {orders.map((ord) => (
              <article key={ord.id} className="border border-[#111111] bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#66635d]">{ord.id}</p>
                    <p className="text-lg font-bold">{formatRp(ord.total)}</p>
                    <p className="text-xs text-[#66635d]">
                      {ord.kurir} · {ord.metodeBayar}
                    </p>
                  </div>
                  <span
                    className="px-3 py-1 text-xs font-bold uppercase"
                    style={{
                      backgroundColor:
                        ord.status === "retur_diajukan" ? "#fff7d6" : "#deeee5",
                      color: ord.status === "retur_diajukan" ? "#111111" : "#1d9567",
                    }}
                  >
                    {ord.status.replace("_", " ")}
                  </span>
                </div>

                {ord.status === "retur_diajukan" ? (
                  <p className="mt-3 border-l-4 border-[#f0b62b] bg-[#fff7d6] p-3 text-xs text-[#111111]">
                    <strong>Status Refund:</strong> Verifikasi foto retur ({ord.returCatatan})
                  </p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={returnNote}
                      onChange={(e) => setReturnNote(e.target.value)}
                      placeholder="Alasan retur mandiri (opsional)"
                      className="h-10 flex-1 border border-[#111111] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        sfRequestReturn(ord.id, returnNote);
                        setReturnNote("");
                      }}
                      className="inline-flex h-10 items-center gap-1.5 border border-[#111111] px-3 text-xs font-bold uppercase hover:bg-[#111111] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Ajukan retur
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
