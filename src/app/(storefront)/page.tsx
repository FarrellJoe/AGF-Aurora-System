"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Heart,
  Minus,
  Plus,
  Search,
  Star,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AgfFeaturedShowcase } from "@/components/storefront/agf-featured-showcase";
import {
  AgfCategoryBadge,
  AgfFilterChip,
  AgfPillButton,
  AgfPillLink,
  AgfPixelCluster,
  RevealHeading,
} from "@/components/storefront/agf-ui-primitives";
import { CloudHero } from "@/components/storefront/cloud-hero";
import { SockVisual } from "@/components/storefront/sock-visual";
import {
  filterProducts,
  OOTD_MOODS,
  STORE_PRODUCTS,
  type StoreCategory,
  type StoreProduct,
} from "@/modules/storefront/domain/catalog";
import {
  sfAddProduct,
  sfGetState,
  sfOpenFitGuide,
  sfSubscribe,
  sfToggleWishlist,
} from "@/shared/demo/storefront-store";

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

const WUDHU_STEPS = [
  {
    num: "01",
    code: "01 / BUKA",
    title: "Buka bagian jari",
    desc: "Tarik bukaan presisi di ujung kaos kaki agar jari mudah dikeluarkan tanpa merusak jahitan.",
    detail:
      "Celah tumpang-tindih tetap rapat saat dipakai berjalan, namun lentur dibuka hanya dengan satu tarikan.",
    image: "/images/editorial/step1.webp",
    alt: "Langkah 1: Buka bagian ujung jari kaos kaki wudhu AGF",
  },
  {
    num: "02",
    code: "02 / BASUH",
    title: "Lepas dari kaki",
    desc: "Geser dan gulung kaos kaki ke pergelangan hingga seluruh kaki terbuka. Basuh kaki, sela jari, dan mata kaki.",
    detail:
      "Tidak perlu melepas kaos kaki sepenuhnya atau menaruhnya di lantai basah saat berwudhu di luar rumah.",
    image: "/images/editorial/step2.webp",
    alt: "Langkah 2: Gulung kaos kaki ke pergelangan untuk membasuh kaki",
  },
  {
    num: "03",
    code: "03 / PAKAI",
    title: "Pakai kembali",
    desc: "Keringkan kaki, lalu tarik kembali kaos kaki dan rapikan bagian ujung jari seperti semula.",
    detail:
      "Elastisitas rajutan combed cotton menjaga bentuk manset tetap rapi meski digulung berkali-kali.",
    image: "/images/editorial/step3.webp",
    alt: "Langkah 3: Pakai kembali dan rapikan ujung jari kaos kaki",
  },
] as const;

export default function StorefrontHomePage() {
  const [kategori, setKategori] = useState<"semua" | StoreCategory>("semua");
  const [selectedColorId, setSelectedColorId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [activeWudhuStep, setActiveWudhuStep] = useState(0);
  const [activeMoodId, setActiveMoodId] = useState<(typeof OOTD_MOODS)[number]["id"]>("kantor");
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  // Product Detail Modal
  const [detailProduct, setDetailProduct] = useState<StoreProduct | null>(null);
  const [detailImageIdx, setDetailImageIdx] = useState(0);
  const [detailQty, setDetailQty] = useState(1);

  useEffect(() => {
    const sync = () => setWishlist(sfGetState().wishlist);
    sync();
    return sfSubscribe(sync);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetailProduct(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeMood = useMemo(
    () => OOTD_MOODS.find((m) => m.id === activeMoodId) ?? OOTD_MOODS[0]!,
    [activeMoodId],
  );

  const filteredProducts = useMemo(() => {
    const base = filterProducts(STORE_PRODUCTS, kategori, query);
    if (!selectedColorId) return base;
    return base.filter((p) => p.id === selectedColorId);
  }, [kategori, query, selectedColorId]);

  const visibleProducts = showAll ? filteredProducts : filteredProducts.slice(0, 12);
  const activeColorProduct = selectedColorId
    ? STORE_PRODUCTS.find((p) => p.id === selectedColorId)
    : null;

  function openDetail(product: StoreProduct) {
    setDetailProduct(product);
    setDetailImageIdx(0);
    setDetailQty(1);
  }

  function scrollToId(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  function handleSelectWudhuCatalog() {
    setKategori("wudhu");
    setSelectedColorId(null);
    setQuery("");
    scrollToId("koleksi");
  }

  return (
    <div className="bg-[#F9FAFB] text-[#111827]">
      {/* 1. CLOUD KICKS–INSPIRED AIRY STREET-CASUAL HERO */}
      <CloudHero
        onOpenDetail={openDetail}
        onExploreCatalog={() => scrollToId("koleksi")}
      />

      {/* 2. SERI UNGGULAN AGF (Smooth Interactive Accordion + Floating Cutout Showcase) */}
      <AgfFeaturedShowcase
        onOpenDetail={openDetail}
        onScrollToCatalog={() => scrollToId("koleksi")}
      />

      {/* 3. KOLEKSI AGF (Specimen 01 Product Cards + 13-Colourway Swatch Rail + Filter Chips) */}
      <section id="koleksi" className="scroll-mt-20 py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 bg-[#C026D3]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  02 / Koleksi Studio AGF
                </p>
              </div>
              <RevealHeading
                as="h2"
                text="Temukan pasangan harianmu."
                className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl md:text-5xl"
              />
            </div>
            <AgfPixelCluster className="hidden sm:inline-grid" />
          </div>

          {/* Search + Category Filter Chips + Colourway Swatches Panel */}
          <div className="mt-8 space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-5 md:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-md">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari produk, warna, motif, atau SKU…"
                  aria-label="Cari produk koleksi"
                  className="h-12 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pl-11 pr-4 text-sm text-[#111827] transition-colors focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: "semua", label: "Semua" },
                    { key: "polos", label: "Polos" },
                    { key: "bermotif", label: "Bermotif" },
                    { key: "wudhu", label: "Wudhu" },
                  ] as const
                ).map((chip) => (
                  <AgfFilterChip
                    key={chip.key}
                    label={chip.label}
                    selected={kategori === chip.key}
                    accent="cyan"
                    onClick={() => {
                      setKategori(chip.key);
                      setSelectedColorId(null);
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Colourway Swatch Selector (Style Guide 2.5px Cyan Ring + Checkmark) */}
            <div className="border-t border-[#E5E7EB] pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827]">
                  Warna:{" "}
                  <span className="font-normal text-[#4B5563]">
                    {activeColorProduct
                      ? `${activeColorProduct.nama} (${activeColorProduct.warna})`
                      : "Semua Warna"}
                  </span>
                </span>
                <span className="font-medium tabular-nums text-[#6B7280]">
                  {selectedColorId
                    ? `${String(STORE_PRODUCTS.findIndex((p) => p.id === selectedColorId) + 1).padStart(2, "0")} / ${STORE_PRODUCTS.length}`
                    : `${filteredProducts.length} / ${STORE_PRODUCTS.length}`}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {STORE_PRODUCTS.map((prod) => {
                  const selected = selectedColorId === prod.id;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() =>
                        setSelectedColorId((prev) => (prev === prod.id ? null : prod.id))
                      }
                      aria-label={`Filter warna ${prod.nama} (${prod.warna})`}
                      aria-pressed={selected}
                      title={`${prod.nama} — ${prod.warna}`}
                      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full border transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
                        selected
                          ? "scale-110 border-white ring-[2.5px] ring-[#0EA5E9]"
                          : "border-[#E5E7EB] hover:scale-105"
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${prod.swatchPrimary} 55%, ${prod.swatchSecondary} 55%)`,
                      }}
                    >
                      {selected && (
                        <Check
                          className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}

                {(kategori !== "semua" || query.trim() !== "" || selectedColorId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setKategori("semua");
                      setSelectedColorId(null);
                      setQuery("");
                    }}
                    className="ml-auto text-xs font-semibold text-[#0EA5E9] hover:underline"
                  >
                    Reset filter
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Product Grid — Specimen 01 Anatomy */}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((prod) => {
              const isWished = Boolean(wishlist[prod.id]);
              return (
                <motion.article
                  key={prod.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35 }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#111827]/30 hover:shadow-[0_12px_30px_rgba(17,24,39,0.06)]"
                >
                  {/* 01 Product image against mandatory Soft Knit Gray #F3F4F6 */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3F4F6]">
                    <button
                      type="button"
                      onClick={() => openDetail(prod)}
                      aria-label={`Lihat detail ${prod.nama}`}
                      className="block h-full w-full text-left"
                    >
                      <div className="h-full w-full transition-transform duration-300 group-hover:scale-105">
                        <SockVisual product={prod} />
                      </div>
                    </button>

                    <AgfCategoryBadge
                      category={prod.kategori}
                      className="pointer-events-none absolute left-3 top-3"
                    />

                    <button
                      type="button"
                      onClick={() => sfToggleWishlist(prod.id)}
                      aria-label={
                        isWished
                          ? `Hapus ${prod.nama} dari wishlist`
                          : `Simpan ${prod.nama} ke wishlist`
                      }
                      aria-pressed={isWished}
                      className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        isWished
                          ? "border-[#C026D3] bg-[#C026D3] text-white"
                          : "border-[#E5E7EB] bg-white/90 text-[#111827] hover:border-[#C026D3] hover:text-[#C026D3]"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isWished ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  {/* 02 Product name (Poppins Bold, wraps naturally) + 03 Price & rating + 04 Full-width Deep Black pill */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                        {prod.subjudul}
                      </p>
                      <button
                        type="button"
                        onClick={() => openDetail(prod)}
                        className="mt-1 text-left font-[var(--font-sf-display)] text-lg font-bold leading-snug text-[#111827] hover:text-[#0EA5E9]"
                      >
                        {prod.nama}
                      </button>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-lg font-bold tabular-nums text-[#111827]">
                          {formatRp(prod.harga)}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#374151]">
                          <Star
                            className="h-3.5 w-3.5 fill-[#0EA5E9] text-[#0EA5E9]"
                            aria-hidden="true"
                          />
                          <span>4.9</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-1">
                      <AgfPillButton
                        variant="primary"
                        onClick={() => sfAddProduct(prod, 1)}
                        className="w-full"
                      >
                        <span>Tambah ke Keranjang</span>
                      </AgfPillButton>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>

          {!showAll && filteredProducts.length > 12 && (
            <div className="mt-10 flex justify-center">
              <AgfPillButton variant="secondary" onClick={() => setShowAll(true)}>
                <span>Tampilkan lebih banyak ({filteredProducts.length - 12} lagi)</span>
                <ArrowRight className="h-4 w-4" />
              </AgfPillButton>
            </div>
          )}
        </div>
      </section>

      {/* 4. PANDUAN WUDHU · 3 LANGKAH / BUKAAN JARI (Style Guide Section 04 + Interactive 48px Hotspots) */}
      <section
        id="keunggulan-wudhu"
        className="scroll-mt-20 border-y border-[#E5E7EB] bg-white py-16 md:py-24"
      >
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  03 / Panduan Wudhu · 3 Langkah / Bukaan Jari
                </p>
              </div>
              <RevealHeading
                as="h2"
                text="Praktis berwudhu tanpa melepas kaos kaki penuh."
                className="mt-2 max-w-2xl text-3xl font-bold text-[#111827] sm:text-4xl"
              />
            </div>

            <AgfPillButton variant="primary" onClick={handleSelectWudhuCatalog}>
              <span>Lihat Seri Wudhu</span>
              <ArrowRight className="h-4 w-4" />
            </AgfPillButton>
          </div>

          {/* 3-Step Cards with 48px Wudhu Hotspot Pins */}
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WUDHU_STEPS.map((step, idx) => {
              const active = idx === activeWudhuStep;
              return (
                <motion.div
                  key={step.num}
                  onClick={() => setActiveWudhuStep(idx)}
                  whileHover={{ y: -4 }}
                  className={`cursor-pointer rounded-2xl border p-6 transition-all duration-200 ${
                    active
                      ? "border-[#0EA5E9] bg-[#F9FAFB] ring-2 ring-[#0EA5E9]/20"
                      : "border-[#E5E7EB] bg-white hover:border-[#111827]/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-[#C026D3] border border-[#E5E7EB]">
                      {step.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveWudhuStep(idx)}
                      aria-label={`Pilih langkah ${step.num}: ${step.title}`}
                      aria-pressed={active}
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
                        active
                          ? "bg-[#0EA5E9] text-white shadow-md"
                          : "bg-[#111827] text-white hover:bg-[#0EA5E9]"
                      }`}
                    >
                      {step.num}
                    </button>
                  </div>

                  <div className="relative mt-5 aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F3F4F6]">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-contain p-3"
                    />
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-[#111827]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">{step.desc}</p>
                  <p className="mt-3 border-t border-[#E5E7EB] pt-3 text-xs leading-relaxed text-[#6B7280]">
                    {step.detail}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. INSPIRASI OOTD (OOTD Filter Chips + Editorial Lookbook + Specimen Cards) */}
      <section id="inspirasi-ootd" className="scroll-mt-20 py-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 bg-[#33B27C]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  04 / Inspirasi OOTD
                </p>
              </div>
              <RevealHeading
                as="h2"
                text="Pakai apa hari ini?"
                className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {OOTD_MOODS.map((m) => (
                <AgfFilterChip
                  key={m.id}
                  label={m.tabLabel}
                  selected={m.id === activeMood.id}
                  accent="ink"
                  onClick={() => setActiveMoodId(m.id)}
                />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeMood.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="mt-8 grid gap-6 lg:grid-cols-12"
            >
              {/* Lookbook Photo Card */}
              <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#111827] p-6 text-white lg:col-span-5 lg:min-h-[460px]">
                {activeMood.lookbookSrc && (
                  <>
                    <Image
                      src={activeMood.lookbookSrc}
                      alt={activeMood.lookbookAlt ?? activeMood.tabLabel}
                      fill
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#111827]/85 via-[#111827]/20 to-transparent"
                    />
                  </>
                )}
                <span className="relative z-10 inline-flex w-fit rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#111827]">
                  Referensi · {activeMood.tabLabel}
                </span>
                <div className="relative z-10">
                  <h3 className="text-2xl font-bold leading-snug">{activeMood.headline}</h3>
                  <p className="mt-1.5 text-sm text-white/80">{activeMood.subcopy}</p>
                </div>
              </div>

              {/* 2 Recommended Products */}
              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                {activeMood.rekomendasi.map((rec) => {
                  const prod = STORE_PRODUCTS.find((p) => p.id === rec.productId)!;
                  return (
                    <article
                      key={prod.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-5"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => openDetail(prod)}
                          className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F3F4F6]"
                        >
                          <SockVisual product={prod} />
                          <AgfCategoryBadge
                            category={prod.kategori}
                            className="pointer-events-none absolute left-2.5 top-2.5"
                          />
                        </button>
                        <p className="mt-3 text-xs font-semibold text-[#0EA5E9]">{rec.alasan}</p>
                        <h4 className="mt-0.5 text-lg font-bold text-[#111827]">{prod.nama}</h4>
                        <p className="mt-1 text-base font-bold tabular-nums text-[#111827]">
                          {formatRp(prod.harga)}
                        </p>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <AgfPillButton
                          variant="primary"
                          onClick={() => sfAddProduct(prod, 1)}
                          className="flex-1"
                        >
                          <span>Tambah</span>
                        </AgfPillButton>
                        <AgfPillButton variant="secondary" onClick={() => openDetail(prod)}>
                          <span>Detail</span>
                        </AgfPillButton>
                      </div>
                    </article>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 6. FIT & LOOK GUIDE + AGF FOR BUSINESS CALLOUTS */}
      <section className="border-t border-[#E5E7EB] bg-white py-16 md:py-20">
        <div className="mx-auto grid max-w-[1280px] gap-6 px-4 md:grid-cols-2 md:px-8">
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-semibold text-[#111827]">
                <span className="h-2 w-2 bg-[#0EA5E9]" aria-hidden="true" />
                Fit &amp; Look Guide · All Size
              </span>
              <h2 className="mt-4 text-3xl font-bold text-[#111827]">
                Satu ukuran untuk semua. Lihat tampilannya di model.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                Rajutan elastis yang menyesuaikan bentuk kaki wanita maupun pria dengan nyaman,
                dilengkapi mode wudhu praktis.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <AgfPillButton variant="primary" onClick={() => sfOpenFitGuide()}>
                <span>Buka Fit &amp; Look Guide</span>
                <ArrowRight className="h-4 w-4" />
              </AgfPillButton>
              <AgfPillLink href="/panduan" variant="secondary">
                <span>Halaman Panduan</span>
              </AgfPillLink>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-[#111827] p-8 text-white">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                  <span className="h-2 w-2 bg-[#C026D3]" aria-hidden="true" />
                  AGF for Business
                </span>
                <AgfPixelCluster />
              </div>
              <h2 className="mt-4 text-3xl font-bold text-white">
                Untuk tim, acara, dan perusahaan.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Pesan grosir MOQ 24 pasang dengan diskon bertingkat hingga 15%, atau konfigurasi
                kaos kaki custom berlogo langsung dari pabrik Aurora Bandung.
              </p>
            </div>
            <div className="mt-8">
              <AgfPillLink href="/grosir" variant="cyan">
                <span>Minta Penawaran Grosir &amp; Custom</span>
                <ArrowRight className="h-4 w-4" />
              </AgfPillLink>
            </div>
          </div>
        </div>
      </section>

      {/* ANIMATED PRODUCT DETAIL MODAL */}
      <AnimatePresence>
        {detailProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/55 p-4 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDetailProduct(null);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Detail ${detailProduct.nama}`}
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl md:grid-cols-2"
            >
              <div className="flex flex-col justify-between bg-[#F3F4F6] p-6">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F3F4F6]">
                  <SockVisual
                    product={detailProduct}
                    imageIndex={detailImageIdx}
                    sizes="(max-width: 768px) 92vw, 380px"
                  />
                  <AgfCategoryBadge
                    category={detailProduct.kategori}
                    className="pointer-events-none absolute left-2 top-2"
                  />
                </div>

                {detailProduct.images.length > 1 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {detailProduct.images.map((img, idx) => {
                      const active = idx === detailImageIdx;
                      return (
                        <button
                          key={img.src}
                          type="button"
                          onClick={() => setDetailImageIdx(idx)}
                          aria-pressed={active}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? "border-[#0EA5E9] bg-[#0EA5E9] text-white"
                              : "border-[#E5E7EB] bg-white text-[#111827] hover:border-[#111827]"
                          }`}
                        >
                          {img.sudut}
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-3 text-xs text-[#6B7280]">
                  Foto studio fisik AGF · {detailProduct.images.length} sudut tersedia
                </p>
              </div>

              <div className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                      {detailProduct.id} · SKU {detailProduct.sku}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => sfToggleWishlist(detailProduct.id)}
                        aria-label="Simpan ke wishlist"
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                          wishlist[detailProduct.id]
                            ? "border-[#C026D3] bg-[#C026D3] text-white"
                            : "border-[#E5E7EB] text-[#111827] hover:border-[#C026D3] hover:text-[#C026D3]"
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${wishlist[detailProduct.id] ? "fill-current" : ""}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailProduct(null)}
                        aria-label="Tutup detail produk"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] hover:border-[#111827]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-2 text-2xl font-bold text-[#111827]">{detailProduct.nama}</h3>
                  <div className="mt-2 flex items-center gap-3">
                    <p className="text-2xl font-bold tabular-nums text-[#111827]">
                      {formatRp(detailProduct.harga)}
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-semibold text-[#374151]">
                      <Star className="h-3.5 w-3.5 fill-[#0EA5E9] text-[#0EA5E9]" />
                      4.9
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[#374151]">
                    {detailProduct.deskripsi}
                  </p>

                  <dl className="mt-5 divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] text-sm">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#6B7280]">Kategori</dt>
                      <dd className="font-semibold capitalize text-[#111827]">
                        {detailProduct.kategori}
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#6B7280]">Warna</dt>
                      <dd className="font-semibold text-[#111827]">{detailProduct.warna}</dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#6B7280]">Ukuran beli</dt>
                      <dd className="font-semibold text-[#111827]">
                        Satu ukuran All Size · tanpa varian
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => {
                      setDetailProduct(null);
                      sfOpenFitGuide();
                    }}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0EA5E9] hover:underline"
                  >
                    <span>Lihat Fit &amp; Look Guide (All Size)</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <div className="inline-flex h-12 items-center rounded-full border border-[#E5E7EB]">
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      aria-label="Kurangi jumlah"
                      className="inline-flex h-full w-11 items-center justify-center rounded-l-full hover:bg-[#F3F4F6]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums">
                      {detailQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailQty((q) => q + 1)}
                      aria-label="Tambah jumlah"
                      className="inline-flex h-full w-11 items-center justify-center rounded-r-full hover:bg-[#F3F4F6]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <AgfPillButton
                    variant="primary"
                    className="flex-1"
                    onClick={() => {
                      sfAddProduct(detailProduct, detailQty);
                      setDetailProduct(null);
                    }}
                  >
                    <span>Tambah · {formatRp(detailProduct.harga * detailQty)}</span>
                  </AgfPillButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
