"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AgfCategoryBadge,
  AgfFilterChip,
  AgfPillButton,
  AgfPixelCluster,
} from "@/components/storefront/agf-ui-primitives";
import { SockVisual } from "@/components/storefront/sock-visual";
import {
  computeCustomQuoteEstimate,
  getWholesaleDiscount,
  STORE_PRODUCTS,
  validateWholesaleQty,
  WHOLESALE_MOQ,
  WHOLESALE_STEP,
  WHOLESALE_TIERS,
} from "@/modules/storefront/domain/catalog";
import {
  sfGetState,
  sfQuote,
  sfSetB2bProgress,
  sfSubscribe,
  sfToast,
} from "@/shared/demo/storefront-store";

type B2bView = "hub" | "grosir" | "custom" | "pesanan";

const B2B_TIMELINE = [
  "Permintaan diterima",
  "Penawaran dikirim",
  "Penawaran disetujui",
  "DP 30% dikonfirmasi",
  "Rajut & obras Aurora",
  "Oven & QC batch QR",
  "Pelunasan 70%",
  "Pengiriman ekspedisi",
  "Diterima & selesai",
] as const;

const B2B_TIMELINE_DESC = [
  "Sales memeriksa jumlah, model dan tujuan pengiriman.",
  "Periksa harga, spesifikasi dan estimasi waktu sebelum menyetujui.",
  "Persetujuan mengunci rincian pesanan dan membuka tagihan uang muka.",
  "Setelah pembayaran awal diverifikasi, tim menjadwalkan produksi.",
  "Aurora merajut sesuai desain dan menyambung ujung kaos kaki.",
  "Tim membentuk kaos kaki dengan panas, memeriksa jahitan dan mencatat kode batch.",
  "Bayar sisa tagihan setelah hasil produksi lolos pemeriksaan.",
  "Tim menyerahkan paket ke kurir dan membagikan nomor resi.",
  "Periksa jumlah dan kondisi barang saat kiriman tiba.",
] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

export default function GrosirPage() {
  const [view, setView] = useState<B2bView>("hub");
  const [quote, setQuote] = useState<{ title: string; total: number }>();
  const [trail, setTrail] = useState<B2bView[]>([]);
  const [b2bApproved, setB2bApproved] = useState(false);
  const [stageIdx, setStageIdx] = useState(2);

  // Grosir RFQ list
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({ A01: 24, A02: 60 });
  const [rfqList, setRfqList] = useState<
    Array<{ id: string; nama: string; qty: number; diskon: number; subtotal: number }>
  >([]);

  // Custom configurator
  const [customJenis, setCustomJenis] = useState<"polos" | "motif">("motif");
  const [customQty, setCustomQty] = useState<number>(120);
  const [customModel, setCustomModel] = useState<"Crew" | "Ankle" | "Wudhu">("Crew");
  const [customKemasan, setCustomKemasan] = useState<"bulk" | "individual">("individual");
  const [customKota, setCustomKota] = useState("Bandung");

  function navigate(next: B2bView) {
    if (next === view) return;
    setTrail(next === "hub" ? [] : [...trail, view]);
    setView(next);
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setQuote(s.quote);
      setB2bApproved(s.b2bApproved);
      setStageIdx(s.b2bStageIdx);
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  const customEst = computeCustomQuoteEstimate({
    jenis: customJenis,
    qty: customQty,
    kemasan: customKemasan,
  });

  function addToRfq(productId: string, amount?: number) {
    const prod = STORE_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return;
    const qty = amount ?? qtyMap[productId] ?? WHOLESALE_MOQ;
    const check = validateWholesaleQty(qty);
    if (!check.ok) {
      sfToast(check.message ?? "Jumlah tidak valid.");
      return;
    }
    const diskon = getWholesaleDiscount(qty);
    const subtotal = Math.round(prod.harga * (1 - diskon / 100) * qty);
    setQtyMap((prev) => ({ ...prev, [productId]: qty }));
    const item = { id: prod.id, nama: prod.nama, qty, diskon, subtotal };
    setRfqList((prev) =>
      prev.some((r) => r.id === prod.id)
        ? prev.map((r) => (r.id === prod.id ? item : r))
        : [...prev, item],
    );
    sfToast(`${prod.nama} (${qty} psg, diskon ${diskon}%) masuk Daftar Permintaan.`);
  }

  return (
    <div className="bg-[#F9FAFB] pb-16">
      {/* Sub-navigation bar */}
      <div className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-8">
          <div className="flex flex-wrap items-center gap-3">
            {view === "hub" ? (
              <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Beranda</span>
              </Link>
            ) : (
              <button
                type="button"
                className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-[#111827]"
                onClick={() => {
                  setView(trail.at(-1) ?? "hub");
                  setTrail(trail.slice(0, -1));
                  window.scrollTo(0, 0);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate("pesanan")}
              className="inline-flex h-9 items-center rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-xs font-semibold text-[#111827] hover:border-[#111827]"
            >
              Pesanan saya (ORD-AGF-0012)
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9B93F]/20 px-3 py-1 text-xs font-semibold text-[#111827]">
              <span className="h-2 w-2 bg-[#E9B93F]" aria-hidden="true" />
              Mode Simulasi B2B
            </span>
          </div>
          <AgfPixelCluster className="hidden sm:inline-grid" />
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-4 pt-10 md:px-8 md:pt-14">
        {/* VIEW 1: HUB */}
        {view === "hub" && (
          <div className="space-y-12">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 bg-[#C026D3]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  AGF for Business
                </p>
              </div>
              <h1 className="mt-2 max-w-3xl text-3xl font-bold text-[#111827] sm:text-5xl">
                Pesan kaos kaki untuk bisnis, acara, atau timmu.
              </h1>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <article className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-8">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0EA5E9]/15 text-sm font-bold text-[#0EA5E9]">
                    01
                  </span>
                  <h2 className="mt-4 text-2xl font-bold text-[#111827]">Belanja Grosir</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563]">
                    Pilih artikel siap kirim dari katalog AGF dengan MOQ {WHOLESALE_MOQ} pasang
                    (kelipatan {WHOLESALE_STEP}) dan diskon bertingkat hingga 15%.
                  </p>
                </div>
                <div className="mt-8">
                  <AgfPillButton variant="primary" onClick={() => navigate("grosir")}>
                    <span>Buka Katalog Grosir</span>
                    <ArrowRight className="h-4 w-4" />
                  </AgfPillButton>
                </div>
              </article>

              <article className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-8">
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#C026D3]/15 text-sm font-bold text-[#C026D3]">
                    02
                  </span>
                  <h2 className="mt-4 text-2xl font-bold text-[#111827]">Buat Pesanan Custom</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563]">
                    Konfigurasi motif logo tim/perusahaan, pilihan Crew/Ankle/Wudhu, kemasan
                    individual, dan lihat estimasi harga serta DP 30% seketika.
                  </p>
                </div>
                <div className="mt-8">
                  <AgfPillButton variant="cyan" onClick={() => navigate("custom")}>
                    <span>Konfigurasi Pesanan Custom</span>
                    <ArrowRight className="h-4 w-4" />
                  </AgfPillButton>
                </div>
              </article>
            </div>

            {/* 6-step Alur Transparan */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                Alur Transparan B2B
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  "Permintaan",
                  "Penawaran",
                  "Persetujuan",
                  "Produksi",
                  "Pembayaran",
                  "Pengiriman",
                ].map((step, idx) => (
                  <div
                    key={step}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4"
                  >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <p className="mt-3 text-sm font-semibold text-[#111827]">{step}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: BELANJA GROSIR */}
        {view === "grosir" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0EA5E9]">
                  01 · Belanja Grosir
                </p>
                <h1 className="mt-1 text-2xl font-bold text-[#111827] sm:text-4xl">
                  Katalog Grosir (MOQ 24 Pasang)
                </h1>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-4">
                {WHOLESALE_TIERS.map((t) => (
                  <div key={t.label} className="rounded-xl bg-[#F9FAFB] p-3 text-xs">
                    <p className="font-semibold text-[#111827]">{t.label}</p>
                    <p className="mt-0.5 font-bold text-[#0EA5E9]">Diskon {t.diskonPersen}%</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {STORE_PRODUCTS.slice(0, 8).map((prod) => {
                  const qty = qtyMap[prod.id] ?? WHOLESALE_MOQ;
                  const disc = getWholesaleDiscount(qty);
                  return (
                    <article
                      key={prod.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4"
                    >
                      <div className="flex gap-4">
                        <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F6]">
                          <SockVisual product={prod} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <AgfCategoryBadge category={prod.kategori} />
                          <h2 className="mt-1.5 text-base font-bold text-[#111827]">
                            {prod.nama}
                          </h2>
                          <p className="text-xs text-[#6B7280] tabular-nums">
                            Satuan {formatRp(prod.harga)} · Diskon {disc}%
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <input
                          type="number"
                          min={WHOLESALE_MOQ}
                          step={WHOLESALE_STEP}
                          value={qty}
                          aria-label={`Jumlah grosir ${prod.nama}`}
                          onChange={(e) =>
                            setQtyMap((prev) => ({ ...prev, [prod.id]: Number(e.target.value) }))
                          }
                          className="h-11 w-24 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-center text-sm font-semibold tabular-nums text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                        />
                        <AgfPillButton
                          variant="primary"
                          onClick={() => addToRfq(prod.id)}
                          className="h-11 flex-1 px-4 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tambah RFQ</span>
                        </AgfPillButton>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
                <h2 className="text-xl font-bold text-[#111827]">Daftar Permintaan (RFQ)</h2>
                {rfqList.length === 0 ? (
                  <p className="mt-4 text-sm text-[#6B7280]">
                    Belum ada SKU dipilih. Tambahkan minimal 1 artikel (MOQ 24 pasang).
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#E5E7EB] text-sm">
                    {rfqList.map((r) => (
                      <li key={r.id} className="space-y-2 py-3">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium text-[#111827]">
                            {r.nama} ({r.qty} psg · -{r.diskon}%)
                          </span>
                          <strong className="tabular-nums">{formatRp(r.subtotal)}</strong>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] disabled:opacity-40"
                            aria-label={`Kurangi ${r.nama}`}
                            disabled={r.qty <= WHOLESALE_MOQ}
                            onClick={() => addToRfq(r.id, r.qty - WHOLESALE_STEP)}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums">
                            {r.qty} pasang
                          </span>
                          <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB]"
                            aria-label={`Tambah ${r.nama}`}
                            onClick={() => addToRfq(r.id, r.qty + WHOLESALE_STEP)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className="ml-auto text-xs font-medium text-[#6B7280] underline hover:text-[#B62A22]"
                            onClick={() =>
                              setRfqList((list) => list.filter((row) => row.id !== r.id))
                            }
                          >
                            Hapus
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-5 flex justify-between border-t border-[#E5E7EB] pt-4 text-base font-bold text-[#111827]">
                  <span>Estimasi Total</span>
                  <span className="tabular-nums">
                    {formatRp(rfqList.reduce((a, b) => a + b.subtotal, 0))}
                  </span>
                </div>

                <AgfPillButton
                  variant="primary"
                  disabled={!rfqList.length}
                  onClick={() => {
                    sfQuote(
                      rfqList.map((r) => `${r.qty} × ${r.nama}`).join(", "),
                      rfqList.reduce((sum, r) => sum + r.subtotal, 0),
                    );
                    sfToast("Permintaan penawaran grosir (RFQ) dikirim ke tim Sales AGF.");
                    navigate("pesanan");
                  }}
                  className="mt-5 w-full"
                >
                  <span>Ajukan Penawaran (RFQ)</span>
                </AgfPillButton>
              </div>
            </aside>
          </div>
        )}

        {/* VIEW 3: PESANAN CUSTOM */}
        {view === "custom" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8 lg:col-span-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C026D3]">
                  02 · Pesanan Custom
                </p>
                <h1 className="mt-1 text-3xl font-bold text-[#111827]">
                  Bangun spesifikasi, lihat estimasinya.
                </h1>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {(["polos", "motif"] as const).map((j) => (
                  <AgfFilterChip
                    key={j}
                    label={`Custom ${j === "polos" ? "Polos" : "Motif / Logo"}`}
                    selected={customJenis === j}
                    accent="cyan"
                    onClick={() => setCustomJenis(j)}
                  />
                ))}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="c-qty"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Jumlah (pasang, MOQ 24)
                  </label>
                  <input
                    id="c-qty"
                    type="number"
                    min={24}
                    step={12}
                    value={customQty}
                    onChange={(e) => setCustomQty(Number(e.target.value))}
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm font-semibold tabular-nums text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="c-model"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Model kaos kaki
                  </label>
                  <select
                    id="c-model"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value as "Crew" | "Ankle" | "Wudhu")}
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm font-semibold text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  >
                    <option value="Crew">Crew (Sebetis)</option>
                    <option value="Ankle">Ankle (Mata kaki)</option>
                    <option value="Wudhu">Wudhu (Bukaan jari)</option>
                  </select>
                  <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
                    {
                      {
                        Crew: "Sebetis. Menutup mata kaki dan menyediakan bidang luas untuk logo tim atau seragam kantor.",
                        Ankle: "Setinggi mata kaki. Potongan pendek cocok untuk sepatu olahraga rendah dan logo kecil di sisi luar.",
                        Wudhu: "Sebetis dengan bukaan lipat di ujung jari. Praktis digulung saat wudhu tanpa melepas penuh.",
                      }[customModel]
                    }
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="c-pack"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Kemasan
                  </label>
                  <select
                    id="c-pack"
                    value={customKemasan}
                    onChange={(e) => setCustomKemasan(e.target.value as "bulk" | "individual")}
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm font-semibold text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  >
                    <option value="individual">Individual (+Rp1.500/pasang)</option>
                    <option value="bulk">Bulk / Karung (Rp0)</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="c-kota"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Kota pengiriman
                  </label>
                  <input
                    id="c-kota"
                    value={customKota}
                    onChange={(e) => setCustomKota(e.target.value)}
                    className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="rounded-2xl bg-[#111827] p-6 text-white md:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0EA5E9]">
                  03 · Estimasi Live
                </p>
                <p className="mt-2 text-4xl font-bold tabular-nums">
                  {formatRp(customEst.totalEstimasi)}
                </p>
                <dl className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-white/70">Spesifikasi</dt>
                    <dd className="font-semibold text-right">
                      {customQty} psg · Custom {customJenis} ({customModel})
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Harga / pasang</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatRp(customEst.hargaPerPasang)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Kemasan / pasang</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatRp(customEst.biayaKemasanPerPasang)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Estimasi DP 30%</dt>
                    <dd className="font-bold tabular-nums text-[#E9B93F]">
                      {formatRp(customEst.dp30Persen)}
                    </dd>
                  </div>
                </dl>
                <AgfPillButton
                  variant="cyan"
                  onClick={() => {
                    sfToast("Spesifikasi custom disimpan. Melanjutkan ke pelacakan ORD-AGF-0012.");
                    sfQuote(`${customQty} pasang ${customModel} ${customJenis}`, customEst.totalEstimasi);
                    navigate("pesanan");
                  }}
                  className="mt-6 w-full"
                >
                  <span>Simpan &amp; Konsultasi WhatsApp</span>
                </AgfPillButton>
              </div>
            </aside>
          </div>
        )}

        {/* VIEW 4: PESANAN SAYA & 9-STAGE TRACKER */}
        {view === "pesanan" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0EA5E9]">
                  {b2bApproved ? "ORD-AGF-0012 · AKTIF" : "RFQ-AGF-0012 · Q-0012 REV. 1"}
                </p>
                <h1 className="mt-1 text-2xl font-bold text-[#111827] sm:text-3xl">
                  {quote?.title ?? "120 pasang custom motif"} ·{" "}
                  <span className="tabular-nums">{formatRp(quote?.total ?? 3000000)}</span>
                </h1>
              </div>

              {!b2bApproved ? (
                <AgfPillButton
                  variant="primary"
                  onClick={() => {
                    sfSetB2bProgress(true, 2);
                    sfToast("Penawaran disetujui! Order ORD-AGF-0012 aktif menunggu DP 30%.");
                  }}
                >
                  Setujui Penawaran
                </AgfPillButton>
              ) : (
                <div className="rounded-full bg-[#33B27C]/15 px-4 py-2 text-xs font-bold tabular-nums text-[#111827]">
                  DP 30% · {formatRp(Math.round((quote?.total ?? 3000000) * 0.3))}
                </div>
              )}
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-8">
                <h2 className="text-lg font-bold text-[#111827]">Progres Pesanan (9 Tahap)</h2>
                <ol className="mt-5 space-y-3">
                  {B2B_TIMELINE.map((label, idx) => {
                    const done = idx <= stageIdx;
                    return (
                      <li
                        key={label}
                        className={`flex items-start gap-3.5 rounded-xl border p-4 ${
                          done
                            ? "border-[#0EA5E9]/40 bg-[#F9FAFB]"
                            : "border-[#E5E7EB] bg-white"
                        }`}
                      >
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            done
                              ? "bg-[#0EA5E9] text-white"
                              : "bg-[#F3F4F6] text-[#6B7280]"
                          }`}
                        >
                          {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                        </span>
                        <div className="text-sm">
                          <strong className="text-[#111827]">{label}</strong>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#6B7280]">
                            {B2B_TIMELINE_DESC[idx]}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <aside className="space-y-4 lg:col-span-4">
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm">
                  <p className="flex items-center gap-2 font-bold text-[#111827]">
                    <FileText className="h-4 w-4 text-[#0EA5E9]" />
                    <span>Dokumen B2B</span>
                  </p>
                  <ul className="mt-3 space-y-2 text-xs text-[#4B5563]">
                    <li>• Penawaran Q-0012 Rev. 1 (PDF Simulasi)</li>
                    <li>• Bukti serah batch QR Aurora</li>
                  </ul>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
