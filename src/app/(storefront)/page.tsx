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
import { AgfAtelierSection } from "@/components/storefront/agf-atelier-section";
import { AgfChapterTelemetry } from "@/components/storefront/agf-chapter-telemetry";
import { AgfFeaturedShowcase } from "@/components/storefront/agf-featured-showcase";
import {
  AGF_LUXURY_EASE,
  AgfCategoryBadge,
  AgfEditorialHeader,
  AgfFilterChip,
  AgfPillButton,
  AgfPillLink,
  AgfPixelCluster,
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
    <div className="sf-atelier-grain bg-[#F9FAFB] text-[#111827]">
      {/* Living Chapter Telemetry HUD & Right-Edge Vertical Rail (xl+ desktop) */}
      <AgfChapterTelemetry />

      {/* 1. CLOUD KICKS–INSPIRED AIRY STREET-CASUAL HERO */}
      <CloudHero
        onOpenDetail={openDetail}
        onExploreCatalog={() => scrollToId("koleksi")}
      />

      {/* 2. SERI UNGGULAN AGF (Smooth Interactive Accordion + Orbital Dial Showcase) */}
      <AgfFeaturedShowcase
        onOpenDetail={openDetail}
        onScrollToCatalog={() => scrollToId("koleksi")}
      />

      {/* 3. KOLEKSI AGF (Specimen 01 Luxury Product Cards + 13-Colourway Swatch Rail) */}
      <section id="koleksi" className="scroll-mt-20 py-18 md:py-26">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <AgfEditorialHeader
            indexCode="02 / Koleksi Studio AGF"
            title="Koleksi lengkap untuk setiap aktivitas."
            lead="Tiga belas artikel studio — dari polos bertekstur rib, motif kasual ekspresif, hingga seri Wudhu bukaan jari dengan satu ukuran All Size."
            accentColor="#C026D3"
            action={<AgfPixelCluster className="hidden sm:inline-grid" />}
          />

          {/* Search + Category Filter Chips + Colourway Swatches Architectural Panel */}
          <div className="mt-8 space-y-5 rounded-2xl border border-[#111827]/12 bg-white/95 p-5 shadow-[0_14px_34px_-28px_rgba(17,24,39,0.22)] backdrop-blur-xs md:p-6">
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
            <div className="border-t border-[#111827]/10 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="sf-mono text-[10px] font-semibold uppercase text-[#6B7280]">
                  WARNA:{" "}
                  <span className="font-sans text-xs font-semibold normal-case tracking-normal text-[#111827]">
                    {activeColorProduct
                      ? `${activeColorProduct.nama} (${activeColorProduct.warna})`
                      : "Semua Warna"}
                  </span>
                </span>
                <span className="sf-mono text-[10px] font-semibold tabular-nums text-[#6B7280]">
                  {selectedColorId
                    ? `${String(STORE_PRODUCTS.findIndex((p) => p.id === selectedColorId) + 1).padStart(2, "0")} / ${STORE_PRODUCTS.length}`
                    : `${String(filteredProducts.length).padStart(2, "0")} / ${STORE_PRODUCTS.length}`}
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
                      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full border transition-transform duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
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
                    className="sf-hover-underline ml-auto text-xs font-semibold text-[#0EA5E9]"
                  >
                    Reset filter
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Product Grid — Specimen 01 Luxury Craft Anatomy */}
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleProducts.map((prod) => {
              const isWished = Boolean(wishlist[prod.id]);
              return (
                <motion.article
                  key={prod.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.55, ease: AGF_LUXURY_EASE }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#111827]/12 bg-white transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] hover:-translate-y-1.5 hover:border-[#0EA5E9]/55 hover:shadow-[0_24px_44px_-28px_rgba(17,24,39,0.28)]"
                >
                  {/* 01 Product image against mandatory Soft Knit Gray #F3F4F6 (clean single-angle zoom on hover) */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3F4F6]">
                    <button
                      type="button"
                      onClick={() => openDetail(prod)}
                      aria-label={`Lihat detail ${prod.nama}`}
                      className="absolute inset-0 block h-full w-full text-left"
                    >
                      <div className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105">
                        <SockVisual product={prod} imageIndex={0} />
                      </div>
                    </button>

                    {/* Specular studio light sheen on card hover */}
                    <div aria-hidden="true" className="sf-sheen-overlay" />

                    <AgfCategoryBadge
                      category={prod.kategori}
                      className="pointer-events-none absolute left-3 top-3 z-10"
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
                      className={`absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 ${
                        isWished
                          ? "border-[#C026D3] bg-[#C026D3] text-white shadow-xs"
                          : "border-[#E5E7EB] bg-white/92 text-[#111827] backdrop-blur-xs hover:scale-105 hover:border-[#C026D3] hover:text-[#C026D3]"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isWished ? "fill-current" : ""}`} />
                    </button>

                    {/* Tactile Atelier Quick-Spec Strip (glides up smoothly on hover) */}
                    <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 translate-y-2 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:translate-y-0 group-hover:opacity-100">
                      <div className="flex items-center justify-between rounded-xl border border-dashed border-[#0EA5E9]/45 bg-white/92 px-3 py-1.5 backdrop-blur-md">
                        <span className="sf-mono text-[9px] font-semibold uppercase text-[#111827]">
                          {prod.id} · ALL SIZE
                        </span>
                        <span className="sf-mono text-[9px] font-medium uppercase text-[#0EA5E9]">
                          LIHAT DETAIL
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 02 Product name (Poppins Bold + sliding underline) + 03 Price & rating + 04 Full-width Deep Black pill */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="sf-mono text-[10px] font-medium uppercase text-[#6B7280]">
                          {prod.sku}
                        </p>
                        <span className="text-[11px] font-medium text-[#6B7280]">
                          {prod.subjudul}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openDetail(prod)}
                        className="mt-1.5 text-left font-[var(--font-sf-display)] text-lg font-bold leading-snug text-[#111827] transition-colors hover:text-[#0EA5E9]"
                      >
                        <span className="sf-hover-underline">{prod.nama}</span>
                      </button>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#111827]/8 pt-2.5">
                        <span className="text-[20px] font-bold leading-7 tabular-nums text-[#111827]">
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
                        ariaLabel={`Tambah ${prod.nama} ke keranjang`}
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
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
              </AgfPillButton>
            </div>
          )}
        </div>
      </section>

      {/* 4. PANDUAN WUDHU · 3 LANGKAH / BUKAAN JARI (Architectural Hairline 3-Column Grid + 48px Hotspots) */}
      <section
        id="keunggulan-wudhu"
        className="scroll-mt-20 border-y border-[#111827]/10 bg-white py-18 md:py-26"
      >
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <AgfEditorialHeader
            indexCode="03 / Panduan Wudhu · 3 Langkah / Bukaan Jari"
            title="Praktis berwudhu tanpa melepas kaos kaki penuh."
            lead="Konstruksi bukaan jari tumpang-tindih dirancang khusus agar wudhu di kantor, kampus, atau perjalanan tetap bersih dan ringkas."
            accentColor="#0EA5E9"
            action={
              <AgfPillButton variant="primary" onClick={handleSelectWudhuCatalog}>
                <span>Lihat Seri Wudhu</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
              </AgfPillButton>
            }
          />

          {/* Architectural Hairline 3-Column Steps Grid */}
          <div className="mt-10 grid divide-y divide-[#111827]/12 border-b border-[#111827]/12 md:grid-cols-3 md:divide-x md:divide-y-0">
            {WUDHU_STEPS.map((step, idx) => {
              const active = idx === activeWudhuStep;
              return (
                <motion.div
                  key={step.num}
                  onClick={() => setActiveWudhuStep(idx)}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.6, delay: idx * 0.08, ease: AGF_LUXURY_EASE }}
                  className={`group relative cursor-pointer px-4 py-7 transition-colors duration-500 md:px-7 md:py-8 ${
                    active ? "bg-[#F9FAFB]" : "bg-white hover:bg-[#F9FAFB]/60"
                  }`}
                >
                  {/* Top active pixel-cyan architectural accent line */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-[2px] transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                      active ? "bg-[#0EA5E9]" : "bg-transparent group-hover:bg-[#111827]/20"
                    }`}
                  />

                  <div className="flex items-center justify-between">
                    <span className="sf-mono inline-flex rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[10px] font-semibold uppercase text-[#C026D3]">
                      {step.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveWudhuStep(idx)}
                      aria-label={`Pilih langkah ${step.num}: ${step.title}`}
                      aria-pressed={active}
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
                        active
                          ? "scale-105 bg-[#0EA5E9] text-white shadow-[0_10px_24px_-10px_rgba(14,165,233,0.75)]"
                          : "bg-[#111827] text-white hover:bg-[#0EA5E9]"
                      }`}
                    >
                      {step.num}
                    </button>
                  </div>

                  <div className="relative mt-6 aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F3F4F6]">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      loading="eager"
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-contain p-3 transition-transform duration-700 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105"
                    />
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#111827]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">{step.desc}</p>
                  <p className="mt-4 border-l-2 border-[#0EA5E9]/60 pl-3.5 text-xs leading-relaxed text-[#6B7280]">
                    {step.detail}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. INSPIRASI OOTD (OOTD Filter Chips + Framed Editorial Lookbook + Specimen Cards) */}
      <section id="inspirasi-ootd" className="scroll-mt-20 py-18 md:py-26">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <AgfEditorialHeader
            indexCode="04 / Inspirasi OOTD"
            title="Pakai apa hari ini?"
            lead="Pilih suasana aktivitasmu untuk melihat padu padan sepatu, celana, dan pasangan kaos kaki AGF yang paling serasi."
            accentColor="#33B27C"
            action={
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
            }
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeMood.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: AGF_LUXURY_EASE }}
              className="mt-9 grid gap-6 lg:grid-cols-12"
            >
              {/* Framed Lookbook Editorial Card */}
              <div className="sf-frame-dark group relative flex min-h-[390px] flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#111827] p-7 text-white lg:col-span-5 lg:min-h-[480px]">
                {activeMood.lookbookSrc && (
                  <>
                    <Image
                      src={activeMood.lookbookSrc}
                      alt={activeMood.lookbookAlt ?? activeMood.tabLabel}
                      fill
                      loading="eager"
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="z-0 object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-[1]"
                      style={{
                        background:
                          "linear-gradient(to top, rgba(17, 24, 39, 0.86) 0%, rgba(17, 24, 39, 0.22) 45%, rgba(17, 24, 39, 0.08) 100%)",
                      }}
                    />
                  </>
                )}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="sf-mono inline-flex w-fit rounded-full bg-white/95 px-3.5 py-1 text-[10px] font-semibold uppercase text-[#111827] backdrop-blur-xs">
                    LOOKBOOK · {activeMood.tabLabel}
                  </span>
                  <span className="sf-mono text-[10px] uppercase text-white/75">
                    AGF STUDIO
                  </span>
                </div>
                <div className="relative z-10 border-t border-white/20 pt-4">
                  <h3 className="text-2xl font-bold leading-snug">{activeMood.headline}</h3>
                  <p className="mt-1.5 text-sm text-white/82">{activeMood.subcopy}</p>
                </div>
              </div>

              {/* 2 Recommended Products */}
              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                {activeMood.rekomendasi.map((rec) => {
                  const prod = STORE_PRODUCTS.find((p) => p.id === rec.productId)!;
                  return (
                    <article
                      key={prod.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#111827]/12 bg-white p-5 transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] hover:-translate-y-1 hover:border-[#0EA5E9]/50 hover:shadow-[0_20px_38px_-24px_rgba(17,24,39,0.24)]"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => openDetail(prod)}
                          className="relative block aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F3F4F6]"
                        >
                          <div className="absolute inset-0 h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105">
                            <SockVisual product={prod} />
                          </div>
                          <div aria-hidden="true" className="sf-sheen-overlay" />
                          <AgfCategoryBadge
                            category={prod.kategori}
                            className="pointer-events-none absolute left-2.5 top-2.5"
                          />
                        </button>
                        <p className="sf-mono mt-3.5 text-[10px] font-semibold uppercase text-[#0EA5E9]">
                          {rec.alasan}
                        </p>
                        <h4 className="mt-1 text-lg font-bold text-[#111827]">
                          <span className="sf-hover-underline">{prod.nama}</span>
                        </h4>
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

      {/* 6. DEEP BLACK ATELIER & KERAJINAN AURORA (Dual-World Luxury Contrast Chapter) */}
      <AgfAtelierSection />

      {/* 7. FIT & LOOK GUIDE + AGF FOR BUSINESS DOUBLE-FRAMED CALLOUTS */}
      <section className="bg-white py-18 md:py-22">
        <div className="mx-auto grid max-w-[1280px] gap-6 px-4 md:grid-cols-2 md:px-8">
          <div className="sf-frame flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-8 md:p-10">
            <div>
              <span className="sf-mono inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[10px] font-semibold uppercase text-[#111827]">
                <span className="h-2 w-2 bg-[#0EA5E9]" aria-hidden="true" />
                Fit &amp; Look Guide · All Size
              </span>
              <h2 className="mt-5 text-3xl font-bold leading-tight text-[#111827]">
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
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
              </AgfPillButton>
              <AgfPillLink href="/panduan" variant="secondary">
                <span>Halaman Panduan</span>
              </AgfPillLink>
            </div>
          </div>

          <div className="sf-frame-dark sf-atelier-dark flex flex-col justify-between rounded-2xl p-8 text-white md:p-10">
            <div>
              <div className="flex items-center justify-between">
                <span className="sf-mono inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase text-white">
                  <span className="h-2 w-2 bg-[#C026D3]" aria-hidden="true" />
                  AGF for Business
                </span>
                <AgfPixelCluster />
              </div>
              <h2 className="mt-5 text-3xl font-bold leading-tight text-white">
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
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/60 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDetailProduct(null);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Detail ${detailProduct.nama}`}
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.4, ease: AGF_LUXURY_EASE }}
              className="sf-frame grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl md:grid-cols-2"
            >
              <div className="flex flex-col justify-between bg-[#F3F4F6] p-6">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F3F4F6]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${detailProduct.id}-${detailImageIdx}`}
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.3, ease: AGF_LUXURY_EASE }}
                      className="absolute inset-0 h-full w-full"
                    >
                      <SockVisual
                        product={detailProduct}
                        imageIndex={detailImageIdx}
                        sizes="(max-width: 768px) 92vw, 380px"
                      />
                    </motion.div>
                  </AnimatePresence>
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
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ${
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

                <p className="sf-mono mt-3 text-[10px] uppercase text-[#6B7280]">
                  FOTO STUDIO FISIK AGF · {detailProduct.images.length} SUDUT
                </p>
              </div>

              <div className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="sf-mono text-[10px] font-semibold uppercase text-[#6B7280]">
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

                  <dl className="mt-5 divide-y divide-[#111827]/10 border-y border-[#111827]/12 text-sm">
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
                    className="sf-hover-underline mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0EA5E9]"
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
