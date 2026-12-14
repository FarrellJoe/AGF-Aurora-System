"use client";

import { ArrowRight, Minus, Plus, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AgfHeroSelector } from "@/components/storefront/agf-hero-selector";
import { SockVisual } from "@/components/storefront/sock-visual";
import { WudhuUspSection } from "@/components/storefront/wudhu-usp-section";
import {
  OOTD_MOODS,
  STORE_PRODUCTS,
  filterProducts,
  type StoreCategory,
  type StoreProduct,
} from "@/modules/storefront/domain/catalog";
import { sfAddProduct, sfOpenFitGuide } from "@/shared/demo/storefront-store";

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

export default function StorefrontHomePage() {
  const [activeMoodId, setActiveMoodId] = useState<(typeof OOTD_MOODS)[number]["id"]>("kantor");
  const [kategori, setKategori] = useState<"semua" | StoreCategory>("semua");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  // Product Detail Modal
  const [detailProduct, setDetailProduct] = useState<StoreProduct | null>(null);
  const [detailImageIdx, setDetailImageIdx] = useState(0);
  const [detailQty, setDetailQty] = useState(1);

  const activeMood = useMemo(
    () => OOTD_MOODS.find((m) => m.id === activeMoodId) ?? OOTD_MOODS[0]!,
    [activeMoodId],
  );

  const filteredProducts = useMemo(
    () => filterProducts(STORE_PRODUCTS, kategori, query),
    [kategori, query],
  );

  const visibleProducts = showAll ? filteredProducts : filteredProducts.slice(0, 12);

  function openDetail(product: StoreProduct) {
    setDetailProduct(product);
    setDetailImageIdx(0);
    setDetailQty(1);
  }

  function handleSelectWudhuCatalog() {
    setKategori("wudhu");
    setQuery("");
    const el = document.getElementById("koleksi");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div>
      {/* 1. HERO COLOURWAY SELECTOR (12 Warna Kaos Kaki AGF · Console-Game UI) */}
      <AgfHeroSelector onOpenDetail={openDetail} />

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
              className="relative flex min-h-[380px] flex-col justify-between overflow-hidden p-6 text-white lg:col-span-5 lg:min-h-[500px]"
              style={{ backgroundColor: activeMood.bgTone }}
            >
              {activeMood.lookbookSrc ? (
                <>
                  <Image
                    src={activeMood.lookbookSrc}
                    alt={activeMood.lookbookAlt ?? `Referensi styling ${activeMood.tabLabel}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25"
                    aria-hidden="true"
                  />
                </>
              ) : null}

              <span className="relative z-10 inline-flex w-fit bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.17em] text-[#111111]">
                Referensi styling
              </span>

              {!activeMood.lookbookSrc ? (
                <div className="relative z-10 my-8 flex items-center justify-center gap-4">
                  {activeMood.rekomendasi.map((r) => {
                    const prod = STORE_PRODUCTS.find((p) => p.id === r.productId)!;
                    return (
                      <div key={prod.id} className="h-44 w-36 border border-white/25 bg-white">
                        <SockVisual product={prod} compact />
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <div className="relative z-10">
                <p className="text-xs uppercase tracking-[0.17em] text-white/80">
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

      {/* 4. KEUNGGULAN & CARA KERJA KAOS KAKI WUDHU (PENGGANTI BUNDLE) */}
      <WudhuUspSection onSelectWudhuCatalog={handleSelectWudhuCatalog} />

      {/* 5. FIT & LOOK GUIDE CALLOUT (ALL SIZE — TANPA TABEL UKURAN) */}
      <section className="border-b border-[#e4e4e4] py-16 md:py-20">
        <div className="mx-auto max-w-[1440px] px-4 md:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            FIT &amp; LOOK GUIDE · ALL SIZE
          </p>
          <h2 className="mt-2 max-w-4xl text-[42px] font-bold uppercase leading-[0.9] tracking-[-0.03em] sm:text-[56px] md:text-[72px]">
            SATU UKURAN UNTUK SEMUA. LIHAT TAMPILANNYA DI MODEL.
          </h2>
          <p className="mt-3 max-w-2xl text-base text-[#66635d]">
            Rajutan elastis yang menyesuaikan bentuk kaki wanita maupun pria dengan nyaman,
            dilengkapi mode wudhu praktis.
          </p>
          <button
            type="button"
            onClick={() => sfOpenFitGuide()}
            className="mt-8 inline-flex h-[54px] w-full items-center justify-center bg-[#111111] px-6 text-sm font-bold uppercase tracking-[0.06em] text-white hover:bg-[#bd3628] sm:w-auto sm:min-w-[260px]"
          >
            Buka Fit &amp; Look Guide
          </button>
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
                <SockVisual
                  product={detailProduct}
                  imageIndex={detailImageIdx}
                  sizes="(max-width: 768px) 92vw, 380px"
                />
              </div>

              {detailProduct.images.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {detailProduct.images.map((img, idx) => {
                    const active = idx === detailImageIdx;
                    return (
                      <button
                        key={img.src}
                        type="button"
                        onClick={() => setDetailImageIdx(idx)}
                        aria-pressed={active}
                        className="border-2 px-3 py-1.5 text-xs font-bold transition-colors"
                        style={{
                          borderColor: active ? "#111111" : "#c9c3b7",
                          backgroundColor: active ? "#111111" : "#ffffff",
                          color: active ? "#ffffff" : "#111111",
                        }}
                      >
                        {img.sudut}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="mt-3 text-xs text-[#66635d]">
                Foto studio fisik AGF · {detailProduct.images.length} sudut tersedia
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

                <button
                  type="button"
                  onClick={() => {
                    setDetailProduct(null);
                    sfOpenFitGuide();
                  }}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#bd3628] hover:underline"
                >
                  <span>Lihat Fit &amp; Look Guide (All Size)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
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
