"use client";

import { ChevronLeft, ChevronRight, Cloud, Heart, Leaf, Truck } from "lucide-react";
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

/** Ilustrasi sepasang kaos kaki AGF sudut editorial untuk panggung utama & thumbnail */
function HeroSockPairSvg({
  product,
  size = "hero",
}: {
  product: StoreProduct;
  size?: "hero" | "thumb";
}) {
  const isHero = size === "hero";
  return (
    <svg
      viewBox="0 0 360 280"
      className={isHero ? "h-full w-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.22)]" : "h-full w-full"}
      role="img"
      aria-label={`Kaos kaki AGF ${product.nama}`}
    >
      {/* Kaos kaki belakang (sedikit lebih gelap & miring) */}
      <g transform="translate(82, 16) rotate(12 120 120)" opacity="0.88">
        <path
          d="M118 22 H182 V128 C182 158 164 180 132 196 L94 214 C72 224 52 210 60 188 C66 172 84 158 106 146 L118 134 Z"
          fill={product.swatchPrimary}
          stroke="#111111"
          strokeWidth={isHero ? 3 : 4}
          strokeLinejoin="round"
        />
        <path
          d="M118 22 H182 V56 H118 Z"
          fill={product.swatchSecondary}
          opacity="0.35"
        />
      </g>

      {/* Kaos kaki depan (utama) */}
      <g transform="translate(26, 20) rotate(-10 140 140)">
        <path
          d="M124 18 H194 V134 C194 166 172 190 138 208 L92 230 C68 242 46 226 54 202 C60 184 82 168 106 154 L124 140 Z"
          fill={product.swatchPrimary}
          stroke="#111111"
          strokeWidth={isHero ? 3.5 : 4.5}
          strokeLinejoin="round"
        />

        {/* Rib cuff */}
        <g stroke={product.swatchSecondary} strokeWidth={isHero ? 2.5 : 3} opacity="0.65">
          <line x1="136" y1="22" x2="136" y2="62" />
          <line x1="150" y1="22" x2="150" y2="62" />
          <line x1="164" y1="22" x2="164" y2="62" />
          <line x1="178" y1="22" x2="178" y2="62" />
        </g>

        {/* Pola sesuai artikel AGF */}
        {product.pattern === "rib" && (
          <g stroke={product.swatchSecondary} strokeWidth="2.5" opacity="0.55">
            <line x1="138" y1="68" x2="138" y2="146" />
            <line x1="156" y1="68" x2="156" y2="154" />
            <line x1="174" y1="68" x2="174" y2="148" />
          </g>
        )}
        {product.pattern === "stripe" && (
          <g fill={product.swatchSecondary}>
            <rect x="126" y="72" width="66" height="12" />
            <rect x="126" y="100" width="66" height="12" />
            <rect x="126" y="128" width="64" height="12" />
            <rect x="108" y="156" width="66" height="11" transform="rotate(-18 140 162)" />
          </g>
        )}
        {product.pattern === "dots" && (
          <g fill={product.swatchSecondary}>
            <circle cx="144" cy="82" r="7.5" />
            <circle cx="174" cy="92" r="6.5" />
            <circle cx="154" cy="116" r="8" />
            <circle cx="178" cy="136" r="6.5" />
            <circle cx="136" cy="148" r="7.5" />
            <circle cx="104" cy="184" r="7.5" />
            <circle cx="142" cy="182" r="6.5" />
          </g>
        )}
        {product.pattern === "geo" && (
          <g fill={product.swatchSecondary}>
            <polygon points="159,68 179,88 159,108 139,88" />
            <polygon points="159,116 179,136 159,156 139,136" />
            <polygon points="118,164 134,180 118,196 102,180" />
          </g>
        )}
        {product.pattern === "wudhu" && (
          <path
            d="M66 190 Q90 202 82 228"
            fill="none"
            stroke={product.swatchSecondary}
            strokeWidth="5"
            strokeDasharray="7 4"
          />
        )}

        {/* Tumit & ujung jari */}
        <path
          d="M194 126 C176 130 168 148 180 164 C189 154 194 140 194 126 Z"
          fill={product.swatchSecondary}
          opacity="0.92"
        />
        <path
          d="M72 178 C56 188 48 206 58 222 C68 232 84 230 96 224 L80 174 Z"
          fill={product.swatchSecondary}
          opacity="0.9"
        />

        {/* Label mikro AGF di manset */}
        {isHero && (
          <text
            x="159"
            y="46"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            letterSpacing="2"
            fill="#ffffff"
            opacity="0.85"
          >
            AGF
          </text>
        )}
      </g>
    </svg>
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
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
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

/** Ikon kubus isometrik pengiriman */
function IsometricCubeIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-6 w-6" aria-hidden="true">
      <polygon points="20,4 35,12 35,28 20,36 5,28 5,12" fill="var(--esp)" />
      <polyline
        points="5,12 20,20 35,12"
        fill="none"
        stroke="var(--gold)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="20" y1="20" x2="20" y2="36" stroke="var(--gold)" strokeWidth="2.2" />
    </svg>
  );
}

const FREE_SHIPPING_TARGET = 100000;
const BASE_SHIPPING_PROGRESS = 85000;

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
  const [cartSubtotal, setCartSubtotal] = useState<number>(0);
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

  // Sinkronkan jumlah & subtotal keranjang
  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setCartCount(s.cart.reduce((acc, c) => acc + c.qty, 0));
      setCartSubtotal(s.cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0));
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
        floatRef.current.style.transform = `translate3d(${(m.x * 10).toFixed(2)}px, ${(bob * -8).toFixed(2)}px, 0) rotateY(${(m.x * 9).toFixed(2)}deg) rotateX(${(-m.y * 5).toFixed(2)}deg)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.transform = `translateX(-50%) scale(${(1 + bob * 0.05).toFixed(3)}, 1)`;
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

  const shippingValue = Math.min(
    FREE_SHIPPING_TARGET,
    BASE_SHIPPING_PROGRESS + cartSubtotal,
  );
  const shippingPct = Math.round((shippingValue / FREE_SHIPPING_TARGET) * 100);
  const isFreeShipping = shippingValue >= FREE_SHIPPING_TARGET;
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
          {/* 1. Account Block */}
          <div className="pointer-events-auto flex items-center gap-3 md:gap-4">
            <HexBadge sizeClass="h-14 w-12 md:h-[74px] md:w-[66px]">
              <div className="h-9 w-9 md:h-11 md:w-11">
                <HeroSockPairSvg product={currentProduct} size="thumb" />
              </div>
            </HexBadge>
            <div>
              <p className="text-xs font-semibold leading-tight opacity-85 md:text-sm">
                Poin Member AGF
              </p>
              <p className="text-xl font-extrabold leading-tight md:text-2xl">2.230</p>
            </div>
            <span
              className="ml-1 inline-flex items-center rounded-lg px-3 py-1 text-xs font-extrabold uppercase tracking-[0.04em]"
              style={{
                backgroundColor: "var(--esp)",
                color: "var(--gold)",
                boxShadow: "0 2.5px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
              }}
            >
              GOLD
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

              {/* 3 Feature Rows (desktop) */}
              <div className="mt-1 hidden flex-col items-end gap-1 md:flex">
                {[
                  { title: "Rajutan empuk", sub: "BANTALAN", icon: <Cloud className="h-5 w-5" /> },
                  { title: "Katun breathable", sub: "BAHAN", icon: <KnitDotsIcon /> },
                  { title: "Produksi Aurora", sub: "LOKAL", icon: <Leaf className="h-5 w-5" /> },
                ].map((feat) => (
                  <div key={feat.title} className="flex items-center gap-3 pr-2">
                    <div className="text-right">
                      <p className="text-sm font-bold leading-tight">{feat.title}</p>
                      <p
                        className="text-[10px] font-semibold uppercase tracking-[0.16em]"
                        style={{ color: "var(--sub)" }}
                      >
                        {feat.sub}
                      </p>
                    </div>
                    <HexBadge sizeClass="h-[52px] w-[46px]">{feat.icon}</HexBadge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CENTER STAGE: Giant White Name + Floating AGF Sock + Shadow */}
        <div className="relative my-auto flex flex-1 items-center justify-center py-2 md:py-0">
          {/* 3. Giant White Model Name behind sock (z-1) */}
          <div
            key={`name-${current.num}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-center gap-[0.45em] overflow-hidden whitespace-nowrap font-black tracking-[-0.05em] text-white"
            style={{
              fontSize: "clamp(42px, 9vw, 132px)",
              lineHeight: 0.96,
              textShadow: "0 12px 32px color-mix(in srgb, var(--sh) 14%, transparent)",
            }}
          >
            {current.displayWords.map((word, wIdx) => (
              <span key={`${word}-${wIdx}`} className="inline-flex overflow-hidden pb-2">
                {word.split("").map((ch, cIdx) => (
                  <span
                    key={`${ch}-${cIdx}`}
                    className="agf-hero-letter"
                    style={{ animationDelay: `${(wIdx * 5 + cIdx) * 32}ms` }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </div>

          {/* 4. Shadow (z-1) */}
          <div
            ref={shadowRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-1/2 z-10 h-7 w-[260px] -translate-x-1/2 rounded-full blur-[3px] md:bottom-6 md:h-9 md:w-[390px]"
            style={{
              background:
                "radial-gradient(closest-side, color-mix(in srgb, var(--sh) 36%, transparent) 0%, color-mix(in srgb, var(--sh) 14%, transparent) 60%, transparent 100%)",
            }}
          />

          {/* 5. Big Floating AGF Sock (z-2) */}
          <div
            ref={floatRef}
            className="relative z-20"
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
              className={`group relative h-[210px] w-[270px] cursor-pointer focus:outline-none md:h-[310px] md:w-[400px] ${
                dir === 1 ? "agf-sock-enter-right" : "agf-sock-enter-left"
              }`}
            >
              <HeroSockPairSvg product={currentProduct} size="hero" />
            </button>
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
            className="relative overflow-hidden px-3 pb-7 pt-8"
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
              {/* Sliding White Select Pill behind active thumbnail */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[-28px] z-0 flex h-[112px] w-[76px] flex-col items-center justify-end rounded-[38px] bg-white pb-3 transition-transform duration-700"
                style={{
                  transform: `translateX(${index * thumbStep}px)`,
                  transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                  boxShadow: "0 8px 22px color-mix(in srgb, var(--sh) 18%, transparent)",
                }}
              >
                <span
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full"
                  style={{ backgroundColor: "var(--esp)" }}
                >
                  <span
                    className="h-3 w-3 rounded-full border-[3px]"
                    style={{ borderColor: "var(--gold)" }}
                  />
                </span>
                <span className="absolute -bottom-6 text-xs font-bold tracking-tight">
                  Pilih
                </span>
              </div>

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
                      transform: active ? "translateY(-22px) scale(0.88)" : "translateY(0) scale(1)",
                      transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    {cw.isNew && !active && (
                      <span
                        className="absolute -top-3.5 h-2.5 w-2.5 rounded-full ring-2 ring-white/80"
                        style={{ backgroundColor: "var(--burnt)" }}
                        title="Warna baru"
                      />
                    )}
                    <span
                      className="flex h-full w-full items-center justify-center rounded-full border-[4px] border-white p-2 transition-transform hover:scale-105"
                      style={{
                        backgroundColor: "var(--disc)",
                        boxShadow: active
                          ? "none"
                          : "0 6px 16px color-mix(in srgb, var(--sh) 16%, transparent)",
                      }}
                    >
                      <HeroSockPairSvg product={prod} size="thumb" />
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

        {/* BOTTOM BAR: Description + Free Shipping Bar + Console Key Actions (X / Y / B) */}
        <div className="relative z-20 mt-4 flex flex-wrap items-end justify-between gap-4">
          {/* 7. Description + X Size Guide */}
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-extrabold transition-transform group-hover:scale-110"
                style={{
                  color: "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                }}
              >
                X
              </span>
              <span>Fit &amp; Look Guide</span>
            </button>
          </div>

          {/* 8. Shipping Progress Bar */}
          <div className="hidden items-center gap-2.5 sm:flex">
            <HexBadge sizeClass="h-11 w-10">
              <IsometricCubeIcon />
            </HexBadge>
            <div
              className="relative h-9 w-[224px] rounded-full border-[3px] border-white p-0"
              style={{ backgroundColor: "color-mix(in srgb, var(--esp) 55%, #000000)" }}
            >
              <div
                className="relative h-full rounded-full transition-all duration-700"
                style={{
                  width: `${shippingPct}%`,
                  backgroundColor: "var(--esp)",
                }}
              >
                <span
                  className="absolute right-0 top-0 h-full w-4 rounded-r-full"
                  style={{ backgroundColor: "var(--tip)" }}
                />
              </div>
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-extrabold text-white drop-shadow-xs">
                {formatRp(shippingValue)} /{" "}
                <span className="ml-1" style={{ color: "var(--tip)" }}>
                  {formatRp(FREE_SHIPPING_TARGET)}
                </span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold">
              <Truck className="h-4 w-4" aria-hidden="true" />
              <span>{isFreeShipping ? "gratis ongkir aktif!" : "gratis ongkir"}</span>
            </div>
          </div>

          {/* 9. Y Wishlist + B Add to Bag */}
          <div className="flex items-center gap-4 md:gap-6">
            <button
              type="button"
              onClick={handleToggleWishlist}
              className="group inline-flex items-center gap-2 text-sm font-semibold md:text-base"
            >
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-extrabold transition-transform group-hover:scale-110"
                style={{
                  color: isWishlisted ? "var(--burnt)" : "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                }}
              >
                {isWishlisted ? <Heart className="h-4 w-4 fill-current" /> : "Y"}
              </span>
              <span className="hidden sm:inline">Wishlist</span>
            </button>

            <button
              type="button"
              onClick={handleAddToBag}
              className="group inline-flex items-center gap-2.5 text-sm font-semibold md:text-base"
            >
              <span
                ref={bagKeyRef}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-extrabold transition-transform group-hover:scale-110"
                style={{
                  color: "var(--keyInk)",
                  boxShadow: "0 3px 10px color-mix(in srgb, var(--sh) 14%, transparent)",
                  transform: bagSquish ? "scale(1.24, 0.82)" : undefined,
                }}
              >
                B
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
          <HeroSockPairSvg product={flyer.product} size="hero" />
        </div>
      )}
    </section>
  );
}
