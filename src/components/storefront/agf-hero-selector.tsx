"use client";

import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  Eye,
  Heart,
  Leaf,
  ShoppingBag,
  Sparkles,
  Star,
} from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent,
} from "react";
import {
  STORE_PRODUCTS,
  type StoreProduct,
} from "@/modules/storefront/domain/catalog";
import {
  DEFAULT_HERO_INDEX,
  HERO_COLOURWAYS,
} from "@/modules/storefront/domain/hero-themes";
import {
  sfAddProduct,
  sfGetState,
  sfOpenFitGuide,
  sfSubscribe,
  sfToast,
} from "@/shared/demo/storefront-store";

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

/** Foto cut-out transparan 3D kaos kaki AGF untuk panggung utama & thumbnail rail Hero */
function HeroSockPhoto({
  product,
  size = "hero",
  priority = false,
}: {
  product: StoreProduct;
  size?: "hero" | "thumb";
  priority?: boolean;
}) {
  const isHero = size === "hero";
  const photo = product.images[0];
  const src = product.heroCutoutSrc ?? photo?.src;
  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#66635d]">
        {product.id}
      </div>
    );
  }
  return (
    <div className="relative h-full w-full">
      <Image
        src={src}
        alt={isHero ? (photo?.alt ?? product.nama) : ""}
        fill
        priority={priority}
        sizes={isHero ? "(max-width: 768px) 260px, 340px" : "68px"}
        className={
          isHero
            ? "object-contain object-center transition-transform duration-300 group-hover:scale-[1.04]"
            : "object-contain object-center p-1"
        }
        style={
          isHero
            ? {
                filter:
                  "drop-shadow(0 22px 24px color-mix(in srgb, var(--sh) 42%, transparent)) drop-shadow(0 6px 10px color-mix(in srgb, var(--sh) 22%, transparent))",
              }
            : {
                filter: "drop-shadow(0 3px 4px color-mix(in srgb, var(--sh) 28%, transparent))",
              }
        }
      />
    </div>
  );
}

/** Hexagon badge mengikuti path SVG #hexS (viewBox 0 0 100 112) */
function HexBadge({
  sizeClass,
  children,
}: {
  sizeClass: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${sizeClass}`}
      style={{ color: "var(--keyInk)" }}
    >
      <svg
        viewBox="0 0 100 112"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{
          filter: "drop-shadow(0 2.5px 0 color-mix(in srgb, var(--tip) 55%, transparent))",
        }}
        aria-hidden="true"
      >
        <path
          d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
          fill="#ffffff"
          stroke="var(--hexS)"
          strokeWidth="8"
          strokeLinejoin="round"
        />
      </svg>
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
}

/** Ikon 13-titik rajutan breathable */
function KnitDotsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="4" r="1.6" />
      <circle cx="8" cy="8" r="1.6" />
      <circle cx="12" cy="8" r="1.6" />
      <circle cx="16" cy="8" r="1.6" />
      <circle cx="4" cy="12" r="1.6" />
      <circle cx="8" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="16" cy="12" r="1.6" />
      <circle cx="20" cy="12" r="1.6" />
      <circle cx="8" cy="16" r="1.6" />
      <circle cx="12" cy="16" r="1.6" />
      <circle cx="16" cy="16" r="1.6" />
      <circle cx="12" cy="20" r="1.6" />
    </svg>
  );
}

export function AgfHeroSelector({
  onOpenDetail,
}: {
  onOpenDetail: (product: StoreProduct) => void;
}) {
  const [index, setIndex] = useState<number>(DEFAULT_HERO_INDEX);
  const [dir, setDir] = useState<1 | -1>(1);
  const [autoplay, setAutoplay] = useState<boolean>(true);
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [cartCount, setCartCount] = useState<number>(0);
  const [bagSquish, setBagSquish] = useState<boolean>(false);
  const [flyer, setFlyer] = useState<{
    product: StoreProduct;
    style: CSSProperties;
  } | null>(null);

  const stageRef = useRef<HTMLElement | null>(null);
  const sockRef = useRef<HTMLButtonElement | null>(null);
  const bagKeyRef = useRef<HTMLSpanElement | null>(null);
  const floatRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerSmoothRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const current = HERO_COLOURWAYS[index] ?? HERO_COLOURWAYS[DEFAULT_HERO_INDEX]!;
  const currentProduct = useMemo(
    () =>
      STORE_PRODUCTS.find((p) => p.id === current.productId) ?? STORE_PRODUCTS[0]!,
    [current.productId],
  );

  // Sinkronkan jumlah keranjang
  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setCartCount(s.cart.reduce((acc, c) => acc + c.qty, 0));
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  // Terapkan 15 variabel warna tema ke elemen stage (otomatis terinterpolasi lewat @property)
  const themeStyle = useMemo(() => {
    const vars: Record<string, string> = {};
    for (const [k, v] of Object.entries(current.colors)) {
      vars[`--${k}`] = v;
    }
    return vars as CSSProperties;
  }, [current.colors]);

  const goTo = useCallback(
    (nextIdx: number, stopAuto = true) => {
      const clamped = Math.max(0, Math.min(HERO_COLOURWAYS.length - 1, nextIdx));
      if (clamped === index) return;
      setDir(clamped > index ? 1 : -1);
      setIndex(clamped);
      if (stopAuto) setAutoplay(false);
    },
    [index],
  );

  const step = useCallback(
    (delta: 1 | -1, stopAuto = true) => {
      goTo(index + delta, stopAuto);
    },
    [goTo, index],
  );

  // Autoplay setiap 4200 ms (berhenti permanen saat user berinteraksi)
  useEffect(() => {
    if (!autoplay) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setDir(1);
      setIndex((prev) => (prev + 1) % HERO_COLOURWAYS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [autoplay]);

  // Idle float + hover 3D parallax dalam 1 rAF loop
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const bob = Math.sin((t * Math.PI * 2) / 4.2);

      const m = pointerSmoothRef.current;
      const trg = pointerTargetRef.current;
      m.x += (trg.x - m.x) * 0.07;
      m.y += (trg.y - m.y) * 0.07;

      if (floatRef.current) {
        floatRef.current.style.transform = `translate3d(${(m.x * 12).toFixed(2)}px, ${(bob * -9).toFixed(2)}px, 32px) rotateY(${(m.x * 15).toFixed(2)}deg) rotateX(${(-m.y * 9).toFixed(2)}deg) rotateZ(${(m.x * 2 - 2).toFixed(2)}deg)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.transform = `translateX(calc(-50% + ${(m.x * 8).toFixed(1)}px)) scale(${(1 - bob * 0.08).toFixed(3)}, 1)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleToggleWishlist = useCallback(() => {
    setAutoplay(false);
    setWishlist((prev) => {
      const nextVal = !prev[currentProduct.id];
      sfToast(
        nextVal
          ? `${currentProduct.nama} disimpan ke Wishlist.`
          : `${currentProduct.nama} dihapus dari Wishlist.`,
      );
      return { ...prev, [currentProduct.id]: nextVal };
    });
  }, [currentProduct]);

  const handleAddToBag = useCallback(() => {
    setAutoplay(false);
    sfAddProduct(currentProduct, 1);

    // Animasi kaos kaki terbang ke tombol B
    const sockEl = sockRef.current;
    const bagEl = bagKeyRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (sockEl && bagEl && !reduced) {
      const sRect = sockEl.getBoundingClientRect();
      const bRect = bagEl.getBoundingClientRect();
      const dx = bRect.left + bRect.width / 2 - (sRect.left + sRect.width / 2);
      const dy = bRect.top + bRect.height / 2 - (sRect.top + sRect.height / 2);

      setFlyer({
        product: currentProduct,
        style: {
          left: sRect.left,
          top: sRect.top,
          width: sRect.width,
          height: sRect.height,
          transform: "translate(0px, 0px) scale(1) rotate(0deg)",
          opacity: 1,
        },
      });

      window.requestAnimationFrame(() => {
        setFlyer({
          product: currentProduct,
          style: {
            left: sRect.left,
            top: sRect.top,
            width: sRect.width,
            height: sRect.height,
            transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(-18deg)`,
            opacity: 0,
            transition: "transform 780ms cubic-bezier(.45,0,.35,1), opacity 780ms ease-in",
          },
        });
      });

      window.setTimeout(() => {
        setFlyer(null);
        setBagSquish(true);
        window.setTimeout(() => setBagSquish(false), 450);
      }, 780);
    }
  }, [currentProduct]);

  // Keyboard shortcuts (← / → / X / Y / B)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key.toLowerCase() === "b") handleAddToBag();
      else if (e.key.toLowerCase() === "y") handleToggleWishlist();
      else if (e.key.toLowerCase() === "x") sfOpenFitGuide();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, handleAddToBag, handleToggleWishlist]);

  function handleTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEnd(e: TouchEvent) {
    const start = touchStartRef.current;
    const end = e.changedTouches[0];
    if (!start || !end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1);
    }
    touchStartRef.current = null;
  }

  const isWishlisted = Boolean(wishlist[currentProduct.id]);

  // Offset rail thumbnail agar item aktif selalu berada di tengah rail
  const thumbStep = 94; // 76px + 18px gap
  const railVisible = 7;
  const maxOffset = Math.max(0, (HERO_COLOURWAYS.length - railVisible) * thumbStep);
  const rawOffset = (index - 3) * thumbStep;
  const railOffset = Math.max(0, Math.min(maxOffset, rawOffset));

  return (
    <section
      ref={stageRef}
      style={themeStyle}
      onMouseMove={(e) => {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect) return;
        pointerTargetRef.current = {
          x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
          y: ((e.clientY - rect.top) / rect.height) * 2 - 1,
        };
      }}
      onMouseLeave={() => {
        pointerTargetRef.current = { x: 0, y: 0 };
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="AGF Studio Collection Colourway Selector"
      className="agf-hero-stage select-none"
    >
      <div className="relative mx-auto flex min-h-[calc(100svh-76px)] max-w-[1440px] flex-col justify-between px-4 py-5 md:px-10 md:py-6">
        {/* TOP ROW: Account (Kiri) + Product Panel (Kanan) — overlay di desktop agar panggung tengah tetap pas 1 layar */}
        <div className="relative z-20 flex flex-wrap items-start justify-between gap-4 md:pointer-events-none">
          {/* 1. Rating & Best Seller Block */}
          <div className="pointer-events-auto flex items-center gap-3 md:gap-4">
            <HexBadge sizeClass="h-14 w-12 md:h-[74px] md:w-[66px]">
              <div className="h-9 w-9 md:h-11 md:w-11">
                <HeroSockPhoto product={currentProduct} size="thumb" />
              </div>
            </HexBadge>
            <div>
              <p className="text-xs font-semibold leading-tight opacity-85 md:text-sm">
                Rating Pembeli
              </p>
              <p className="flex items-center gap-1 text-xl font-extrabold leading-tight md:text-2xl">
                <span>4.9</span>
                <Star className="h-4 w-4 fill-current md:h-5 md:w-5" aria-hidden="true" />
              </p>
            </div>
            <span
              className="ml-1 inline-flex items-center rounded-lg px-3 py-1 text-xs font-extrabold uppercase tracking-[0.04em]"
              style={{
                backgroundColor: "var(--esp)",
                color: "var(--gold)",
                boxShadow: "0 2.5px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
              }}
            >
              BEST SELLER
            </span>
          </div>

          {/* 2. Product Facts Panel */}
          <div className="pointer-events-auto flex flex-col items-end text-right md:absolute md:right-0 md:top-0">
            <p
              className="text-2xl font-black uppercase leading-none tracking-[-0.01em] md:text-4xl"
              style={{ color: "var(--pale)" }}
            >
              KAOS KAKI
            </p>

            <div className="mt-3 flex flex-col items-end gap-1.5">
              {/* Head row */}
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-lg font-bold leading-none md:text-2xl">
                    {currentProduct.nama}
                  </p>
                  <p
                    className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                    style={{ color: "var(--sub)" }}
                  >
                    AGF STUDIO · {current.colourwayLabel}
                  </p>
                </div>
                <HexBadge sizeClass="h-12 w-11 md:h-[62px] md:w-[56px]">
                  <span className="text-base font-extrabold md:text-lg">{current.num}</span>
                </HexBadge>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER STAGE: Split Giant White Name + Floating 3D AGF Sock + Grounded Shadow */}
        <div className="relative my-auto flex flex-1 items-center justify-center py-4 md:py-2">
          {/* 3. Giant White Model Name split left & right so sock NEVER blocks the words (z-1) */}
          <div
            key={`name-${current.num}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-10 grid grid-cols-[1fr_140px_1fr] items-center overflow-hidden whitespace-nowrap font-black tracking-[-0.04em] text-white sm:grid-cols-[1fr_190px_1fr] md:grid-cols-[1fr_255px_1fr] lg:grid-cols-[1fr_290px_1fr]"
            style={{
              fontSize: "clamp(32px, 7.6vw, 128px)",
              lineHeight: 0.96,
              textShadow: "0 12px 32px color-mix(in srgb, var(--sh) 14%, transparent)",
            }}
          >
            <span className="inline-flex justify-end overflow-hidden pb-2 pr-1 md:pr-2">
              {current.displayWords[0].split("").map((ch, cIdx) => (
                <span
                  key={`w0-${ch}-${cIdx}`}
                  className="agf-hero-letter"
                  style={{ animationDelay: `${cIdx * 32}ms` }}
                >
                  {ch}
                </span>
              ))}
            </span>
            <span aria-hidden="true" />
            <span className="inline-flex justify-start overflow-hidden pb-2 pl-1 md:pl-2">
              {current.displayWords[1].split("").map((ch, cIdx) => (
                <span
                  key={`w1-${ch}-${cIdx}`}
                  className="agf-hero-letter"
                  style={{ animationDelay: `${(current.displayWords[0].length + cIdx) * 32}ms` }}
                >
                  {ch}
                </span>
              ))}
            </span>
          </div>

          {/* 4 & 5. Big Floating 3D Cut-out AGF Sock + Centered Ground Shadow directly under sole */}
          <div className="relative z-20 flex flex-col items-center">
            <div
              ref={floatRef}
              className="relative z-20 will-change-transform"
              style={{ perspective: "1200px", transformStyle: "preserve-3d" }}
            >
              <button
                ref={sockRef}
                key={`sock-${current.num}`}
                type="button"
                onClick={() => {
                  setAutoplay(false);
                  onOpenDetail(currentProduct);
                }}
                aria-label={`Lihat detail ${currentProduct.nama}`}
                className={`group relative h-[250px] w-[175px] cursor-pointer bg-transparent focus:outline-none md:h-[365px] md:w-[255px] ${
                  dir === 1 ? "agf-sock-enter-right" : "agf-sock-enter-left"
                }`}
              >
                <HeroSockPhoto
                  product={currentProduct}
                  size="hero"
                  priority={index === DEFAULT_HERO_INDEX}
                />
              </button>
            </div>

            {/* Grounded Elliptical Shadow directly beneath the sock sole */}
            <div
              ref={shadowRef}
              aria-hidden="true"
              className="pointer-events-none relative left-1/2 -mt-2 h-5 w-[145px] -translate-x-1/2 rounded-full blur-[4px] md:-mt-3 md:h-6 md:w-[205px]"
              style={{
                background:
                  "radial-gradient(closest-side, color-mix(in srgb, var(--sh) 38%, transparent) 0%, color-mix(in srgb, var(--sh) 14%, transparent) 58%, transparent 100%)",
              }}
            />
          </div>
        </div>

        {/* 6. COLOURWAY SELECTOR RAIL (z-3) */}
        <div className="relative z-30 flex items-center justify-center gap-3 md:gap-5">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={index === 0}
            aria-label="Warna sebelumnya"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white transition-transform hover:scale-110 disabled:opacity-35"
            style={{
              color: "var(--keyInk)",
              boxShadow: "0 4px 14px color-mix(in srgb, var(--sh) 16%, transparent)",
            }}
          >
            <ChevronLeft className="h-5 w-5 stroke-[3]" />
          </button>

          {/* Masked Rail */}
          <div
            className="relative overflow-hidden px-3 py-5"
            style={{
              maxWidth: "min(76vw, 680px)",
              maskImage:
                "linear-gradient(90deg, transparent 0, #000 18px, #000 calc(100% - 18px), transparent)",
            }}
          >
            <div
              className="relative flex items-center gap-[18px] transition-transform duration-700"
              style={{
                width: "max-content",
                transform: `translateX(-${railOffset}px)`,
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {HERO_COLOURWAYS.map((cw, i) => {
                const prod = STORE_PRODUCTS.find((p) => p.id === cw.productId) ?? STORE_PRODUCTS[0]!;
                const active = i === index;
                return (
                  <button
                    key={cw.num}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`${cw.num} ${prod.nama} (${cw.themeName})`}
                    aria-pressed={active}
                    className="relative z-10 flex h-[76px] w-[76px] shrink-0 items-center justify-center transition-transform duration-500"
                    style={{
                      transform: active ? "translateY(-10px) scale(1.12)" : "translateY(0) scale(1)",
                      transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    {cw.isNew && !active && (
                      <span
                        className="absolute -top-3 h-2.5 w-2.5 rounded-full ring-2 ring-white/80"
                        style={{ backgroundColor: "var(--burnt)" }}
                        title="Warna baru"
                      />
                    )}
                    <span
                      className="flex h-full w-full items-center justify-center rounded-full border-[4px] p-0.5 transition-all hover:scale-105"
                      style={{
                        backgroundColor: "var(--disc)",
                        borderColor: active ? "var(--esp)" : "#ffffff",
                        boxShadow: active
                          ? "0 10px 22px color-mix(in srgb, var(--sh) 28%, transparent)"
                          : "0 6px 16px color-mix(in srgb, var(--sh) 14%, transparent)",
                      }}
                    >
                      <HeroSockPhoto product={prod} size="thumb" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => step(1)}
            disabled={index === HERO_COLOURWAYS.length - 1}
            aria-label="Warna berikutnya"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white transition-transform hover:scale-110 disabled:opacity-35"
            style={{
              color: "var(--keyInk)",
              boxShadow: "0 4px 14px color-mix(in srgb, var(--sh) 16%, transparent)",
            }}
          >
            <ChevronRight className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* BOTTOM BAR: Description + AGF Quality Highlights + Icon Actions */}
        <div className="relative z-20 mt-4 flex flex-wrap items-end justify-between gap-4">
          {/* 7. Description + Fit & Look Guide (Icon) */}
          <div className="flex flex-col gap-3">
            <p className="hidden max-w-xs text-sm leading-snug opacity-90 lg:block">
              Rajutan katun lembut dengan tumit ergonomis.
              <br />
              Nyaman untuk kerja, kuliah, dan langkah harian.
            </p>
            <button
              type="button"
              onClick={() => sfOpenFitGuide()}
              className="group inline-flex items-center gap-2.5 text-sm font-semibold md:text-base"
            >
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white transition-transform group-hover:scale-110"
                style={{
                  color: "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                }}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Fit &amp; Look Guide</span>
            </button>
          </div>

          {/* 8. AGF Spec & Quality Highlights (All Size + 3 detail fitur dipindah ke bawah) */}
          <div className="hidden flex-wrap items-center justify-center gap-2 sm:flex">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold tracking-[0.02em]"
              style={{
                backgroundColor: "var(--esp)",
                color: "var(--gold)",
                boxShadow: "0 3px 12px color-mix(in srgb, var(--sh) 16%, transparent)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Size Elastis</span>
            </span>
            {[
              { label: "Rajutan empuk", icon: <Cloud className="h-3.5 w-3.5" aria-hidden="true" /> },
              { label: "Katun breathable", icon: <KnitDotsIcon /> },
              { label: "Produksi Aurora", icon: <Leaf className="h-3.5 w-3.5" aria-hidden="true" /> },
            ].map((feat) => (
              <span
                key={feat.label}
                className="hidden items-center gap-1.5 rounded-full bg-white/88 px-3 py-2 text-xs font-bold backdrop-blur-xs md:inline-flex"
                style={{
                  color: "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 12%, transparent)",
                }}
              >
                {feat.icon}
                <span>{feat.label}</span>
              </span>
            ))}
          </div>

          {/* 9. Wishlist (Icon) + Add to Bag (Icon) */}
          <div className="flex items-center gap-4 md:gap-6">
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={isWishlisted ? "Hapus dari Wishlist" : "Simpan ke Wishlist"}
              className="group inline-flex items-center gap-2 text-sm font-semibold md:text-base"
            >
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white transition-transform group-hover:scale-110"
                style={{
                  color: isWishlisted ? "var(--burnt)" : "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                }}
              >
                <Heart
                  className={isWishlisted ? "h-4 w-4 fill-current" : "h-4 w-4"}
                  aria-hidden="true"
                />
              </span>
              <span className="hidden sm:inline">Wishlist</span>
            </button>

            <button
              type="button"
              onClick={handleAddToBag}
              aria-label={`Tambah ${currentProduct.nama} ke keranjang`}
              className="group inline-flex items-center gap-2.5 text-sm font-semibold md:text-base"
            >
              <span
                ref={bagKeyRef}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-white transition-transform group-hover:scale-110"
                style={{
                  color: "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                  transform: bagSquish ? "scale(1.24, 0.82)" : undefined,
                }}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {cartCount > 0 && (
                  <span
                    className="absolute -right-1.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: "var(--burnt)" }}
                  >
                    {cartCount}
                  </span>
                )}
              </span>
              <span>
                Tambah · <strong>{formatRp(currentProduct.harga)}</strong>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Flying sock clone animation on Add to Bag */}
      {flyer && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50"
          style={flyer.style}
        >
          <HeroSockPhoto product={flyer.product} size="hero" />
        </div>
      )}
    </section>
  );
}
