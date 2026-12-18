"use client";

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, ArrowRight, Check, ShoppingBag, Star } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import {
  AgfCategoryBadge,
  AgfPillButton,
} from "@/components/storefront/agf-ui-primitives";
import { STORE_PRODUCTS, type StoreProduct } from "@/modules/storefront/domain/catalog";
import { sfAddProduct } from "@/shared/demo/storefront-store";

const CLOUD_HERO_IDS = ["A03", "A01", "A08", "A04", "A12", "A13"] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

/**
 * 3-Layer Z-Depth Scroll-Scrubbed Parallax Hero (Cloud Kicks aesthetic + YouTube Short choreography):
 * - 0.00 -> 0.28: Sunlit sky intro, crisp white A GOOD FOOT display headline, centered pill CTA & scroll cue.
 * - 0.25 -> 0.58: Framing cloud wings part outward (camera push-in), hero text clears, and the 3D sock enters
 *                 centered & dynamically tilted (-14deg) in mid-ground Z-depth.
 * - 0.55 -> 1.00: Foreground Soft Knit Gray (#F3F4F6) pedestal rises fastest from below; the sock travels
 *                 smoothly down-right while straightening from -14deg to 0deg upright onto the pedestal;
 *                 left editorial story, colourway switcher & pill CTAs glide in seamlessly!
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
    stiffness: 80,
    damping: 24,
    mass: 0.45,
  });

  // Layer 1 (Background sky & parting cloud wings)
  const skyScale = useTransform(smoothProgress, [0, 1], [1, 1.08]);
  const veilOpacity = useTransform(smoothProgress, [0, 0.35], [0.22, 0]);
  const leftCloudX = useTransform(smoothProgress, [0, 0.65], ["0%", "-28%"]);
  const rightCloudX = useTransform(smoothProgress, [0, 0.65], ["0%", "28%"]);
  const cloudWingsScale = useTransform(smoothProgress, [0, 0.65], [1, 1.22]);

  // Intro Headline & CTA exit (0.0 -> 0.34)
  const heroTitleY = useTransform(smoothProgress, [0, 0.34], [0, -78]);
  const heroTitleOpacity = useTransform(smoothProgress, [0, 0.28], [1, 0]);
  const heroTitleScale = useTransform(smoothProgress, [0, 0.34], [1, 0.94]);

  // Layer 2 (Mid-ground 3D sock: enters tilted at center -> travels right & straightens to 0deg!)
  const sockOpacity = useTransform(smoothProgress, [0.14, 0.32, 1], [0, 1, 1]);
  const sockY = useTransform(smoothProgress, [0.14, 0.48, 0.92], ["22%", "-4%", "2%"]);
  const sockX = useTransform(smoothProgress, [0.14, 0.48, 0.92], ["0%", "0%", "24%"]);
  const sockRotate = useTransform(smoothProgress, [0.14, 0.46, 0.92], [-18, -13, 0]);
  const sockScale = useTransform(smoothProgress, [0.14, 0.5, 0.92], [0.82, 1.06, 0.98]);
  const shadowOpacity = useTransform(smoothProgress, [0.68, 0.95], [0, 1]);

  // Layer 3 (Foreground pedestal rising fastest from bottom)
  const pedestalY = useTransform(smoothProgress, [0.46, 0.94], ["105%", "0%"]);
  const pedestalOpacity = useTransform(smoothProgress, [0.44, 0.72], [0, 1]);

  // Left-column split editorial reveal (0.62 -> 0.94)
  const splitOpacity = useTransform(smoothProgress, [0.62, 0.88], [0, 1]);
  const splitX = useTransform(smoothProgress, [0.62, 0.9], [-36, 0]);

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
            className="pointer-events-none absolute -left-24 -bottom-16 h-60 w-[540px] rounded-full bg-white/85 blur-[42px]"
          />
          <motion.div
            aria-hidden="true"
            style={{ x: rightCloudX, scale: cloudWingsScale }}
            className="pointer-events-none absolute -right-24 -bottom-16 h-60 w-[540px] rounded-full bg-white/85 blur-[42px]"
          />

          {/* Top Airy Sky Micro-Labels (pure typography, zero boxes) */}
          <div className="relative z-20 mx-auto flex max-w-[1360px] items-center justify-between px-8 pt-24 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/85">
            <span>A GOOD FOOT · AURORA CIMAHI</span>
            <span>STREET-CASUAL · ALL SIZE &amp; WUDHU</span>
          </div>

          {/* STAGE 1: Centered Hero Intro Typography (clean airy white in upper azure sky, zero boxes!) */}
          <motion.div
            style={{
              y: heroTitleY,
              opacity: heroTitleOpacity,
              scale: heroTitleScale,
            }}
            className={`absolute inset-0 z-30 flex flex-col items-center justify-center px-8 pb-12 text-center ${
              introInteractive ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.26em] text-white/90">
              RINGAN DI SETIAP LANGKAH
            </p>
            <h1 className="select-none bg-gradient-to-b from-white via-white to-[#dbeafe] bg-clip-text text-[clamp(56px,9.5vw,140px)] font-extrabold uppercase leading-[0.88] tracking-[-0.04em] text-transparent drop-shadow-[0_8px_28px_rgba(3,105,161,0.38)]">
              A GOOD FOOT
            </h1>
            <p className="mt-5 max-w-lg text-base font-medium leading-relaxed text-white/95 drop-shadow-[0_2px_10px_rgba(3,105,161,0.35)]">
              Kaos kaki combed cotton satu ukuran All Size dengan konstruksi bukaan wudhu praktis.
            </p>
            <div className="pointer-events-auto mt-8 flex items-center gap-3">
              <AgfPillButton variant="primary" onClick={onExploreCatalog}>
                <span>Jelajahi Koleksi</span>
                <ArrowRight className="h-4 w-4" />
              </AgfPillButton>
            </div>
            <div className="mt-10 inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-white/85">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
              <span>Gulir perlahan ke bawah</span>
            </div>
          </motion.div>

          {/* LAYER 3: Foreground Soft Knit Gray Pedestal (rises fastest from bottom, full-bleed!) */}
          <motion.div
            style={{ y: pedestalY, opacity: pedestalOpacity }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[78%] rounded-t-[36px] border-t border-[#E5E7EB] bg-gradient-to-b from-white via-[#F9FAFB] to-[#F3F4F6] shadow-[0_-20px_50px_rgba(17,24,39,0.08)]"
          >
            <div className="relative mx-auto h-full max-w-[1360px]">
              {/* Right-side architectural Soft Knit Gray landing zone */}
              <div className="absolute bottom-8 right-8 top-8 w-[44%] rounded-[24px] border border-[#E5E7EB] bg-[#F3F4F6]" />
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
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, scale: 0.9, rotate: -6 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.92, rotate: 6 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={current.heroCutoutSrc ?? current.images[0]!.src}
                      alt={current.nama}
                      fill
                      priority
                      sizes="340px"
                      className="object-contain drop-shadow-[0_26px_34px_rgba(17,24,39,0.22)] transition-transform duration-300 group-hover:scale-105"
                    />
                  </motion.div>
                </AnimatePresence>
              </button>

              {/* Soft grounded contact shadow when sock lands on pedestal */}
              <motion.div
                aria-hidden="true"
                style={{ opacity: shadowOpacity }}
                className="-mt-3 h-4 w-44 rounded-full bg-[#111827]/15 blur-md"
              />
            </div>
          </motion.div>

          {/* STAGE 3: Left-Column Editorial Split Reveal (appears once sock clears center) */}
          <div className="pointer-events-none absolute inset-0 z-30 mx-auto max-w-[1360px]">
            <motion.div
              style={{ opacity: splitOpacity, x: splitX }}
              className={`absolute bottom-8 left-8 top-[24%] flex w-[45%] max-w-[520px] flex-col justify-center ${
                introInteractive ? "pointer-events-none" : "pointer-events-auto"
              }`}
            >
            <div className="space-y-4">
              <AgfCategoryBadge category={current.kategori} />
              <h2 className="text-3xl font-bold leading-[1.12] text-[#111827] lg:text-4xl">
                Tingkatkan kenyamanan di setiap langkahmu.
              </h2>
              <p className="text-sm leading-relaxed text-[#4B5563]">
                <strong className="font-semibold text-[#111827]">{current.nama}</strong> —{" "}
                {current.deskripsi}
              </p>

              <div className="flex items-center gap-3 pt-1">
                <span className="text-2xl font-bold tabular-nums text-[#111827]">
                  {formatRp(current.harga)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#374151]">
                  <Star className="h-3.5 w-3.5 fill-[#0EA5E9] text-[#0EA5E9]" />
                  4.9
                </span>
              </div>

              {/* Live Colourway Switcher (2.5px Pixel Cyan Ring + Checkmark) */}
              <div className="pt-1">
                <p className="text-xs font-semibold text-[#6B7280]">
                  Pilih warna:{" "}
                  <span className="text-[#111827]">{current.warna}</span>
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
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/90">
            A GOOD FOOT · ALL SIZE &amp; WUDHU
          </span>
          <h1 className="mt-3 bg-gradient-to-b from-white via-white to-[#dbeafe] bg-clip-text text-5xl font-extrabold uppercase leading-[0.92] tracking-[-0.03em] text-transparent drop-shadow-[0_6px_20px_rgba(3,105,161,0.38)]">
            A GOOD FOOT
          </h1>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
            className="relative mx-auto my-4 h-[230px] w-[200px]"
            onClick={() => onOpenDetail(current)}
          >
            <Image
              src={current.heroCutoutSrc ?? current.images[0]!.src}
              alt={current.nama}
              fill
              priority
              sizes="220px"
              className="object-contain drop-shadow-[0_20px_28px_rgba(17,24,39,0.22)]"
            />
          </motion.div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white/95 p-4 text-left shadow-md">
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
