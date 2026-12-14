"use client";

import { ArrowRight, Minus, Pause, Play, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SockVisual } from "@/components/storefront/sock-visual";
import {
  BUNDLE_TIERS,
  OOTD_MOODS,
  STORE_PRODUCTS,
  computeBundleComparison,
  filterProducts,
  type StoreCategory,
  type StoreProduct,
} from "@/modules/storefront/domain/catalog";
import { sfAddBundle, sfAddProduct } from "@/shared/demo/storefront-store";

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

const CLOTHESLINE_IDS = ["A02", "A06", "A07", "A08"] as const;

export default function StorefrontHomePage() {
  const [paused, setPaused] = useState(false);
  const [activeMoodId, setActiveMoodId] = useState<(typeof OOTD_MOODS)[number]["id"]>("kantor");
  const [kategori, setKategori] = useState<"semua" | StoreCategory>("semua");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  // Product Detail Modal
  const [detailProduct, setDetailProduct] = useState<StoreProduct | null>(null);
  const [detailQty, setDetailQty] = useState(1);

  // Bundle Builder
  const [tierId, setTierId] = useState<"A14" | "A15">("A14");
  const [bundleSlots, setBundleSlots] = useState<string[]>([]);

  const clotheslineProducts = useMemo(() => {
    const base = CLOTHESLINE_IDS.map(
      (id) => STORE_PRODUCTS.find((p) => p.id === id)!,
    );
    return [...base, ...base];
  }, []);

  const activeMood = useMemo(
    () => OOTD_MOODS.find((m) => m.id === activeMoodId) ?? OOTD_MOODS[0]!,
    [activeMoodId],
  );

  const filteredProducts = useMemo(
    () => filterProducts(STORE_PRODUCTS, kategori, query),
    [kategori, query],
  );

  const visibleProducts = showAll ? filteredProducts : filteredProducts.slice(0, 12);

  const activeTier = useMemo(
    () => BUNDLE_TIERS.find((t) => t.id === tierId) ?? BUNDLE_TIERS[0]!,
    [tierId],
  );
  const bundleCalc = useMemo(
    () => computeBundleComparison(activeTier, bundleSlots),
    [activeTier, bundleSlots],
  );

  const pickerProducts = useMemo(
    () => STORE_PRODUCTS.filter((p) => p.hasVisual),
    [],
  );

  function openDetail(product: StoreProduct) {
    setDetailProduct(product);
    setDetailQty(1);
  }

  function handleTierChange(nextTier: "A14" | "A15") {
    setTierId(nextTier);
    const max = nextTier === "A14" ? 3 : 5;
    setBundleSlots((prev) => prev.slice(0, max));
  }

  function addSlot(productId: string) {
    if (bundleSlots.length >= activeTier.jumlahPasang) return;
    setBundleSlots((prev) => [...prev, productId]);
  }

  function removeSlot(index: number) {
    setBundleSlots((prev) => prev.filter((_, i) => i !== index));
  }

  function handleAddBundle() {
    if (!bundleCalc.lengkap) return;
    sfAddBundle(activeTier.id, bundleSlots);
    setBundleSlots([]);
  }

  return (
    <div>
      {/* 1. HERO + ANIMATED CLOTHESLINE ("Jemuran Produk") */}
      <section className="overflow-hidden border-b border-[#e4e4e4] pt-10 md:pt-14">
        <div className="mx-auto max-w-[1440px] px-4 text-center md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            AGF STUDIO COLLECTION · BANDUNG &amp; CIMAHI
          </p>
          <h1
            className="mt-3 text-[44px] font-semibold leading-[0.94] tracking-[-0.045em] text-[#111111] sm:text-[56px] md:text-[72px]"
            style={{ fontFamily: "var(--font-sf-body)" }}
          >
            Hari ini pakai <em className="sf-serif-italic">yang mana?</em>
          </h1>
        </div>

        {/* Jemuran Produk */}
        <div className="relative mt-10 py-6">
          <div
            className="pointer-events-none absolute inset-x-0 top-9 h-[2px] bg-[#222222]"
            style={{ transform: "rotate(-0.45deg)" }}
            aria-hidden="true"
          />
          <div className="overflow-hidden">
            <div className="sf-clothesline-track gap-8 px-6" data-paused={paused}>
              {clotheslineProducts.map((prod, idx) => (
                <button
                  key={`${prod.id}-${idx}`}
                  type="button"
                  onClick={() => openDetail(prod)}
                  className="group relative flex w-[230px] shrink-0 flex-col items-center pt-3 text-left transition-transform hover:-translate-y-1 sm:w-[260px]"
                >
                  {/* Wooden pegs */}
                  <div className="z-10 mb-[-10px] flex gap-10" aria-hidden="true">
                    <span className="h-7 w-3 -rotate-6 rounded-[5px] border border-[#76542f] bg-[#b88c55]" />
                    <span className="h-7 w-3 rotate-6 rounded-[5px] border border-[#76542f] bg-[#b88c55]" />
                  </div>
                  <div className="aspect-[4/5] w-full border border-[#e4e4e4] bg-white">
                    <SockVisual product={prod} />
                  </div>
                  <div className="mt-2.5 flex w-full items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#111111] group-hover:text-[#bd3628]">
                      {prod.nama}
                    </span>
                    <span className="text-xs font-bold text-[#66635d]">
                      {formatRp(prod.harga)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Hero Action Bar */}
        <div className="mt-6 border-t border-[#e5e5e5]">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-5 md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Lanjutkan jemuran produk" : "Jeda jemuran produk"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <span className="text-sm text-[#66635d]">
                Geser untuk memilih. Ketuk untuk lihat detail.
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="#koleksi"
                className="inline-flex min-h-[50px] items-center justify-center bg-[#bd3628] px-6 text-sm font-bold uppercase tracking-[0.04em] text-white hover:opacity-90"
              >
                Lihat semua kaos kaki
              </a>
              <a
                href="#inspirasi-ootd"
                className="inline-flex min-h-[50px] items-center justify-center border border-[#111111] bg-white px-6 text-sm font-bold uppercase tracking-[0.04em] text-[#111111] hover:bg-[#111111] hover:text-white"
              >
                Cari inspirasi outfit
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INSPIRASI OUTFIT (4 Mood Tabs) */}
      <section id="inspirasi-ootd" className="border-b border-[#e4e4e4] py-16 md:py-24">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            INSPIRASI OUTFIT
          </p>
          <h2 className="mt-2 text-[48px] font-bold uppercase leading-[0.88] tracking-[-0.03em] sm:text-[64px] md:text-[84px]">
            PAKAI APA <em className="sf-serif-italic">hari ini?</em>
          </h2>
          <p className="mt-3 text-base text-[#66635d]">
            Pilih suasana untuk melihat outfit dan padanannya.
          </p>

          {/* 4 Mood Tabs */}
          <div className="mt-8 flex flex-wrap gap-6 border-b border-[#e4e4e4]">
            {OOTD_MOODS.map((m) => {
              const active = m.id === activeMood.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMoodId(m.id)}
                  className="border-b-2 pb-3 text-sm font-bold transition-colors"
                  style={{
                    borderColor: active ? "#bd3628" : "transparent",
                    color: active ? "#111111" : "#66635d",
                  }}
                >
                  {m.tabLabel}
                </button>
              );
            })}
          </div>

          {/* 45/55 Editorial Split */}
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div
              className="relative flex min-h-[340px] flex-col justify-between p-6 text-white lg:col-span-5 lg:min-h-[480px]"
              style={{ backgroundColor: activeMood.bgTone }}
            >
              <span className="inline-flex w-fit bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.17em] text-[#111111]">
                Referensi styling
              </span>
              <div className="my-8 flex items-center justify-center gap-4">
                {activeMood.rekomendasi.map((r) => {
                  const prod = STORE_PRODUCTS.find((p) => p.id === r.productId)!;
                  return (
                    <div key={prod.id} className="h-44 w-36 border border-white/25 bg-white">
                      <SockVisual product={prod} compact />
                    </div>
                  );
                })}
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.17em] text-white/70">
                  Suasana · {activeMood.tabLabel}
                </p>
                <p className="mt-1 text-2xl font-bold">{activeMood.headline}</p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6 lg:col-span-7">
              <div>
                <h3 className="text-4xl font-bold uppercase leading-[0.95] tracking-[-0.03em] md:text-5xl">
                  {activeMood.headline}
                </h3>
                <p className="mt-3 max-w-xl text-base text-[#66635d]">{activeMood.subcopy}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {activeMood.rekomendasi.map((rec) => {
                  const prod = STORE_PRODUCTS.find((p) => p.id === rec.productId)!;
                  return (
                    <article
                      key={prod.id}
                      className="flex flex-col justify-between border border-[#e4e4e4] bg-white p-4"
                    >
                      <div>
                        <div className="aspect-[4/5] w-full border border-[#e4e4e4]">
                          <SockVisual product={prod} />
                        </div>
                        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                          {rec.alasan}
                        </p>
                        <div className="mt-1 flex items-baseline justify-between gap-2">
                          <h4 className="text-xl font-bold uppercase text-[#111111]">
                            {prod.nama}
                          </h4>
                          <span className="text-sm font-bold text-[#111111]">
                            {formatRp(prod.harga)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openDetail(prod)}
                        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#bd3628] hover:underline"
                      >
                        <span>Lihat kaos kaki</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. KOLEKSI AGF (13 Produk + Filter + Search) */}
      <section id="koleksi" className="border-b border-[#e4e4e4] py-16 md:py-24">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            KOLEKSI AGF
          </p>
          <h2 className="mt-2 text-[48px] font-bold uppercase leading-[0.88] tracking-[-0.03em] sm:text-[64px] md:text-[84px]">
            TEMUKAN <em className="sf-serif-italic">pasanganmu.</em>
          </h2>
          <p className="mt-3 text-base text-[#66635d]">
            Gunakan pencarian atau filter untuk menemukan pasangan yang tepat.
          </p>

          {/* Filter & Search Bar */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#66635d]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari produk, warna, atau motif…"
                aria-label="Cari produk koleksi"
                className="h-[48px] w-full border border-[#111111] bg-white pl-10 pr-4 text-sm text-[#111111]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: "semua", label: "Semua" },
                  { key: "polos", label: "Polos" },
                  { key: "bermotif", label: "Bermotif" },
                  { key: "wudhu", label: "Wudhu" },
                ] as const
              ).map((pill) => {
                const active = kategori === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setKategori(pill.key)}
                    className="h-[44px] border border-[#111111] px-5 text-xs font-bold uppercase tracking-[0.06em] transition-colors"
                    style={{
                      backgroundColor: active ? "#111111" : "#ffffff",
                      color: active ? "#ffffff" : "#111111",
                    }}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs font-bold uppercase tracking-[0.12em] text-[#66635d]">
            <span>{filteredProducts.length} produk</span>
            {(kategori !== "semua" || query.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  setKategori("semua");
                  setQuery("");
                }}
                className="text-[#bd3628] underline"
              >
                Hapus filter
              </button>
            )}
          </div>

          {/* 4-column Product Grid */}
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 md:gap-6">
            {visibleProducts.map((prod) => (
              <article key={prod.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => openDetail(prod)}
                  className="aspect-[4/5] w-full border border-[#e4e4e4] bg-white text-left transition-colors group-hover:border-[#111111]"
                >
                  <SockVisual product={prod} />
                </button>
                <p className="mt-3 text-xs text-[#66635d]">{prod.subjudul}</p>
                <div className="mt-0.5 flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openDetail(prod)}
                    className="text-left text-base font-bold text-[#111111] group-hover:text-[#bd3628]"
                  >
                    {prod.nama}
                  </button>
                  <span className="shrink-0 text-sm font-bold text-[#111111]">
                    {formatRp(prod.harga)}
                  </span>
                </div>
              </article>
            ))}
          </div>

          {!showAll && filteredProducts.length > 12 && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="inline-flex min-h-[50px] items-center justify-center border border-[#111111] bg-white px-8 text-sm font-bold uppercase tracking-[0.04em] text-[#111111] hover:bg-[#111111] hover:text-white"
              >
                Tampilkan lebih banyak ({filteredProducts.length - 12} lagi)
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4. BUNDLE BUILDER ("MAU TIGA ATAU SEKALIAN LIMA?") */}
      <section id="bundle" className="border-b border-[#e4e4e4] py-16 md:py-24">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            PAKET CASUAL / MODE DEMO
          </p>
          <h2 className="mt-2 text-[48px] font-bold uppercase leading-[0.88] tracking-[-0.03em] sm:text-[64px] md:text-[84px]">
            MAU TIGA ATAU <em className="sf-serif-italic">sekalian lima?</em>
          </h2>
          <p className="mt-2 text-sm text-[#66635d]">
            Contoh konfigurasi. Pilih komposisi favoritmu — otomatis terhubung dengan SKU paket
            AGF (<code className="font-mono">BNDL3-Casual</code> /{" "}
            <code className="font-mono">BNDL5-Casual</code>).
          </p>

          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Left Tier Selector */}
            <div className="flex flex-col gap-3 lg:col-span-4">
              {BUNDLE_TIERS.map((tier) => {
                const active = tier.id === activeTier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handleTierChange(tier.id)}
                    className="flex items-center justify-between border-2 p-5 text-left transition-colors"
                    style={{
                      borderColor: active ? "#111111" : "#e4e4e4",
                      backgroundColor: active ? "#111111" : "#ffffff",
                      color: active ? "#ffffff" : "#111111",
                    }}
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.17em] opacity-70">
                        {tier.id} · {tier.sku}
                      </span>
                      <p className="mt-1 text-3xl font-bold uppercase leading-none">
                        {tier.jumlahPasang} PASANG
                      </p>
                    </div>
                    <span className="text-lg font-bold">{formatRp(tier.hargaPaket)}</span>
                  </button>
                );
              })}

              <div className="mt-2 border border-[#e4e4e4] bg-[#f6f3ed] p-5 text-sm">
                <div className="flex justify-between text-[#66635d]">
                  <span>Jumlah harga satuan</span>
                  <span className="font-bold text-[#111111]">
                    {formatRp(bundleCalc.jumlahSatuan)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between text-[#66635d]">
                  <span>Harga paket referensi</span>
                  <span className="font-bold text-[#bd3628]">
                    {formatRp(bundleCalc.hargaPaket)}
                  </span>
                </div>
                {bundleCalc.hemat > 0 && (
                  <p className="mt-2 text-xs font-bold text-[#1d9567]">
                    Hemat {formatRp(bundleCalc.hemat)} dibanding beli satuan!
                  </p>
                )}
                <button
                  type="button"
                  disabled={!bundleCalc.lengkap}
                  onClick={handleAddBundle}
                  className="mt-4 inline-flex h-[50px] w-full items-center justify-center bg-[#bd3628] px-5 text-sm font-bold uppercase tracking-[0.04em] text-white disabled:cursor-not-allowed disabled:bg-[#c9c3b7] disabled:text-[#66635d]"
                >
                  {bundleCalc.lengkap
                    ? `Tambah paket · ${formatRp(activeTier.hargaPaket)}`
                    : `Pilih ${bundleCalc.sisaSlot} pasang lagi`}
                </button>
              </div>
            </div>

            {/* Right Slot Builder + Picker Strip */}
            <div className="flex flex-col gap-6 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[#e4e4e4] pb-3">
                <span className="text-sm font-bold text-[#111111]">
                  {bundleSlots.length} dari {activeTier.jumlahPasang} pasang dipilih
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#66635d]">
                  {activeTier.nama}
                </span>
              </div>

              {/* Dashed Slot Boxes */}
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {Array.from({ length: activeTier.jumlahPasang }).map((_, idx) => {
                  const pid = bundleSlots[idx];
                  const prod = pid ? STORE_PRODUCTS.find((p) => p.id === pid) : null;
                  return (
                    <div
                      key={idx}
                      className="relative flex aspect-[4/5] flex-col items-center justify-center border border-dashed border-[#c9c3b7] bg-white p-2 text-center"
                    >
                      {prod ? (
                        <>
                          <button
                            type="button"
                            onClick={() => removeSlot(idx)}
                            aria-label={`Hapus slot ${idx + 1}`}
                            className="absolute right-1 top-1 z-10 inline-flex h-6 w-6 items-center justify-center bg-[#111111] text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <div className="h-24 w-full">
                            <SockVisual product={prod} compact />
                          </div>
                          <span className="mt-1 line-clamp-1 text-[11px] font-bold text-[#111111]">
                            {prod.nama}
                          </span>
                        </>
                      ) : (
                        <span className="text-2xl font-bold text-[#c9c3b7]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Horizontal Picker Strip */}
              <div>
                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                  Ketuk untuk mengisi slot paket
                </p>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-9">
                  {pickerProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      disabled={bundleCalc.lengkap}
                      onClick={() => addSlot(prod.id)}
                      className="flex flex-col border border-[#e4e4e4] bg-white p-1.5 text-left hover:border-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <div className="aspect-square w-full">
                        <SockVisual product={prod} compact />
                      </div>
                      <span className="mt-1 line-clamp-1 text-[11px] font-bold text-[#111111]">
                        {prod.nama}
                      </span>
                      <span className="text-[11px] font-bold text-[#bd3628]">+ Tambah</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PANDUAN FIT CALLOUT */}
      <section className="border-b border-[#e4e4e4] py-16 md:py-20">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            PANDUAN FIT
          </p>
          <h2 className="mt-2 max-w-4xl text-[42px] font-bold uppercase leading-[0.9] tracking-[-0.03em] sm:text-[56px] md:text-[72px]">
            SATU UKURAN BELANJA. PILIH UKURAN KAKIMU UNTUK MEMBACA FIT.
          </h2>
          <Link
            href="/panduan"
            className="mt-8 inline-flex h-[54px] w-full items-center justify-center bg-[#111111] px-6 text-sm font-bold uppercase tracking-[0.06em] text-white hover:opacity-90 sm:w-auto sm:min-w-[260px]"
          >
            Buka panduan
          </Link>
        </div>
      </section>

      {/* 6. AGF FOR BUSINESS CALLOUT (Full-bleed #bd3628) */}
      <section className="bg-[#bd3628] py-16 text-white md:py-24">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-white/80">
            AGF FOR BUSINESS
          </p>
          <h2 className="mt-2 max-w-4xl text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.03em] sm:text-[60px] md:text-[80px]">
            UNTUK TIM, ACARA, DAN PERUSAHAAN.
          </h2>
          <p className="mt-4 max-w-xl text-base text-white/90">
            Pilih kebutuhan dari katalog yang sama. Harga, MOQ, dan jadwal ditentukan melalui
            penawaran privat.
          </p>
          <Link
            href="/grosir"
            className="mt-8 inline-flex h-[52px] items-center justify-center bg-white px-8 text-sm font-bold uppercase tracking-[0.06em] text-[#111111] hover:bg-[#f6f3ed]"
          >
            Minta penawaran
          </Link>
        </div>
      </section>

      {/* PRODUCT DETAIL MODAL (.product-dialog) */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Detail ${detailProduct.nama}`}
            className="grid max-h-[90vh] w-full max-w-3xl overflow-y-auto bg-white md:grid-cols-2"
          >
            <div className="flex flex-col justify-between bg-[#e9e4da] p-6">
              <div className="aspect-[4/5] w-full bg-white">
                <SockVisual product={detailProduct} />
              </div>
              <p className="mt-3 text-xs text-[#66635d]">
                Foto referensi produk · 1 sudut tersedia
              </p>
            </div>

            <div className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                    {detailProduct.id} / SKU {detailProduct.sku}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDetailProduct(null)}
                    aria-label="Tutup detail produk"
                    className="inline-flex h-10 w-10 items-center justify-center border border-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="mt-2 text-4xl font-bold uppercase leading-none text-[#111111]">
                  {detailProduct.nama}
                </h3>
                <p className="mt-2 text-2xl font-bold text-[#111111]">
                  {formatRp(detailProduct.harga)}
                </p>
                <p className="text-xs text-[#66635d]">Harga referensi untuk simulasi</p>

                <p className="mt-4 text-sm leading-relaxed text-[#111111]">
                  {detailProduct.deskripsi}
                </p>

                <dl className="mt-5 divide-y divide-[#e4e4e4] border-y border-[#e4e4e4] text-sm">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#66635d]">Kategori</dt>
                    <dd className="font-bold capitalize">{detailProduct.kategori}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#66635d]">Warna</dt>
                    <dd className="font-bold">{detailProduct.warna}</dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#66635d]">Ukuran beli</dt>
                    <dd className="font-bold">Satu ukuran · tanpa varian</dd>
                  </div>
                </dl>

                <Link
                  href="/panduan"
                  onClick={() => setDetailProduct(null)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#bd3628] hover:underline"
                >
                  <span>Panduan ukuran &amp; model</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <div className="inline-flex h-[50px] items-center border border-[#111111]">
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    aria-label="Kurangi jumlah"
                    className="inline-flex h-full w-11 items-center justify-center hover:bg-[#f6f3ed]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold">{detailQty}</span>
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => q + 1)}
                    aria-label="Tambah jumlah"
                    className="inline-flex h-full w-11 items-center justify-center hover:bg-[#f6f3ed]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sfAddProduct(detailProduct, detailQty);
                    setDetailProduct(null);
                  }}
                  className="inline-flex h-[50px] flex-1 items-center justify-center bg-[#bd3628] px-5 text-sm font-bold uppercase tracking-[0.04em] text-white hover:opacity-90"
                >
                  Tambah · {formatRp(detailProduct.harga * detailQty)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
