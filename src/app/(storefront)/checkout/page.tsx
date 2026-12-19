"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  QrCode,
  Smartphone,
  Truck,
} from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useMemo, useState, type FormEvent } from "react";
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
  sfToast,
  type CartItem,
  type StoreOrder,
} from "@/shared/demo/storefront-store";

const COURIERS = [
  { id: "jne", label: "JNE Reguler (2–3 hari)", ongkir: 10000 },
  { id: "sicepat", label: "SiCepat BEST (1–2 hari)", ongkir: 18000 },
  { id: "gosend", label: "GoSend Instant / Same Day", ongkir: 25000 },
] as const;

const PAYMENTS = [
  { id: "qris", label: "QRIS (Scan Instan Semua Bank & E-Wallet)", icon: QrCode },
  { id: "va", label: "Virtual Account Bank (BCA / Mandiri / BNI)", icon: Building2 },
  { id: "ewallet", label: "E-Wallet (GoPay / OVO / ShopeePay)", icon: Smartphone },
] as const;

const VA_BANKS = [
  { id: "bca", label: "BCA Virtual Account", prefix: "8801" },
  { id: "mandiri", label: "Mandiri Virtual Account", prefix: "8950" },
  { id: "bni", label: "BNI Virtual Account", prefix: "8241" },
] as const;

const EWALLETS = [
  { id: "gopay", label: "GoPay", accent: "#0EA5E9" },
  { id: "ovo", label: "OVO", accent: "#C026D3" },
  { id: "shopeepay", label: "ShopeePay", accent: "#EE4D2D" },
] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
  const [vaBankId, setVaBankId] = useState<(typeof VA_BANKS)[number]["id"]>("bca");
  const [ewalletId, setEwalletId] = useState<(typeof EWALLETS)[number]["id"]>("gopay");

  // Step state: form -> payment (real QRIS/VA/E-Wallet screen) -> success
  const [paymentStepOpen, setPaymentStepOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(15 * 60);
  const [paymentRef, setPaymentRef] = useState("AGF-PAY-20261219");
  const [lastOrder, setLastOrder] = useState<StoreOrder | null>(null);

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setCart(s.cart);
      setEmail(s.email);
      if (s.profile) {
        setPenerima(s.profile.nama);
        setHp(s.profile.telepon);
        setAlamat(s.profile.alamat);
        setKota(s.profile.kota);
      }
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  const selectedCourier = COURIERS.find((c) => c.id === kurirId) ?? COURIERS[0]!;
  const selectedPayment = PAYMENTS.find((p) => p.id === bayarId) ?? PAYMENTS[0]!;
  const selectedBank = VA_BANKS.find((b) => b.id === vaBankId) ?? VA_BANKS[0]!;
  const selectedWallet = EWALLETS.find((w) => w.id === ewalletId) ?? EWALLETS[0]!;
  const subtotal = cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);
  const total = subtotal + (cart.length > 0 ? selectedCourier.ongkir : 0);

  const vaNumber = useMemo(() => {
    const digits = hp.replace(/\D/g, "").slice(-10).padStart(10, "0");
    return `${selectedBank.prefix} ${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`;
  }, [hp, selectedBank.prefix]);

  // Generate real scannable QRIS payload image whenever QRIS is active
  useEffect(() => {
    if (bayarId !== "qris" || total <= 0) return;
    let active = true;
    const qrisPayload = `00020101021226620014ID.CO.QRIS.WWW01189360091430000012340210AGFAURORA0303UMI520456915303360540${total}5802ID5917A GOOD FOOT CIMAHI6006CIMAHI62180514${paymentRef}6304AGF1`;
    QRCode.toDataURL(qrisPayload, {
      width: 240,
      margin: 2,
      color: { dark: "#111827", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [bayarId, total, paymentRef]);

  // Live countdown timer when payment screen is open
  useEffect(() => {
    if (!paymentStepOpen) return;
    const id = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paymentStepOpen]);

  function handleOpenPayment(e: FormEvent) {
    e.preventDefault();
    if (!cart.length || !sfRequireLogin()) return;
    setPaymentRef(`AGF-PAY-${String(Date.now()).slice(-6)}`);
    setCountdown(15 * 60);
    setPaymentStepOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleConfirmPaid() {
    if (!cart.length || !sfRequireLogin()) return;
    const methodDetail =
      bayarId === "qris"
        ? "QRIS Instan"
        : bayarId === "va"
          ? `${selectedBank.label} (${vaNumber})`
          : `${selectedWallet.label} (${hp})`;
    const res = sfPlaceOrder({
      penerima,
      alamat,
      kota,
      kurir: selectedCourier.label,
      ongkir: selectedCourier.ongkir,
      metodeBayar: methodDetail,
      paymentRef,
    });
    if (res) {
      setPaymentStepOpen(false);
      setLastOrder(res.order);
      sfToast("Pembayaran terverifikasi! Pesanan segera diproses di Gudang AGF Cimahi.");
    }
  }

  function copyText(text: string, label: string) {
    void navigator.clipboard?.writeText(text.replace(/\s+/g, ""));
    sfToast(`${label} berhasil disalin.`);
  }

  return (
    <div className="sf-atelier-grain bg-[#F9FAFB] py-12 md:py-16">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] transition-colors hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke koleksi</span>
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#111827]/12 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
              <p className="sf-mono text-[11px] font-semibold uppercase text-[#6B7280]">
                {paymentStepOpen ? "Menunggu Pembayaran" : "Checkout Pesanan"}
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl md:text-5xl">
              {paymentStepOpen ? "Selesaikan pembayaranmu." : "Selesaikan pesananmu."}
            </h1>
          </div>
          <AgfPixelCluster className="hidden sm:inline-grid" />
        </div>

        {lastOrder && email === lastOrder.email ? (
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="sf-frame mt-10 rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center md:p-12"
          >
            <span className="mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#33B27C]/15 text-[#33B27C]">
              <CheckCircle2 className="h-10 w-10" />
            </span>
            <p className="sf-mono mt-5 text-[11px] font-semibold uppercase text-[#10B981]">
              Pembayaran Terverifikasi · Pesanan Diproses
            </p>
            <h2 className="mt-1 text-3xl font-bold text-[#111827]">{lastOrder.id}</h2>
            {lastOrder.resi && (
              <p className="mt-1 text-sm font-semibold text-[#0EA5E9]">
                Nomor Resi: {lastOrder.resi}
              </p>
            )}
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
        ) : paymentStepOpen ? (
          /* LIVE PAYMENT INSTRUCTION PANEL (QRIS / VIRTUAL ACCOUNT / E-WALLET) */
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 grid gap-8 lg:grid-cols-12"
          >
            <div className="sf-frame rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                <div>
                  <p className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                    ID TRANSAKSI · {paymentRef}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#111827]">
                    {bayarId === "qris"
                      ? "Scan QRIS untuk Membayar"
                      : bayarId === "va"
                        ? selectedBank.label
                        : `Pembayaran ${selectedWallet.label}`}
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9B93F]/20 px-3.5 py-1.5 text-xs font-bold tabular-nums text-[#111827]">
                  <Clock className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                  Batas bayar {formatCountdown(countdown)}
                </span>
              </div>

              {/* QRIS VIEW */}
              {bayarId === "qris" && (
                <div className="mt-6 flex flex-col items-center text-center">
                  <div className="rounded-2xl border-2 border-[#111827] bg-white p-5 shadow-xs">
                    <div className="mb-3 flex items-center justify-between border-b border-[#E5E7EB] pb-2 text-left">
                      <span className="text-sm font-extrabold tracking-tight text-[#111827]">
                        QRIS
                      </span>
                      <span className="text-[11px] font-semibold text-[#6B7280]">
                        A GOOD FOOT · CIMAHI
                      </span>
                    </div>
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Kode QRIS Pembayaran A Good Foot"
                        width={224}
                        height={224}
                        className="mx-auto h-56 w-56 rounded-lg"
                      />
                    ) : (
                      <div className="flex h-56 w-56 items-center justify-center rounded-lg bg-[#F3F4F6] text-xs text-[#6B7280]">
                        Membuat kode QRIS…
                      </div>
                    )}
                    <p className="mt-3 text-lg font-bold tabular-nums text-[#111827]">
                      {formatRp(total)}
                    </p>
                  </div>

                  <ol className="mt-6 w-full max-w-md space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-left text-xs text-[#374151]">
                    <li>1. Buka aplikasi m-Banking (BCA, Mandiri, BRI, BNI) atau E-Wallet (GoPay, OVO, DANA, ShopeePay).</li>
                    <li>2. Pilih menu <strong>Scan QRIS</strong> lalu arahkan kamera ke kode di atas.</li>
                    <li>3. Pastikan penerima tertera <strong>A GOOD FOOT CIMAHI</strong> dengan nominal <strong>{formatRp(total)}</strong>, lalu konfirmasi PIN.</li>
                  </ol>
                </div>
              )}

              {/* VIRTUAL ACCOUNT VIEW */}
              {bayarId === "va" && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
                    <p className="text-xs font-semibold text-[#6B7280]">Nomor Virtual Account</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-2xl font-bold tracking-wider tabular-nums text-[#111827]">
                        {vaNumber}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyText(vaNumber, "Nomor Virtual Account")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:border-[#0EA5E9] hover:text-[#0EA5E9]"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Salin Nomor VA</span>
                      </button>
                    </div>
                    <div className="mt-4 grid gap-2 border-t border-[#E5E7EB] pt-3 text-xs sm:grid-cols-2">
                      <div>
                        <span className="text-[#6B7280]">Nama Rekening</span>
                        <p className="font-semibold text-[#111827]">A GOOD FOOT AURORA</p>
                      </div>
                      <div>
                        <span className="text-[#6B7280]">Total Tagihan</span>
                        <p className="font-bold tabular-nums text-[#0EA5E9]">{formatRp(total)}</p>
                      </div>
                    </div>
                  </div>

                  <ol className="space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-4 text-xs text-[#374151]">
                    <li>1. Masuk ke m-Banking / ATM <strong>{selectedBank.label}</strong>.</li>
                    <li>2. Pilih menu <strong>Transfer → Virtual Account</strong> dan tempel nomor <strong>{vaNumber}</strong>.</li>
                    <li>3. Periksa nama merchant <strong>A GOOD FOOT AURORA</strong> dan nominal <strong>{formatRp(total)}</strong>, lalu selesaikan transfer.</li>
                  </ol>
                </div>
              )}

              {/* E-WALLET VIEW */}
              {bayarId === "ewallet" && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex rounded-full px-3 py-1 text-xs font-bold text-white"
                        style={{ backgroundColor: selectedWallet.accent }}
                      >
                        {selectedWallet.label}
                      </span>
                      <span className="text-lg font-bold tabular-nums text-[#111827]">
                        {formatRp(total)}
                      </span>
                    </div>
                    <p className="mt-4 text-xs text-[#6B7280]">Nomor Akun Terhubung</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-xl font-bold tabular-nums text-[#111827]">{hp}</p>
                      <button
                        type="button"
                        onClick={() => copyText(paymentRef, "Kode Pembayaran")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#111827] hover:border-[#0EA5E9]"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Salin Kode</span>
                      </button>
                    </div>
                  </div>

                  <ol className="space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-4 text-xs text-[#374151]">
                    <li>1. Permintaan pembayaran dikirim ke aplikasi <strong>{selectedWallet.label}</strong> pada nomor <strong>{hp}</strong>.</li>
                    <li>2. Buka notifikasi dari <strong>A Good Foot (AGF)</strong> di aplikasi {selectedWallet.label}.</li>
                    <li>3. Konfirmasi nominal <strong>{formatRp(total)}</strong> dengan PIN Anda.</li>
                  </ol>
                </div>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                <AgfPillButton variant="primary" onClick={handleConfirmPaid} className="flex-1">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Saya Sudah Bayar · Konfirmasi Pesanan</span>
                </AgfPillButton>
                <AgfPillButton variant="secondary" onClick={() => setPaymentStepOpen(false)}>
                  <span>Ubah Metode</span>
                </AgfPillButton>
              </div>
            </div>

            {/* Right Summary */}
            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <h3 className="text-lg font-bold text-[#111827]">Detail Pengiriman &amp; Tagihan</h3>
                <div className="mt-4 space-y-1.5 rounded-xl bg-[#F9FAFB] p-4 text-xs text-[#374151]">
                  <p className="font-bold text-[#111827]">{penerima}</p>
                  <p>{hp}</p>
                  <p>{alamat}, {kota}</p>
                  <p className="font-semibold text-[#0EA5E9]">{selectedCourier.label}</p>
                </div>
                <div className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-sm">
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Subtotal ({cart.reduce((a, c) => a + c.qty, 0)} barang)</span>
                    <span className="tabular-nums">{formatRp(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Ongkir</span>
                    <span className="tabular-nums">{formatRp(selectedCourier.ongkir)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-lg font-bold text-[#111827]">
                    <span>Total Bayar</span>
                    <span className="tabular-nums">{formatRp(total)}</span>
                  </div>
                </div>
              </div>
            </aside>
          </motion.section>
        ) : (
          <form onSubmit={handleOpenPayment} className="mt-8 grid gap-8 lg:grid-cols-12">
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
                  <span>02. Pilih Kurir (Dikirim dari Cimahi, Bandung)</span>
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
                  <span>03. Metode Pembayaran</span>
                </legend>
                {PAYMENTS.map((p) => {
                  const selected = bayarId === p.id;
                  const Icon = p.icon;
                  return (
                    <div key={p.id}>
                      <label
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-sm font-medium transition-colors ${
                          selected
                            ? "border-[#0EA5E9] bg-[#0EA5E9]/5 ring-1 ring-[#0EA5E9]"
                            : "border-[#E5E7EB] bg-white hover:border-[#111827]/30"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="bayar"
                            checked={selected}
                            onChange={() => setBayarId(p.id)}
                            className="accent-[#0EA5E9]"
                          />
                          <Icon className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                          <span className="text-[#111827]">{p.label}</span>
                        </span>
                      </label>

                      {/* Sub-pilihan Bank VA */}
                      {selected && p.id === "va" && (
                        <div className="mt-2.5 flex flex-wrap gap-2 pl-7">
                          {VA_BANKS.map((bank) => (
                            <button
                              key={bank.id}
                              type="button"
                              onClick={() => setVaBankId(bank.id)}
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                vaBankId === bank.id
                                  ? "border-[#111827] bg-[#111827] text-white"
                                  : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#111827]"
                              }`}
                            >
                              {bank.label.replace(" Virtual Account", "")}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Sub-pilihan E-Wallet */}
                      {selected && p.id === "ewallet" && (
                        <div className="mt-2.5 flex flex-wrap gap-2 pl-7">
                          {EWALLETS.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => setEwalletId(w.id)}
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                ewalletId === w.id
                                  ? "border-[#111827] bg-[#111827] text-white"
                                  : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#111827]"
                              }`}
                            >
                              {w.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </fieldset>
            </div>

            {/* Right Sticky Summary Card */}
            <aside className="lg:col-span-5">
              <div className="sf-frame sticky top-24 rounded-2xl border border-[#E5E7EB] bg-white p-7 shadow-[0_24px_48px_-34px_rgba(17,24,39,0.22)]">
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
                    {email
                      ? `Bayar dengan ${selectedPayment.id === "qris" ? "QRIS" : selectedPayment.id === "va" ? selectedBank.label.replace(" Virtual Account", " VA") : selectedWallet.label}`
                      : "Masuk untuk Membayar"}{" "}
                    · {formatRp(total)}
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
