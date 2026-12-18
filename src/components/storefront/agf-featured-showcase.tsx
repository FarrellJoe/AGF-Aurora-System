"use client";

import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import {
  AgfCategoryBadge,
  AgfPillButton,
  AgfPixelCluster,
  RevealHeading,
} from "@/components/storefront/agf-ui-primitives";
import { STORE_PRODUCTS, type StoreProduct } from "@/modules/storefront/domain/catalog";
import { sfAddProduct } from "@/shared/demo/storefront-store";

const FEATURED_IDS = ["A03", "A01", "A08", "A04", "A12"] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

/**
 * Smooth Interactive "Seri Unggulan AGF" Showcase — 100% aligned to AGF UI Style Guide (50-30-20):
 * - Off-White #F9FAFB section canvas + Pure White #FFFFFF container with 1px #E5E7EB hairlines
 * - Mandatory Soft Knit Gray #F3F4F6 backdrop for side-profile sock display
 * - Deep Black #111827 Poppins Bold headings & 48px pill CTAs, Inter tabular IDR pricing
 * - Pixel Cyan #0EA5E9 active rings (2.5px) & focus states, Pixel Magenta #C026D3 editorial badges
 */
export function AgfFeaturedShowcase({
  onOpenDetail,
  onScrollToCatalog,
}: {
  onOpenDetail: (product: StoreProduct) => void;
  onScrollToCatalog: () => void;
}) {
  const items = FEATURED_IDS.map((id) => STORE_PRODUCTS.find((p) => p.id === id)!);
  const [activeIdx, setActiveIdx] = useState(0);
  const activeProduct = items[activeIdx] ?? items[0]!;

  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const sockParallaxY = useTransform(smoothScroll, [0, 1], [24, -24]);
  const sockParallaxRotate = useTransform(smoothScroll, [0, 1], [-6, 4]);

  function goPrev() {
    setActiveIdx((prev) => (prev - 1 + items.length) % items.length);
  }

  function goNext() {
    setActiveIdx((prev) => (prev + 1) % items.length);
  }

  return (
    <section
      ref={sectionRef}
      id="unggulan"
      className="scroll-mt-20 border-t border-[#E5E7EB] bg-[#F9FAFB] py-14 md:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="relative overflow-hidden rounded-[24px] border border-[#E5E7EB] bg-white p-6 sm:p-8 md:p-10">
          {/* Subtle sliding editorial watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-6 flex select-none justify-center overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.p
                key={activeProduct.id}
                initial={{ opacity: 0, x: 70 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -70 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="whitespace-nowrap font-extrabold tracking-[-0.03em] text-[#111827]/[0.035] text-[clamp(52px,8.5vw,112px)] leading-none"
              >
                {activeProduct.nama}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Section Header */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280]">
                  01 / Seri Unggulan AGF
                </p>
              </div>
              <RevealHeading
                as="h2"
                text="Lima pilihan favorit untuk setiap langkah."
                className="mt-2 text-2xl font-bold text-[#111827] sm:text-3xl md:text-4xl"
              />
            </div>
            <AgfPixelCluster className="hidden sm:inline-grid" />
          </div>

          {/* 3-Track Smooth Showcase Grid */}
          <div className="relative z-10 mt-8 grid items-center gap-6 lg:grid-cols-[48px_minmax(0,440px)_1fr] lg:gap-8">
            {/* Stepper Controls */}
            <div className="flex items-center gap-3 lg:flex-col">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Produk unggulan sebelumnya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:border-[#0EA5E9] hover:bg-[#0EA5E9] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9]"
              >
                <ChevronUp className="h-4 w-4 -rotate-90 lg:rotate-0" />
              </button>
              <span className="text-xs font-semibold tabular-nums text-[#6B7280]">
                0{activeIdx + 1}/0{items.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Produk unggulan berikutnya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:border-[#0EA5E9] hover:bg-[#0EA5E9] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9]"
              >
                <ChevronDown className="h-4 w-4 -rotate-90 lg:rotate-0" />
              </button>
            </div>

            {/* Smooth Light Style-Guide Accordion */}
            <div className="space-y-3">
              {items.map((item, idx) => {
                const isOpen = idx === activeIdx;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border transition-all duration-200 ${
                      isOpen
                        ? "border-[#0EA5E9] bg-white ring-2 ring-[#0EA5E9]/15"
                        : "border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#111827]/30 hover:bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                          {item.sku} · {item.subjudul}
                        </span>
                        <h3 className="mt-0.5 text-base font-bold text-[#111827] sm:text-lg">
                          {item.nama}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isOpen
                            ? "border-[#0EA5E9] bg-[#0EA5E9] text-white"
                            : "border-[#E5E7EB] bg-white text-[#374151]"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-1">
                            <p className="text-sm leading-relaxed text-[#4B5563]">
                              {item.deskripsi}
                            </p>

                            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4">
                              <div className="flex items-center gap-2.5">
                                <span className="text-lg font-bold tabular-nums text-[#111827]">
                                  {formatRp(item.harga)}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#374151]">
                                  <Star
                                    className="h-3.5 w-3.5 fill-[#0EA5E9] text-[#0EA5E9]"
                                    aria-hidden="true"
                                  />
                                  4.9
                                </span>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2.5">
                              <AgfPillButton
                                variant="primary"
                                onClick={() => sfAddProduct(item, 1)}
                                className="flex-1"
                              >
                                <ShoppingBag className="h-4 w-4" />
                                <span>Tambah ke Keranjang</span>
                              </AgfPillButton>
                              <AgfPillButton
                                variant="secondary"
                                onClick={() => onOpenDetail(item)}
                              >
                                <span>Lihat Detail</span>
                              </AgfPillButton>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

              <div className="pt-2">
                <AgfPillButton
                  variant="secondary"
                  onClick={onScrollToCatalog}
                  className="w-full sm:w-auto"
                >
                  <span>Lihat Semua 13 Koleksi</span>
                  <ArrowRight className="h-4 w-4" />
                </AgfPillButton>
              </div>
            </div>

            {/* Right Product Stage — Mandatory Soft Knit Gray #F3F4F6 Backdrop */}
            <div className="relative flex min-h-[380px] flex-col items-center justify-between rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] p-6 lg:min-h-[500px]">
              <div className="flex w-full items-center justify-between">
                <AgfCategoryBadge category={activeProduct.kategori} />
                <span className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-semibold tabular-nums text-[#374151]">
                  {activeProduct.sku}
                </span>
              </div>

              <motion.div
                style={{ y: sockParallaxY, rotate: sockParallaxRotate }}
                className="my-4 flex items-center justify-center"
              >
                <AnimatePresence mode="wait">
                  <motion.button
                    key={activeProduct.id}
                    type="button"
                    onClick={() => onOpenDetail(activeProduct)}
                    aria-label={`Buka detail ${activeProduct.nama}`}
                    initial={{ opacity: 0, x: 40, scale: 0.94, rotate: 4 }}
                    animate={{ opacity: 1, x: 0, scale: 1, rotate: -2 }}
                    exit={{ opacity: 0, x: -40, scale: 0.94, rotate: -4 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-[290px] w-[240px] cursor-pointer sm:h-[340px] sm:w-[280px] lg:h-[370px] lg:w-[310px]"
                  >
                    <Image
                      src={activeProduct.heroCutoutSrc ?? activeProduct.images[0]!.src}
                      alt={activeProduct.nama}
                      fill
                      sizes="(max-width: 1024px) 280px, 320px"
                      className="object-contain drop-shadow-[0_18px_28px_rgba(17,24,39,0.16)] transition-transform duration-300 hover:scale-105"
                    />
                  </motion.button>
                </AnimatePresence>
              </motion.div>

              {/* Bottom Colourway Swatch Strip (2.5px Cyan Ring + Checkmark per Style Guide) */}
              <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
                <span className="text-xs font-medium text-[#4B5563]">
                  Warna:{" "}
                  <strong className="font-semibold text-[#111827]">{activeProduct.warna}</strong>
                </span>
                <div className="flex items-center gap-2">
                  {items.map((prod, idx) => {
                    const selected = idx === activeIdx;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        aria-label={`Pilih ${prod.nama}`}
                        aria-pressed={selected}
                        className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full border transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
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
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
