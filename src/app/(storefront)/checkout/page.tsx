"use client";

import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, CreditCard, MapPin, Truck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AgfPillButton,
  AgfPillLink,
  AgfPixelCluster,
} from "@/components/storefront/agf-ui-primitives";
import {
  sfGetState,
  sfPlaceOrder,
  sfRequireLogin,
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
  const [email, setEmail] = useState<string | null>(null);
  const [penerima, setPenerima] = useState("Alya Pratama");
  const [hp, setHp] = useState("0812-3456-7890");
  const [alamat, setAlamat] = useState("Jl. Dipatiukur No. 48, Coblong");
  const [kota, setKota] = useState("Bandung");
  const [kurirId, setKurirId] = useState<(typeof COURIERS)[number]["id"]>("jne");
  const [bayarId, setBayarId] = useState<(typeof PAYMENTS)[number]["id"]>("qris");
  const [lastOrder, setLastOrder] = useState<StoreOrder | null>(null);

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setCart(s.cart);
      setEmail(s.email);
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
    if (!cart.length || !sfRequireLogin()) return;
    const res = sfPlaceOrder({
      penerima,
      kota,
      kurir: selectedCourier.label,
      ongkir: selectedCourier.ongkir,
      metodeBayar: selectedPayment.label,
    });
    if (res) setLastOrder(res.order);
  }

  return (
    <div className="bg-[#F9FAFB] py-10 md:py-14">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] transition-colors hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke koleksi</span>
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                Checkout Simulasi
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl md:text-5xl">
              Selesaikan pesananmu.
            </h1>
          </div>
          <AgfPixelCluster className="hidden sm:inline-grid" />
        </div>

        {lastOrder && email === lastOrder.email ? (
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center md:p-12"
          >
            <span className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#33B27C]/15 text-[#33B27C]">
              <CheckCircle2 className="h-10 w-10" />
            </span>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
              Pesanan Simulasi Tercatat
            </p>
            <h2 className="mt-1 text-3xl font-bold text-[#111827]">{lastOrder.id}</h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              {lastOrder.penerima} ({lastOrder.kota}) · {lastOrder.kurir} · {lastOrder.metodeBayar}
            </p>
            <p className="mt-3 text-2xl font-bold tabular-nums text-[#111827]">
              {formatRp(lastOrder.total)}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <AgfPillLink href="/akun" variant="cyan">
                Lacak pesanan
              </AgfPillLink>
              <AgfPillLink href="/" variant="primary">
                Belanja lagi
              </AgfPillLink>
            </div>
          </motion.section>
        ) : (
          <form onSubmit={handleCheckout} className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              {/* 01 Alamat */}
              <fieldset className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <legend className="flex items-center gap-2 px-1 text-sm font-bold text-[#111827]">
                  <MapPin className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                  <span>01. Alamat Pengiriman</span>
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="chk-nama"
                      className="mb-1.5 block text-xs font-semibold text-[#374151]"
                    >
                      Nama penerima
                    </label>
                    <input
                      id="chk-nama"
                      required
                      value={penerima}
                      onChange={(e) => setPenerima(e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="chk-hp"
                      className="mb-1.5 block text-xs font-semibold text-[#374151]"
                    >
                      No. WhatsApp
                    </label>
                    <input
                      id="chk-hp"
                      required
                      value={hp}
                      onChange={(e) => setHp(e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="chk-alamat"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Alamat lengkap
                  </label>
                  <input
                    id="chk-alamat"
                    required
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="chk-kota"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Kota / Kabupaten
                  </label>
                  <input
                    id="chk-kota"
                    required
                    value={kota}
                    onChange={(e) => setKota(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  />
                </div>
              </fieldset>

              {/* 02 Kurir */}
              <fieldset className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <legend className="flex items-center gap-2 px-1 text-sm font-bold text-[#111827]">
                  <Truck className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                  <span>02. Pilih Kurir</span>
                </legend>
                {COURIERS.map((c) => {
                  const selected = kurirId === c.id;
                  return (
                    <label
                      key={c.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm transition-colors ${
                        selected
                          ? "border-[#0EA5E9] bg-[#0EA5E9]/5 ring-1 ring-[#0EA5E9]"
                          : "border-[#E5E7EB] bg-white hover:border-[#111827]/30"
                      }`}
                    >
                      <span className="flex items-center gap-3 font-medium text-[#111827]">
                        <input
                          type="radio"
                          name="kurir"
                          checked={selected}
                          onChange={() => setKurirId(c.id)}
                          className="accent-[#0EA5E9]"
                        />
                        {c.label}
                      </span>
                      <strong className="tabular-nums text-[#111827]">
                        {formatRp(c.ongkir)}
                      </strong>
                    </label>
                  );
                })}
              </fieldset>

              {/* 03 Pembayaran */}
              <fieldset className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <legend className="flex items-center gap-2 px-1 text-sm font-bold text-[#111827]">
                  <CreditCard className="h-4 w-4 text-[#C026D3]" aria-hidden="true" />
                  <span>03. Pembayaran Simulasi (QRIS / VA)</span>
                </legend>
                {PAYMENTS.map((p) => {
                  const selected = bayarId === p.id;
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-medium transition-colors ${
                        selected
                          ? "border-[#0EA5E9] bg-[#0EA5E9]/5 ring-1 ring-[#0EA5E9]"
                          : "border-[#E5E7EB] bg-white hover:border-[#111827]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="bayar"
                        checked={selected}
                        onChange={() => setBayarId(p.id)}
                        className="accent-[#0EA5E9]"
                      />
                      <span className="text-[#111827]">{p.label}</span>
                    </label>
                  );
                })}
              </fieldset>
            </div>

            {/* Right Sticky Summary Card */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
                <h2 className="text-xl font-bold text-[#111827]">Ringkasan Pesanan</h2>
                {cart.length === 0 ? (
                  <p className="mt-4 text-sm text-[#6B7280]">
                    Keranjang kosong. Tambahkan produk di halaman Beranda terlebih dahulu.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#E5E7EB] text-sm">
                    {cart.map((c) => (
                      <li key={c.key} className="flex justify-between gap-2 py-3">
                        <span className="text-[#374151]">
                          {c.nama} × {c.qty}
                        </span>
                        <strong className="tabular-nums text-[#111827]">
                          {formatRp(c.hargaSatuan * c.qty)}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-sm">
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatRp(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Ongkir ({selectedCourier.label})</span>
                    <span className="tabular-nums">
                      {cart.length > 0 ? formatRp(selectedCourier.ongkir) : "Rp0"}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-lg font-bold text-[#111827]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatRp(total)}</span>
                  </div>
                </div>

                <AgfPillButton
                  type="submit"
                  variant="primary"
                  disabled={cart.length === 0}
                  className="mt-6 w-full"
                >
                  <span>
                    {email ? "Konfirmasi Simulasi" : "Masuk untuk Membayar"} · {formatRp(total)}
                  </span>
                </AgfPillButton>
              </div>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
