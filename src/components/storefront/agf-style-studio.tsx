"use client";

import {
  Check,
  ChevronRight,
  Footprints,
  Heart,
  Layers,
  RotateCcw,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AgfCategoryBadge,
  AgfFilterChip,
  AgfPillButton,
} from "@/components/storefront/agf-ui-primitives";
import {
  STORE_PRODUCTS,
  type StoreCategory,
  type StoreProduct,
} from "@/modules/storefront/domain/catalog";
import {
  sfAddProduct,
  sfGetState,
  sfSubscribe,
  sfToast,
  sfToggleWishlist,
} from "@/shared/demo/storefront-store";

interface OutfitPiece {
  id: string;
  label: string;
  sub: string;
  swatch: string;
  mood: "kantor" | "kampus" | "kreatif" | "wudhu";
}

const BOTTOMS: readonly OutfitPiece[] = [
  { id: "chino-navy", label: "Celana Chino Navy", sub: "Smart casual kantor", swatch: "#1E293B", mood: "kantor" },
  { id: "denim-blue", label: "Selvedge Denim Biru", sub: "Harian kampus", swatch: "#2B4C7E", mood: "kampus" },
  { id: "trouser-black", label: "Celana Bahan Hitam", sub: "Monokrom pameran", swatch: "#111827", mood: "kreatif" },
  { id: "pleated-skirt", label: "Rok Lipit Modest", sub: "Nyaman & ramah wudhu", swatch: "#374151", mood: "wudhu" },
] as const;

const SHOES: readonly OutfitPiece[] = [
  { id: "loafer-brown", label: "Loafer Kulit Cokelat", sub: "Rapi formal-kasual", swatch: "#7C4A2D", mood: "kantor" },
  { id: "sneaker-white", label: "Sneakers Kanvas Putih", sub: "Ringan jalan jauh", swatch: "#F3F4F6", mood: "kampus" },
  { id: "derby-black", label: "Derby Kulit Hitam", sub: "Tegas & artistik", swatch: "#18181B", mood: "kreatif" },
  { id: "flat-neutral", label: "Flat / Loafer Hitam", sub: "Mudah lepas saat wudhu", swatch: "#27272A", mood: "wudhu" },
] as const;

interface MoodPreset {
  id: "kantor" | "kampus" | "kreatif" | "wudhu";
  title: string;
  sub: string;
  lookbookSrc: string;
  lookbookAlt: string;
  defaultSockId: string;
  defaultBottomId: string;
  defaultShoeId: string;
}

const MOOD_PRESETS: readonly MoodPreset[] = [
  {
    id: "kantor",
    title: "KANTOR",
    sub: "Smart Casual",
    lookbookSrc: "/images/editorial/ootd-kantor.webp",
    lookbookAlt: "Lookbook kantor celana navy dan loafer cokelat dengan kaos kaki AGF",
    defaultSockId: "A02",
    defaultBottomId: "chino-navy",
    defaultShoeId: "loafer-brown",
  },
  {
    id: "kampus",
    title: "KAMPUS",
    sub: "Denim & Sneakers",
    lookbookSrc: "/images/editorial/ootd-kampus.webp",
    lookbookAlt: "Lookbook kampus denim biru dan sneakers putih dengan kaos kaki AGF",
    defaultSockId: "A07",
    defaultBottomId: "denim-blue",
    defaultShoeId: "sneaker-white",
  },
  {
    id: "kreatif",
    title: "KREATIF",
    sub: "Monokrom",
    lookbookSrc: "/images/editorial/ootd-kreatif.webp",
    lookbookAlt: "Lookbook acara kreatif celana hitam dan sepatu derby dengan kaos kaki AGF",
    defaultSockId: "A06",
    defaultBottomId: "trouser-black",
    defaultShoeId: "derby-black",
  },
  {
    id: "wudhu",
    title: "WUDHU",
    sub: "Bukaan Jari",
    lookbookSrc: "/images/editorial/wanita.webp",
    lookbookAlt: "Lookbook wanita rok lipit dan kaos kaki wudhu sebetis AGF",
    defaultSockId: "A03",
    defaultBottomId: "pleated-skirt",
    defaultShoeId: "flat-neutral",
  },
] as const;

interface PinterestPin {
  id: string;
  title: string;
  caption: string;
  mood: "kantor" | "kampus" | "kreatif" | "wudhu";
  tag: string;
  image: string;
  aspect: string;
  sockId: string;
  bottomId: string;
  shoeId: string;
}

const PINTEREST_PINS: readonly PinterestPin[] = [
  {
    id: "pin-1",
    title: "Meeting Pagi · Loafer Cokelat & Garis Navy",
    caption: "Garis cokelat-navy menyambungkan celana chino dengan loafer kulit secara rapi.",
    mood: "kantor",
    tag: "Kantor",
    image: "/images/editorial/ootd-kantor.webp",
    aspect: "aspect-[3/4]",
    sockId: "A02",
    bottomId: "chino-navy",
    shoeId: "loafer-brown",
  },
  {
    id: "pin-2",
    title: "Modest Sebetis · Rok Lipit & Wudhu Hitam",
    caption: "Tinggi mid-calf aman menutup aurat saat duduk maupun berdiri, praktis saat wudhu.",
    mood: "wudhu",
    tag: "Wudhu",
    image: "/images/editorial/wanita.webp",
    aspect: "aspect-[4/5]",
    sockId: "A03",
    bottomId: "pleated-skirt",
    shoeId: "flat-neutral",
  },
  {
    id: "pin-3",
    title: "Kelas Pagi · Cuff Denim & Sneakers Putih",
    caption: "Lipat ujung denim sedikit untuk memamerkan pola geometris Jewel Navy.",
    mood: "kampus",
    tag: "Kampus",
    image: "/images/editorial/ootd-kampus.webp",
    aspect: "aspect-[3/4]",
    sockId: "A07",
    bottomId: "denim-blue",
    shoeId: "sneaker-white",
  },
  {
    id: "pin-4",
    title: "Pameran & Galeri · Aksen Grafis Monokrom",
    caption: "Outfit serba hitam jadi lebih berkarakter dengan motif Positiv hitam-putih.",
    mood: "kreatif",
    tag: "Kreatif",
    image: "/images/editorial/ootd-kreatif.webp",
    aspect: "aspect-[4/5]",
    sockId: "A06",
    bottomId: "trouser-black",
    shoeId: "derby-black",
  },
  {
    id: "pin-5",
    title: "Akhir Pekan · Khaki & Navy Playground",
    caption: "Satu titik warna merah bata & kuning bikin tampilan santai langsung hidup.",
    mood: "kampus",
    tag: "Santai",
    image: "/images/editorial/ootd-akhir-pekan.webp",
    aspect: "aspect-[3/4]",
    sockId: "A08",
    bottomId: "denim-blue",
    shoeId: "sneaker-white",
  },
  {
    id: "pin-6",
    title: "Mode Wudhu · Gulung Praktis Tanpa Lepas",
    caption: "Bukaan ujung jari mempermudah basuhan kaki hingga mata kaki di mana saja.",
    mood: "wudhu",
    tag: "Wudhu",
    image: "/images/editorial/step2.webp",
    aspect: "aspect-square",
    sockId: "A03",
    bottomId: "pleated-skirt",
    shoeId: "flat-neutral",
  },
  {
    id: "pin-7",
    title: "Clean Minimalist · Plain Rib Navy",
    caption: "Rajutan rib vertikal klasik yang selalu aman untuk sepatu kerja maupun kasual.",
    mood: "kantor",
    tag: "Kantor",
    image: "/images/products/prb-nvy/navy-samping.webp",
    aspect: "aspect-[4/5]",
    sockId: "A01",
    bottomId: "chino-navy",
    shoeId: "loafer-brown",
  },
  {
    id: "pin-8",
    title: "Street Pastel · Cotton Candy + Sneakers",
    caption: "Palet pastel lembut untuk gaya akhir pekan yang ceria dan ringan.",
    mood: "kreatif",
    tag: "Kreatif",
    image: "/images/products/csl-ctc/utama-samping.webp",
    aspect: "aspect-[4/5]",
    sockId: "A13",
    bottomId: "denim-blue",
    shoeId: "sneaker-white",
  },
] as const;

interface LookState {
  sockId: string;
  bottomId: string;
  shoeId: string;
  moodId: "kantor" | "kampus" | "kreatif" | "wudhu";
}

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

export function AgfStyleStudio() {
  const [look, setLook] = useState<LookState>({
    sockId: "A03",
    bottomId: "pleated-skirt",
    shoeId: "flat-neutral",
    moodId: "wudhu",
  });
  const [history, setHistory] = useState<LookState[]>([]);
  const [stageMode, setStageMode] = useState<"studio" | "lookbook">("studio");
  const [search, setSearch] = useState("");
  const [categoryTab, setCategoryTab] = useState<"semua" | StoreCategory | "disimpan">("semua");
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [savedPins, setSavedPins] = useState<Record<string, boolean>>({ "pin-2": true });
  const [pinFilter, setPinFilter] = useState<"semua" | "kantor" | "kampus" | "kreatif" | "wudhu">("semua");

  // Sweep reveal animation & drag-to-rotate turntable
  const [sweepKey, setSweepKey] = useState(0);
  const [rotY, setRotY] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const dragStartRot = useRef(0);
  const stylistStepRef = useRef(0);

  useEffect(() => {
    const sync = () => setWishlist(sfGetState().wishlist);
    sync();
    return sfSubscribe(sync);
  }, []);

  const currentSock: StoreProduct =
    STORE_PRODUCTS.find((p) => p.id === look.sockId) ?? STORE_PRODUCTS[0]!;
  const currentBottom = BOTTOMS.find((b) => b.id === look.bottomId) ?? BOTTOMS[0]!;
  const currentShoe = SHOES.find((s) => s.id === look.shoeId) ?? SHOES[0]!;
  const currentMood = MOOD_PRESETS.find((m) => m.id === look.moodId) ?? MOOD_PRESETS[0]!;

  function applyLook(next: Partial<LookState>, toastMsg?: string) {
    setHistory((prev) => [...prev.slice(-10), look]);
    setLook((prev) => ({ ...prev, ...next }));
    setSweepKey((k) => k + 1);
    if (toastMsg) sfToast(toastMsg);
  }

  function handleUndo() {
    if (!history.length) return;
    const prev = history[history.length - 1]!;
    setHistory((h) => h.slice(0, -1));
    setLook(prev);
    setSweepKey((k) => k + 1);
    sfToast("Kembali ke kombinasi sebelumnya.");
  }

  function cycleSock() {
    const idx = STORE_PRODUCTS.findIndex((p) => p.id === look.sockId);
    const next = STORE_PRODUCTS[(idx + 1) % STORE_PRODUCTS.length]!;
    applyLook({ sockId: next.id }, `Mencoba · ${next.nama}`);
  }

  function cycleBottom() {
    const idx = BOTTOMS.findIndex((b) => b.id === look.bottomId);
    const next = BOTTOMS[(idx + 1) % BOTTOMS.length]!;
    applyLook({ bottomId: next.id, moodId: next.mood }, `Bawahan · ${next.label}`);
  }

  function cycleShoe() {
    const idx = SHOES.findIndex((s) => s.id === look.shoeId);
    const next = SHOES[(idx + 1) % SHOES.length]!;
    applyLook({ shoeId: next.id, moodId: next.mood }, `Sepatu · ${next.label}`);
  }

  function runAgfStylist() {
    const curated: Array<LookState & { name: string }> = [
      { name: "Wudhu Modest Rapi", sockId: "A03", bottomId: "pleated-skirt", shoeId: "flat-neutral", moodId: "wudhu" },
      { name: "Smart Office Loafer", sockId: "A02", bottomId: "chino-navy", shoeId: "loafer-brown", moodId: "kantor" },
      { name: "Kampus Denim Santai", sockId: "A07", bottomId: "denim-blue", shoeId: "sneaker-white", moodId: "kampus" },
      { name: "Galeri Monokrom", sockId: "A06", bottomId: "trouser-black", shoeId: "derby-black", moodId: "kreatif" },
      { name: "Akhir Pekan Ceria", sockId: "A08", bottomId: "denim-blue", shoeId: "sneaker-white", moodId: "kampus" },
    ];
    const pick = curated[stylistStepRef.current % curated.length]!;
    stylistStepRef.current += 1;
    applyLook(
      {
        sockId: pick.sockId,
        bottomId: pick.bottomId,
        shoeId: pick.shoeId,
        moodId: pick.moodId,
      },
      `Stylist AGF · ${pick.name}`,
    );
  }

  // Filtered products in Left Shop Panel
  const shopProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STORE_PRODUCTS.filter((p) => {
      if (categoryTab === "disimpan" && !wishlist[p.id]) return false;
      if (categoryTab !== "semua" && categoryTab !== "disimpan" && p.kategori !== categoryTab) {
        return false;
      }
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.warna.toLowerCase().includes(q) ||
        p.subjudul.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [categoryTab, search, wishlist]);

  // Dynamic Style & Fit scores
  const matchScore = useMemo(() => {
    let score = 88;
    if (currentBottom.mood === currentShoe.mood) score += 6;
    if (currentSock.kategori === "wudhu" && look.moodId === "wudhu") score += 5;
    else if (currentSock.kategori === "polos" && look.moodId === "kantor") score += 5;
    else if (currentSock.kategori === "bermotif" && (look.moodId === "kampus" || look.moodId === "kreatif")) {
      score += 5;
    }
    return Math.min(99, score);
  }, [currentBottom.mood, currentShoe.mood, currentSock.kategori, look.moodId]);

  const wudhuScore = currentSock.kategori === "wudhu" ? 100 : 92;

  const recommendedSocks = useMemo(
    () => STORE_PRODUCTS.filter((p) => p.id !== currentSock.id).slice(0, 3),
    [currentSock.id],
  );

  const visiblePins = useMemo(
    () => (pinFilter === "semua" ? PINTEREST_PINS : PINTEREST_PINS.filter((p) => p.mood === pinFilter)),
    [pinFilter],
  );

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStartX.current = e.clientX;
    dragStartRot.current = rotY;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    const clamped = Math.max(-30, Math.min(30, dragStartRot.current + dx * 0.22));
    setRotY(clamped);
  }

  function handlePointerUp() {
    dragStartX.current = null;
    setRotY(0);
  }

  function tryPinInStudio(pin: PinterestPin) {
    applyLook(
      {
        sockId: pin.sockId,
        bottomId: pin.bottomId,
        shoeId: pin.shoeId,
        moodId: pin.mood,
      },
      `Memuat inspirasi · ${pin.title}`,
    );
    setStageMode("lookbook");
    const el = document.getElementById("agf-style-studio");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="space-y-16">
      {/* PART 1: 3-COLUMN "BUILD YOUR AGF LOOK" INTERACTIVE STUDIO (Maison Edit Architecture × AGF Style Guide) */}
      <section id="agf-style-studio" className="scroll-mt-24">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#111827]/12 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
              <p className="sf-mono text-[11px] font-semibold uppercase text-[#6B7280]">
                AGF Style Studio · Build Your Look
              </p>
            </div>
            <h1 className="mt-2 text-3xl font-bold text-[#111827] sm:text-4xl">
              Padu padan kaos kaki AGF secara langsung.
            </h1>
          </div>
          <p className="max-w-md text-sm text-[#4B5563]">
            Pilih artikel kaos kaki, bawahan, dan sepatu di sebelah kiri, putar panggung 360°,
            atau beralih ke mode Lookbook untuk melihat tampilannya saat dipakai.
          </p>
        </div>

        {/* 3-Column Grid: Shop Panel (left) | 360° Interactive Stage (centre) | Your Look & Style Fit (right) */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* LEFT COLUMN: SHOP & MIX PANEL */}
          <div className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_12px_30px_-22px_rgba(17,24,39,0.18)] lg:col-span-4 lg:max-h-[700px]">
            {/* Search Pill */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kaos kaki, warna, atau motif…"
                aria-label="Cari kaos kaki di Style Studio"
                className="h-11 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-4 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Category Tabs */}
            <div className="mt-3 flex items-center gap-4 overflow-x-auto border-b border-[#E5E7EB] pb-2 text-xs font-semibold">
              {(
                [
                  { id: "semua", label: "Semua" },
                  { id: "wudhu", label: "Wudhu" },
                  { id: "polos", label: "Polos" },
                  { id: "bermotif", label: "Bermotif" },
                  { id: "disimpan", label: "Disimpan" },
                ] as const
              ).map((tab) => {
                const active = categoryTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryTab(tab.id)}
                    className={`relative shrink-0 pb-1.5 transition-colors ${
                      active
                        ? "text-[#111827] after:absolute after:inset-x-0 after:-bottom-[9px] after:h-0.5 after:bg-[#111827]"
                        : "text-[#6B7280] hover:text-[#111827]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Shop Area */}
            <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
              {/* 4 Mood Tiles (inspired by Store Tiles) */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#111827]">Pilih Suasana</span>
                  <span className="text-[#6B7280]">4 gaya</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {MOOD_PRESETS.map((m) => {
                    const active = look.moodId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          applyLook(
                            {
                              moodId: m.id,
                              sockId: m.defaultSockId,
                              bottomId: m.defaultBottomId,
                              shoeId: m.defaultShoeId,
                            },
                            `Suasana · ${m.title}`,
                          )
                        }
                        className={`flex h-14 flex-col items-center justify-center rounded-xl border text-center transition-all duration-200 hover:-translate-y-0.5 ${
                          active
                            ? "border-[#111827] bg-[#111827] text-white"
                            : "border-[#E5E7EB] bg-[#F3F4F6] text-[#111827] hover:border-[#111827]/40 hover:bg-white"
                        }`}
                      >
                        <span className="text-[10px] font-bold tracking-[0.12em]">{m.title}</span>
                        <span
                          className={`mt-0.5 text-[9px] ${active ? "text-white/75" : "text-[#6B7280]"}`}
                        >
                          {m.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2-Column Product Try-On Grid */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#111827]">Kaos Kaki AGF</span>
                  <span className="tabular-nums text-[#6B7280]">{shopProducts.length} artikel</span>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-3">
                  {shopProducts.map((prod) => {
                    const wearing = look.sockId === prod.id;
                    const wished = Boolean(wishlist[prod.id]);
                    return (
                      <div
                        key={prod.id}
                        className={`group relative flex flex-col overflow-hidden rounded-xl border transition-all duration-200 ${
                          wearing
                            ? "border-[#0EA5E9] bg-[#F9FAFB] ring-1 ring-[#0EA5E9]"
                            : "border-[#E5E7EB] bg-white hover:border-[#111827]/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => applyLook({ sockId: prod.id }, `Mencoba · ${prod.nama}`)}
                          className="relative aspect-[5/4] w-full overflow-hidden bg-[#F3F4F6] text-left"
                        >
                          <Image
                            src={prod.images[0]!.src}
                            alt={prod.nama}
                            fill
                            loading="eager"
                            sizes="180px"
                            className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                          />
                          {wearing && (
                            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#111827] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-white">
                              DIPAKAI
                            </span>
                          )}
                          {!wearing && (
                            <span className="absolute bottom-1.5 right-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[9px] font-semibold text-[#111827] opacity-0 shadow-xs transition-opacity group-hover:opacity-100">
                              Coba
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => sfToggleWishlist(prod.id)}
                          aria-label={`Simpan ${prod.nama}`}
                          className={`absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                            wished
                              ? "border-[#C026D3] bg-[#C026D3] text-white"
                              : "border-[#E5E7EB] bg-white/90 text-[#111827] hover:text-[#C026D3]"
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${wished ? "fill-current" : ""}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => applyLook({ sockId: prod.id }, `Mencoba · ${prod.nama}`)}
                          className="p-2.5 text-left"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                            {prod.kategori}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs font-bold text-[#111827]">
                            {prod.nama}
                          </p>
                          <p className="mt-0.5 text-xs font-semibold tabular-nums text-[#374151]">
                            {formatRp(prod.harga)}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* CENTRE COLUMN: INTERACTIVE 360° TURNTABLE & LOOKBOOK STAGE */}
          <div className="sf-frame relative flex min-h-[540px] flex-col items-center justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] p-5 lg:col-span-5 lg:min-h-[700px]">
            {/* Top Bar: Mode Toggle (3D Studio / Lookbook) */}
            <div className="relative z-20 flex w-full items-center justify-between gap-2">
              <AgfCategoryBadge category={currentSock.kategori} />
              <div className="inline-flex rounded-full border border-[#E5E7EB] bg-white p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setStageMode("studio")}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    stageMode === "studio"
                      ? "bg-[#111827] text-white"
                      : "text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  360° Studio
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode("lookbook")}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    stageMode === "lookbook"
                      ? "bg-[#0EA5E9] text-white"
                      : "text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  Lookbook
                </button>
              </div>
            </div>

            {/* Floating Left Icon Rail (Undo, All Size, Sock, Bottom, Shoe, AI Stylist) */}
            <div className="absolute left-3.5 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                title="Batalkan perubahan terakhir"
                aria-label="Batalkan perubahan terakhir"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] shadow-xs transition-transform hover:scale-105 disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  sfToast("All Size EU 36–44 · Elastis menyesuaikan kaki wanita & pria.")
                }
                title="Profil Ukuran All Size"
                aria-label="Info ukuran All Size"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] shadow-xs transition-transform hover:scale-105"
              >
                <Ruler className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cycleSock}
                title={`Ganti Kaos Kaki · ${currentSock.nama}`}
                aria-label="Ganti Kaos Kaki AGF"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#0EA5E9] bg-[#0EA5E9] text-white shadow-xs transition-transform hover:scale-105"
              >
                <Tag className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cycleBottom}
                title={`Ganti Bawahan · ${currentBottom.label}`}
                aria-label="Ganti Bawahan"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] shadow-xs transition-transform hover:scale-105"
              >
                <Layers className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cycleShoe}
                title={`Ganti Sepatu · ${currentShoe.label}`}
                aria-label="Ganti Sepatu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] shadow-xs transition-transform hover:scale-105"
              >
                <Footprints className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={runAgfStylist}
                title="Stylist AGF · Racik Look Otomatis"
                aria-label="Stylist AGF racik look otomatis"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#111827] bg-[#111827] text-white shadow-xs transition-transform hover:scale-105 hover:bg-[#C026D3] hover:border-[#C026D3]"
              >
                <Sparkles className="h-4 w-4" />
              </button>
            </div>

            {/* Floating Right Worn Strip */}
            <div className="absolute right-3.5 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-white/95 p-1.5 shadow-sm backdrop-blur-xs sm:flex">
              <button
                type="button"
                onClick={cycleSock}
                title={`Kaos kaki: ${currentSock.nama}`}
                className="relative h-12 w-12 overflow-hidden rounded-lg border border-[#0EA5E9] bg-[#F3F4F6]"
              >
                <Image
                  src={currentSock.images[0]!.src}
                  alt={currentSock.nama}
                  fill
                  loading="eager"
                  sizes="48px"
                  className="object-contain p-1"
                />
              </button>
              <button
                type="button"
                onClick={cycleBottom}
                title={`Bawahan: ${currentBottom.label}`}
                className="flex h-12 w-12 flex-col items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-1 text-center hover:border-[#111827]"
              >
                <span
                  className="h-4 w-4 rounded-full border border-black/10"
                  style={{ backgroundColor: currentBottom.swatch }}
                />
                <span className="mt-0.5 text-[8px] font-bold text-[#374151]">BAWAH</span>
              </button>
              <button
                type="button"
                onClick={cycleShoe}
                title={`Sepatu: ${currentShoe.label}`}
                className="flex h-12 w-12 flex-col items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-1 text-center hover:border-[#111827]"
              >
                <span
                  className="h-4 w-4 rounded-full border border-black/15"
                  style={{ backgroundColor: currentShoe.swatch }}
                />
                <span className="mt-0.5 text-[8px] font-bold text-[#374151]">SEPATU</span>
              </button>
            </div>

            {/* MAIN STAGE CONTENT */}
            {stageMode === "studio" ? (
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative my-4 flex w-full flex-1 cursor-grab flex-col items-center justify-center select-none active:cursor-grabbing"
                style={{ perspective: "1200px", touchAction: "pan-y" }}
              >
                {/* Sweep glint overlay triggered whenever outfit changes */}
                <div
                  key={`sweep-${sweepKey}`}
                  aria-hidden="true"
                  className="sf-sheen-overlay sf-sheen-active z-20"
                />

                {/* Interactive 3D Rotating Sock + Outfit Palette Cards */}
                <div
                  className="relative flex h-[320px] w-[260px] items-center justify-center transition-transform duration-300 ease-out sm:h-[370px] sm:w-[300px]"
                  style={{ transform: `rotateY(${rotY}deg)` }}
                >
                  {STORE_PRODUCTS.map((prod) => {
                    const isActive = prod.id === currentSock.id;
                    return (
                      <div
                        key={prod.id}
                        aria-hidden={!isActive}
                        className={`absolute inset-0 transition-all duration-400 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                          isActive
                            ? "z-10 scale-100 opacity-100"
                            : "pointer-events-none z-0 scale-95 opacity-0"
                        }`}
                      >
                        <Image
                          src={prod.heroCutoutSrc ?? prod.images[0]!.src}
                          alt={prod.nama}
                          fill
                          loading="eager"
                          sizes="300px"
                          className="object-contain drop-shadow-[0_26px_30px_rgba(17,24,39,0.2)]"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* White 360° Turntable Platform (Maison Edit inspiration in AGF neutral palette) */}
                <div className="relative -mt-4 flex flex-col items-center">
                  <div className="relative h-14 w-64 sm:w-72">
                    <div className="absolute inset-x-2 bottom-0 h-10 rounded-[100%] bg-[#E5E7EB]" />
                    <div className="absolute inset-x-0 top-0 h-11 rounded-[100%] border border-[#E5E7EB] bg-gradient-to-b from-white to-[#F3F4F6] shadow-xs" />
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 280 44"
                      className="pointer-events-none absolute inset-0 h-11 w-full"
                    >
                      <ellipse
                        cx="140"
                        cy="22"
                        rx="116"
                        ry="14"
                        fill="none"
                        stroke="#0EA5E9"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                        strokeDasharray="4 6"
                      />
                    </svg>
                    <span className="absolute inset-x-0 bottom-2 text-center text-[10px] font-semibold tracking-[0.16em] text-[#6B7280]">
                      ⟲ 360° GESER ⟳
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* LOOKBOOK PREVIEW MODE (AR-style live editorial frame) */
              <div className="relative my-4 flex w-full flex-1 items-center justify-center px-10">
                <div className="relative aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-2xl border border-[#111827]/15 bg-[#111827] shadow-lg">
                  <Image
                    src={currentMood.lookbookSrc}
                    alt={currentMood.lookbookAlt}
                    fill
                    loading="eager"
                    sizes="340px"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(17,24,39,0.75) 0%, transparent 45%)",
                    }}
                  />
                  {/* Corner Viewfinder Brackets */}
                  <span className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-white/85" />
                  <span className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-white/85" />
                  <span className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-white/85" />
                  <span className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-white/85" />

                  <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-xs text-white">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111827]/80 px-3 py-1 font-semibold backdrop-blur-xs">
                      <span className="sf-live-dot" aria-hidden="true" />
                      Lookbook · {currentMood.title}
                    </span>
                    <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-[#111827]">
                      All Size
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Active Mix Summary Bar */}
            <div className="relative z-20 flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#111827]/10 pt-3 text-xs">
              <span className="font-semibold text-[#111827]">
                {currentSock.nama} · <span className="text-[#4B5563]">{currentBottom.label}</span>{" "}
                + <span className="text-[#4B5563]">{currentShoe.label}</span>
              </span>
              <span className="text-[#6B7280]">All Size EU 36–44</span>
            </div>
          </div>

          {/* RIGHT COLUMN: YOUR LOOK + STYLE & FIT + RECOMMENDED */}
          <div className="flex flex-col gap-5 lg:col-span-3">
            {/* YOUR LOOK Panel */}
            <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_12px_30px_-22px_rgba(17,24,39,0.18)]">
              <div>
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                  <p className="sf-mono text-[11px] font-bold uppercase text-[#111827]">
                    LOOK KAMU
                  </p>
                  <p className="text-base font-bold tabular-nums text-[#111827]">
                    {formatRp(currentSock.harga)}
                  </p>
                </div>

                {/* 3 Interactive Look Rows */}
                <div className="mt-3 divide-y divide-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={cycleSock}
                    className="group flex w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]">
                      <Image
                        src={currentSock.images[0]!.src}
                        alt={currentSock.nama}
                        fill
                        loading="eager"
                        sizes="48px"
                        className="object-contain p-1"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#0EA5E9]">
                        KAOS KAKI AGF
                      </span>
                      <span className="block truncate text-xs font-bold text-[#111827]">
                        {currentSock.nama}
                      </span>
                      <span className="block text-xs font-semibold tabular-nums text-[#4B5563]">
                        {formatRp(currentSock.harga)}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#6B7280] transition-transform group-hover:translate-x-0.5" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleBottom}
                    className="group flex w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB]"
                      style={{ backgroundColor: currentBottom.swatch }}
                    >
                      <Layers className="h-4 w-4 text-white/90" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                        BAWAHAN
                      </span>
                      <span className="block truncate text-xs font-bold text-[#111827]">
                        {currentBottom.label}
                      </span>
                      <span className="block truncate text-[11px] text-[#6B7280]">
                        {currentBottom.sub}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#6B7280] transition-transform group-hover:translate-x-0.5" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleShoe}
                    className="group flex w-full items-center gap-3 py-2.5 text-left"
                  >
                    <span
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB]"
                      style={{ backgroundColor: currentShoe.swatch }}
                    >
                      <Footprints
                        className={`h-4 w-4 ${currentShoe.swatch === "#F3F4F6" ? "text-[#111827]" : "text-white/90"}`}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                        SEPATU
                      </span>
                      <span className="block truncate text-xs font-bold text-[#111827]">
                        {currentShoe.label}
                      </span>
                      <span className="block truncate text-[11px] text-[#6B7280]">
                        {currentShoe.sub}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#6B7280] transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>

                {/* STYLE & FIT Check Rows */}
                <div className="mt-4 space-y-2.5 border-t border-[#E5E7EB] pt-4">
                  <p className="sf-mono text-[10px] font-bold uppercase text-[#6B7280]">
                    GAYA &amp; FIT
                  </p>
                  {[
                    { label: "Pas di ukuran All Size", score: 100 },
                    { label: "Serasi dengan outfit", score: matchScore },
                    { label: "Nyaman harian & wudhu", score: wudhuScore },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-[#374151]">
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#111827] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        <span>{row.label}</span>
                      </span>
                      <strong className="tabular-nums text-[#111827]">{row.score}%</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <AgfPillButton
                  variant="primary"
                  onClick={() => sfAddProduct(currentSock, 1)}
                  className="w-full"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Belanja Look Ini</span>
                </AgfPillButton>
              </div>
            </div>

            {/* Recommended For You Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_12px_30px_-22px_rgba(17,24,39,0.16)]">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <Sparkles className="h-3.5 w-3.5 text-[#0EA5E9]" aria-hidden="true" />
                <span>Rekomendasi untukmu</span>
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {recommendedSocks.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => applyLook({ sockId: rec.id }, `Mencoba · ${rec.nama}`)}
                    className="group text-left"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]">
                      <Image
                        src={rec.images[0]!.src}
                        alt={rec.nama}
                        fill
                        loading="eager"
                        sizes="90px"
                        className="object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="mt-1 line-clamp-1 text-[10px] font-bold text-[#111827]">
                      {rec.nama}
                    </p>
                    <p className="text-[10px] tabular-nums text-[#6B7280]">{formatRp(rec.harga)}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART 2: PINTEREST-STYLE MASONRY MIX & MATCH INSPO BOARD */}
      <section className="border-t border-[#111827]/12 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-[#C026D3]" aria-hidden="true" />
              <p className="sf-mono text-[11px] font-semibold uppercase text-[#6B7280]">
                Papan Inspirasi Mix &amp; Match
              </p>
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#111827] sm:text-3xl">
              Inspirasi gaya kaos kaki AGF.
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "semua", label: "Semua Inspo" },
                { id: "kantor", label: "Kantor" },
                { id: "kampus", label: "Kampus" },
                { id: "kreatif", label: "Kreatif" },
                { id: "wudhu", label: "Wudhu" },
              ] as const
            ).map((f) => (
              <AgfFilterChip
                key={f.id}
                label={f.label}
                selected={pinFilter === f.id}
                accent="ink"
                onClick={() => setPinFilter(f.id)}
              />
            ))}
          </div>
        </div>

        {/* True Pinterest Masonry Columns */}
        <div className="mt-8 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3 xl:columns-4">
          {visiblePins.map((pin) => {
            const isSaved = Boolean(savedPins[pin.id]);
            const prod = STORE_PRODUCTS.find((p) => p.id === pin.sockId);
            return (
              <article
                key={pin.id}
                className="group break-inside-avoid overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#0EA5E9]/50 hover:shadow-[0_18px_36px_-24px_rgba(17,24,39,0.22)]"
              >
                <div className={`relative w-full overflow-hidden bg-[#F3F4F6] ${pin.aspect}`}>
                  <Image
                    src={pin.image}
                    alt={pin.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#111827] shadow-2xs">
                    {pin.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSavedPins((prev) => ({ ...prev, [pin.id]: !prev[pin.id] }));
                      sfToast(isSaved ? "Pin dihapus dari simpanan." : "Inspirasi disimpan.");
                    }}
                    aria-label={isSaved ? "Hapus pin" : "Simpan inspirasi"}
                    className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                      isSaved
                        ? "border-[#C026D3] bg-[#C026D3] text-white"
                        : "border-[#E5E7EB] bg-white/92 text-[#111827] hover:text-[#C026D3]"
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                  </button>
                </div>

                <div className="p-4">
                  <h3 className="text-sm font-bold leading-snug text-[#111827]">{pin.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">{pin.caption}</p>
                  {prod && (
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3">
                      <span className="text-xs font-semibold text-[#111827]">{prod.nama}</span>
                      <button
                        type="button"
                        onClick={() => tryPinInStudio(pin)}
                        className="rounded-full bg-[#111827] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0EA5E9]"
                      >
                        Coba di Studio ↑
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
