"use client";

import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check, ShoppingBag, Star } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import {
  AgfCategoryBadge,
  AgfOrbitalDial,
  AgfPillButton,
} from "@/components/storefront/agf-ui-primitives";
import { STORE_PRODUCTS, type StoreProduct } from "@/modules/storefront/domain/catalog";
import { sfAddProduct } from "@/shared/demo/storefront-store";

const CLOUD_HERO_IDS = ["A03", "A01", "A08", "A04", "A12", "A13"] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

/**
 * 3-Layer Z-Depth Scroll-Scrubbed Parallax Hero (Cloud Kicks aesthetic + Atelier Luxury Finish):
 * - 0.00 -> 0.28: Sunlit sky intro, masked A GOOD FOOT display reveal, hairline metadata facts & vertical scroll cue.
 * - 0.25 -> 0.58: Framing cloud wings part outward, hero text clears, and the 3D sock enters tilted in mid-ground.
 * - 0.55 -> 1.00: Foreground Soft Knit Gray (#F3F4F6) architectural pedestal (.sf-frame + orbital dial) rises;
 *                 the sock lands upright onto the pedestal with optical focus + specular sheen while the
 *                 left editorial story & colourway switcher glide in seamlessly.
 */
export function CloudHero({
  onOpenDetail,
  onExploreCatalog,
}: {
  onOpenDetail: (product: StoreProduct) => void;
  onExploreCatalog: () => void;
}) {
  const featured = CLOUD_HERO_IDS.map(
    (id) => STORE_PRODUCTS.find((p) => p.id === id)!,
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [introInteractive, setIntroInteractive] = useState(true);
  const current = featured[activeIdx] ?? featured[0]!;

  // Desktop scroll-scrubbed 240vh sticky stage
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    setIntroInteractive(latest < 0.32);
  });

  // Silky spring inertia on the raw scroll progress
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 76,
    damping: 24,
    mass: 0.48,
  });

  // Layer 1 (Background sky & parting cloud wings)
  const skyScale = useTransform(smoothProgress, [0, 1], [1, 1.08]);
  const veilOpacity = useTransform(smoothProgress, [0, 0.35], [0.22, 0]);
  const leftCloudX = useTransform(smoothProgress, [0, 0.65], ["0%", "-28%"]);
  const rightCloudX = useTransform(smoothProgress, [0, 0.65], ["0%", "28%"]);
  const cloudWingsScale = useTransform(smoothProgress, [0, 0.65], [1, 1.22]);

  // Intro Headline & CTA exit (0.0 -> 0.24)
  const heroTitleY = useTransform(smoothProgress, [0, 0.24], [0, -72]);
  const heroTitleOpacity = useTransform(smoothProgress, [0, 0.2], [1, 0]);
  const heroTitleScale = useTransform(smoothProgress, [0, 0.24], [1, 0.95]);

  // Layer 2 (Mid-ground 3D sock: strictly hidden at scroll=0 -> enters tilted at center -> lands upright on right!)
  const sockOpacity = useTransform(smoothProgress, [0, 0.18, 0.34, 1], [0, 0, 1, 1]);
  const sockY = useTransform(smoothProgress, [0.18, 0.48, 0.92], ["24%", "-4%", "2%"]);
  const sockX = useTransform(smoothProgress, [0.18, 0.48, 0.92], ["0%", "0%", "24%"]);
  const sockRotate = useTransform(smoothProgress, [0.18, 0.46, 0.92], [-18, -13, 0]);
  const sockScale = useTransform(smoothProgress, [0.18, 0.5, 0.92], [0.82, 1.06, 0.96]);
  const shadowOpacity = useTransform(smoothProgress, [0.68, 0.95], [0, 1]);

  // Layer 3 (Foreground pedestal rising cleanly from bottom — 100% SOLID OPAQUE WHITE so sky never bleeds through!)
  const pedestalY = useTransform(smoothProgress, [0.4, 0.72], ["102%", "0%"]);

  // Left-column split editorial reveal (appears cleanly AFTER solid white pedestal is in place)
  const splitOpacity = useTransform(smoothProgress, [0.66, 0.84], [0, 1]);
  const splitX = useTransform(smoothProgress, [0.66, 0.84], [-28, 0]);

  return (
    <section id="beranda" className="bg-[#F9FAFB]">
      {/* DESKTOP: 240vh True Full-Screen Edge-to-Edge Scroll-Scrubbed 3-Layer Parallax Stage */}
      <div
        ref={stageRef}
        data-hero-stage="true"
        className="relative hidden h-[240vh] w-full md:block"
      >
        <div className="sticky top-0 h-[100svh] min-h-[640px] w-full overflow-hidden">
          {/* LAYER 1: Sunlit Sky Background (slowest zoom) */}
          <motion.div
            style={{ scale: skyScale }}
            className="sf-cloud-sky absolute inset-0"
            aria-hidden="true"
          />
          <motion.div
            style={{ opacity: veilOpacity }}
            className="pointer-events-none absolute inset-0 bg-[#0369a1]"
            aria-hidden="true"
          />

          {/* Framing Cloud Wings (tucked low at the bottom horizon so upper sky stays pure & crisp) */}
          <motion.div
            aria-hidden="true"
            style={{ x: leftCloudX, scale: cloudWingsScale }}
            className="pointer-events-none absolute -bottom-16 -left-24 h-60 w-[540px] rounded-full bg-white/85 blur-[42px]"
          />
          <motion.div
            aria-hidden="true"
            style={{ x: rightCloudX, scale: cloudWingsScale }}
            className="pointer-events-none absolute -bottom-16 -right-24 h-60 w-[540px] rounded-full bg-white/85 blur-[42px]"
          />

          {/* STAGE 1: Centered Hero Intro Typography (clean airy white in upper azure sky, uncluttered) */}
          <motion.div
            style={{
              y: heroTitleY,
              opacity: heroTitleOpacity,
              scale: heroTitleScale,
            }}
            className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-8 pb-8 text-center ${
              introInteractive ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <h1 className="select-none bg-gradient-to-b from-white via-white to-[#dbeafe] bg-clip-text text-[clamp(56px,9.4vw,138px)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] text-transparent drop-shadow-[0_10px_32px_rgba(3,105,161,0.38)]">
              A GOOD FOOT
            </h1>

            <p className="mt-5 max-w-lg text-base font-medium leading-relaxed text-white drop-shadow-[0_2px_10px_rgba(3,105,161,0.35)]">
              Kaos kaki combed cotton satu ukuran All Size dengan konstruksi bukaan wudhu praktis.
            </p>

            <div className="pointer-events-auto mt-8 flex items-center gap-3">
              <AgfPillButton variant="primary" onClick={onExploreCatalog}>
                <span>Jelajahi Koleksi</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
              </AgfPillButton>
            </div>

            {/* Bespoke Animated Vertical Scroll Cue Hairline */}
            <div className="mt-10 flex flex-col items-center gap-2 text-white/85">
              <span className="sf-mono text-[10px] font-medium uppercase">
                GULIR KE BAWAH
              </span>
              <span className="relative h-9 w-[1px] overflow-hidden bg-white/25" aria-hidden="true">
                <span className="sf-scroll-hairline absolute inset-0 bg-white" />
              </span>
            </div>
          </motion.div>

          {/* LAYER 3: Foreground 100% Solid White Pedestal (never transparent — zero clash with Hero sky!) */}
          <motion.div
            style={{ y: pedestalY }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[86%] rounded-t-[36px] border-t border-[#E5E7EB] bg-[#FFFFFF] shadow-[0_-24px_56px_rgba(17,24,39,0.12)]"
          >
            <div className="relative mx-auto h-full max-w-[1360px]">
              {/* Right-side architectural Soft Knit Gray (#F3F4F6) solid landing zone with double-inset frame */}
              <div className="sf-frame absolute bottom-8 right-8 top-8 flex w-[44%] flex-col items-center justify-between overflow-hidden rounded-[20px] border border-[#E5E7EB] bg-[#F3F4F6] p-6">
                <div className="flex w-full items-center justify-between">
                  <span className="sf-mono text-[10px] font-semibold uppercase text-[#6B7280]">
                    {current.id} · {current.sku}
                  </span>
                  <span className="sf-mono text-[10px] uppercase text-[#6B7280]">
                    ALL SIZE · COMBED COTTON
                  </span>
                </div>

                {/* Rotating concentric orbital measurement dial behind floating sock */}
                <div className="relative flex flex-1 items-center justify-center">
                  <AgfOrbitalDial activeStep={activeIdx} size={310} tone="light" />
                </div>

                <div className="flex w-full items-center justify-between border-t border-[#111827]/10 pt-3">
                  <span className="sf-mono text-[10px] uppercase text-[#6B7280]">
                    STUDIO CUTOUT · 3D
                  </span>
                  <span className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                    0{activeIdx + 1} / 0{featured.length}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* LAYER 2: Mid-Ground Floating 3D Sock (tilted at center -> lands upright on right!) */}
          <motion.div
            style={{
              opacity: sockOpacity,
              x: sockX,
              y: sockY,
              rotate: sockRotate,
              scale: sockScale,
            }}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <div
              className={`relative flex flex-col items-center ${
                introInteractive ? "pointer-events-none" : "pointer-events-auto"
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenDetail(current)}
                aria-label={`Lihat detail ${current.nama}`}
                className="group relative h-[320px] w-[270px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0EA5E9] lg:h-[380px] lg:w-[320px]"
              >
                {/* Preload all 6 colourway cutouts simultaneously so switching is instant & never blank */}
                {featured.map((prod, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <div
                      key={prod.id}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                        isActive
                          ? "z-10 scale-100 rotate-0 opacity-100"
                          : "pointer-events-none z-0 scale-95 rotate-3 opacity-0"
                      }`}
                    >
                      <Image
                        src={prod.heroCutoutSrc ?? prod.images[0]!.src}
                        alt={prod.nama}
                        fill
                        priority
                        sizes="340px"
                        className="object-contain drop-shadow-[0_26px_34px_rgba(17,24,39,0.22)] transition-transform duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105"
                      />
                    </div>
                  );
                })}
              </button>

              {/* Soft grounded contact shadow when sock lands on pedestal */}
              <motion.div
                aria-hidden="true"
                style={{ opacity: shadowOpacity }}
                className="-mt-3 h-4 w-44 rounded-full bg-[#111827]/15 blur-md"
              />
            </div>
          </motion.div>

          {/* STAGE 3: Left-Column Editorial Split Reveal (sits cleanly over solid #FFFFFF pedestal) */}
          <div className="pointer-events-none absolute inset-0 z-30 mx-auto max-w-[1360px]">
            <motion.div
              style={{ opacity: splitOpacity, x: splitX }}
              className={`absolute bottom-8 left-8 top-[18%] flex w-[45%] max-w-[520px] flex-col justify-center ${
                introInteractive ? "pointer-events-none" : "pointer-events-auto"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <AgfCategoryBadge category={current.kategori} />
                  <span className="sf-mono text-[10px] font-medium uppercase text-[#6B7280]">
                    {current.id} · SKU {current.sku}
                  </span>
                </div>
                <h2 className="text-3xl font-bold leading-[1.1] text-[#111827] lg:text-4xl">
                  Tingkatkan kenyamanan di setiap langkahmu.
                </h2>
                <p className="text-sm leading-relaxed text-[#4B5563]">
                  <strong className="font-semibold text-[#111827]">{current.nama}</strong> —{" "}
                  {current.deskripsi}
                </p>

                <div className="flex items-center gap-3 border-t border-[#111827]/10 pt-4">
                  <span className="text-2xl font-bold tabular-nums text-[#111827]">
                    {formatRp(current.harga)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#374151]">
                    <Star className="h-3.5 w-3.5 fill-[#0EA5E9] text-[#0EA5E9]" />
                    4.9
                  </span>
                </div>

                {/* Live Colourway Switcher (2.5px Pixel Cyan Ring + Checkmark) */}
                <div className="pt-1">
                  <p className="sf-mono text-[10px] font-semibold uppercase text-[#6B7280]">
                    PILIH WARNA:{" "}
                    <span className="font-sans text-xs font-semibold normal-case tracking-normal text-[#111827]">
                      {current.warna}
                    </span>
                  </p>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    {featured.map((prod, idx) => {
                      const selected = idx === activeIdx;
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => setActiveIdx(idx)}
                          aria-label={`Pilih ${prod.nama}`}
                          aria-pressed={selected}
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
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <AgfPillButton variant="primary" onClick={() => sfAddProduct(current, 1)}>
                    <ShoppingBag className="h-4 w-4" />
                    <span>Tambah ke Keranjang</span>
                  </AgfPillButton>
                  <AgfPillButton variant="secondary" onClick={() => onOpenDetail(current)}>
                    <span>Lihat Detail</span>
                  </AgfPillButton>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* MOBILE (<768px): Full-Screen Edge-to-Edge Airy Hero */}
      <div data-hero-stage="true" className="md:hidden">
        <div className="sf-cloud-sky relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden px-5 pb-7 pt-24 text-center">
          <h1 className="mt-3 bg-gradient-to-b from-white via-white to-[#dbeafe] bg-clip-text text-5xl font-extrabold uppercase leading-[0.92] tracking-[-0.03em] text-transparent drop-shadow-[0_6px_20px_rgba(3,105,161,0.38)]">
            A GOOD FOOT
          </h1>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
            className="relative mx-auto my-4 h-[230px] w-[200px]"
            onClick={() => onOpenDetail(current)}
          >
            {featured.map((prod, idx) => {
              const isActive = idx === activeIdx;
              return (
                <div
                  key={prod.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 transition-all duration-400 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                    isActive ? "z-10 scale-100 opacity-100" : "pointer-events-none z-0 scale-95 opacity-0"
                  }`}
                >
                  <Image
                    src={prod.heroCutoutSrc ?? prod.images[0]!.src}
                    alt={prod.nama}
                    fill
                    priority
                    sizes="220px"
                    className="object-contain drop-shadow-[0_20px_28px_rgba(17,24,39,0.22)]"
                  />
                </div>
              );
            })}
          </motion.div>

          <div className="sf-frame rounded-2xl border border-[#E5E7EB] bg-white/95 p-4 text-left shadow-md backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <AgfCategoryBadge category={current.kategori} />
              <span className="text-base font-bold tabular-nums text-[#111827]">
                {formatRp(current.harga)}
              </span>
            </div>
            <p className="mt-2 font-bold text-[#111827]">{current.nama}</p>
            <div className="mt-3 flex items-center gap-2">
              {featured.map((prod, idx) => {
                const selected = idx === activeIdx;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-label={`Pilih ${prod.nama}`}
                    className={`h-7 w-7 rounded-full border ${
                      selected ? "border-white ring-[2.5px] ring-[#0EA5E9]" : "border-[#E5E7EB]"
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${prod.swatchPrimary} 55%, ${prod.swatchSecondary} 55%)`,
                    }}
                  />
                );
              })}
            </div>
            <AgfPillButton
              variant="primary"
              onClick={onExploreCatalog}
              className="mt-4 w-full"
            >
              <span>Jelajahi Koleksi</span>
              <ArrowRight className="h-4 w-4" />
            </AgfPillButton>
          </div>
        </div>
      </div>
    </section>
  );
}
