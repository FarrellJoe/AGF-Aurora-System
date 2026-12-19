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
  AGF_LUXURY_EASE,
  AgfCategoryBadge,
  AgfEditorialHeader,
  AgfOrbitalDial,
  AgfPillButton,
  AgfPixelCluster,
} from "@/components/storefront/agf-ui-primitives";
import { STORE_PRODUCTS, type StoreProduct } from "@/modules/storefront/domain/catalog";
import { sfAddProduct } from "@/shared/demo/storefront-store";

const FEATURED_IDS = ["A03", "A01", "A08", "A04", "A12"] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

/**
 * Smooth Interactive "Seri Unggulan AGF" Showcase — 100% aligned to AGF UI Style Guide (50-30-20)
 * elevated with double-inset architectural framing (.sf-frame), orbital measurement dial,
 * optical blur-to-sharp 3D cutout reveal, and specular sheen on product switch.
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
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 86, damping: 24 });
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
      className="scroll-mt-20 border-t border-[#111827]/10 bg-[#F9FAFB] py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="sf-frame relative overflow-hidden rounded-[22px] border border-[#E5E7EB] bg-white p-6 sm:p-9 md:p-12">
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
                transition={{ duration: 0.75, ease: AGF_LUXURY_EASE }}
                className="whitespace-nowrap text-[clamp(52px,8.5vw,112px)] font-extrabold leading-none tracking-[-0.03em] text-[#111827]/[0.03]"
              >
                {activeProduct.nama}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Asymmetrical Editorial Section Header */}
          <div className="relative z-10">
            <AgfEditorialHeader
              indexCode="01 / Seri Unggulan AGF"
              title="Lima pilihan favorit untuk setiap langkah."
              lead="Kurasi artikel terlaris A Good Foot — dari Wudhu bukaan jari hingga motif grafis kasual yang siap langsung dipadukan."
              accentColor="#0EA5E9"
              action={<AgfPixelCluster className="hidden sm:inline-grid" />}
            />
          </div>

          {/* 3-Track Smooth Showcase Grid */}
          <div className="relative z-10 mt-9 grid items-center gap-6 lg:grid-cols-[52px_minmax(0,440px)_1fr] lg:gap-8">
            {/* Hairline Stepper Controls */}
            <div className="flex items-center gap-3 lg:flex-col">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Produk unggulan sebelumnya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] hover:-translate-y-0.5 hover:border-[#0EA5E9] hover:bg-[#0EA5E9] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9]"
              >
                <ChevronUp className="h-4 w-4 -rotate-90 lg:rotate-0" />
              </button>
              <span className="sf-mono text-[11px] font-semibold tabular-nums text-[#6B7280]">
                0{activeIdx + 1}/0{items.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Produk unggulan berikutnya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] hover:translate-y-0.5 hover:border-[#0EA5E9] hover:bg-[#0EA5E9] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9]"
              >
                <ChevronDown className="h-4 w-4 -rotate-90 lg:rotate-0" />
              </button>
            </div>

            {/* Hairline-Anchored Architectural Accordion */}
            <div className="divide-y divide-[#111827]/10 border-y border-[#111827]/12">
              {items.map((item, idx) => {
                const isOpen = idx === activeIdx;
                return (
                  <div
                    key={item.id}
                    className={`transition-colors duration-300 ${
                      isOpen ? "bg-[#F9FAFB]/85" : "bg-transparent hover:bg-[#F9FAFB]/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`sf-mono mt-1 text-[10px] font-semibold transition-colors ${
                            isOpen ? "text-[#0EA5E9]" : "text-[#6B7280]"
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <div>
                          <span className="sf-mono text-[10px] font-medium uppercase text-[#6B7280]">
                            {item.sku} · {item.subjudul}
                          </span>
                          <h3 className="mt-0.5 text-base font-bold text-[#111827] sm:text-lg">
                            {item.nama}
                          </h3>
                        </div>
                      </div>
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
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
                          transition={{ duration: 0.42, ease: AGF_LUXURY_EASE }}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-5 pl-10 pt-1">
                            <p className="text-sm leading-relaxed text-[#4B5563]">
                              {item.deskripsi}
                            </p>

                            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#111827]/10 pt-3.5">
                              <div className="flex items-center gap-2.5">
                                <span className="text-lg font-bold tabular-nums text-[#111827]">
                                  {formatRp(item.harga)}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#374151]">
                                  <Star
                                    className="h-3.5 w-3.5 fill-[#0EA5E9] text-[#0EA5E9]"
                                    aria-hidden="true"
                                  />
                                  4.9
                                </span>
                              </div>
                              <span className="sf-mono text-[10px] uppercase text-[#6B7280]">
                                ALL SIZE
                              </span>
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

              <div className="pt-5">
                <AgfPillButton
                  variant="secondary"
                  onClick={onScrollToCatalog}
                  className="w-full sm:w-auto"
                >
                  <span>Lihat Semua 13 Koleksi</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
                </AgfPillButton>
              </div>
            </div>

            {/* Right Product Stage — Mandatory Soft Knit Gray #F3F4F6 Backdrop + Orbital Dial + Optical Focus */}
            <div className="group relative flex min-h-[400px] flex-col items-center justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] p-6 lg:min-h-[520px]">
              {/* Specular Studio Light Sheen triggered on each product switch or hover */}
              <div
                key={`sheen-${activeProduct.id}`}
                aria-hidden="true"
                className="sf-sheen-overlay sf-sheen-active"
              />

              <div className="relative z-10 flex w-full items-center justify-between">
                <AgfCategoryBadge category={activeProduct.kategori} />
                <span className="sf-mono rounded-full border border-[#E5E7EB] bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tabular-nums text-[#374151]">
                  {activeProduct.id} · {activeProduct.sku}
                </span>
              </div>

              <div className="relative my-4 flex items-center justify-center">
                {/* Rotating Concentric Orbital Atelier Ring */}
                <AgfOrbitalDial
                  activeStep={activeIdx}
                  size={330}
                  tone="light"
                  className="absolute"
                />

                <motion.div
                  style={{ y: sockParallaxY, rotate: sockParallaxRotate }}
                  className="relative z-10 flex items-center justify-center"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDetail(activeProduct)}
                    aria-label={`Buka detail ${activeProduct.nama}`}
                    className="relative h-[290px] w-[240px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0EA5E9] sm:h-[340px] sm:w-[280px] lg:h-[370px] lg:w-[310px]"
                  >
                    {/* Preload all 5 featured cutouts so colourway / accordion switching is instant & never blank */}
                    {items.map((prod, idx) => {
                      const isActive = idx === activeIdx;
                      return (
                        <div
                          key={prod.id}
                          aria-hidden={!isActive}
                          className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                            isActive
                              ? "z-10 scale-100 -rotate-2 opacity-100"
                              : "pointer-events-none z-0 scale-95 rotate-3 opacity-0"
                          }`}
                        >
                          <Image
                            src={prod.heroCutoutSrc ?? prod.images[0]!.src}
                            alt={prod.nama}
                            fill
                            priority
                            sizes="(max-width: 1024px) 280px, 320px"
                            className="object-contain drop-shadow-[0_22px_32px_rgba(17,24,39,0.18)] transition-transform duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105"
                          />
                        </div>
                      );
                    })}
                  </button>
                </motion.div>
              </div>

              {/* Bottom Colourway Swatch Strip (2.5px Cyan Ring + Checkmark per Style Guide) */}
              <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#111827]/10 pt-4">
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
                        className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full border transition-transform duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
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
