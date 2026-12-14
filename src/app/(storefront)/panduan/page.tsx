"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SockVisual } from "@/components/storefront/sock-visual";
import { STORE_PRODUCTS } from "@/modules/storefront/domain/catalog";
import { sfAddProduct } from "@/shared/demo/storefront-store";

const EU_SIZES = [
  { eu: 36, cm: "23.0 cm", fit: "Nyaman agak longgar di ujung jari, tumit tetap mengikuti bentuk kaki." },
  { eu: 37, cm: "23.5 cm", fit: "Fit pas dengan sedikit ruang ekstra di telapak depan." },
  { eu: 38, cm: "24.0 cm", fit: "Fit ideal untuk pemakaian harian maupun sepatu kanvas." },
  { eu: 39, cm: "24.5 cm", fit: "Titik tengah ukuran AGF — rajutan mengikuti lengkung kaki dengan rata." },
  { eu: 40, cm: "25.0 cm", fit: "Titik tengah ukuran AGF — elastisitas nyaman tanpa menekan mata kaki." },
  { eu: 41, cm: "25.5 cm", fit: "Fit pas & rapi untuk sneakers, loafer, dan sepatu kerja." },
  { eu: 42, cm: "26.0 cm", fit: "Fit pas dan sedikit tertarik di bagian punggung kaki; tetap nyaman seharian." },
  { eu: 43, cm: "26.5 cm", fit: "Fit snug/ketat di ujung jari; disarankan memilih seri rib atau polos elastis." },
  { eu: 44, cm: "27.0 cm", fit: "Batas atas rentang satu ukuran AGF — elastisitas maksimal di tumit dan betis." },
] as const;

export default function PanduanPage() {
  const [selectedEu, setSelectedEu] = useState<number>(39);
  const current = EU_SIZES.find((s) => s.eu === selectedEu) ?? EU_SIZES[3]!;
  const wudhuProd = STORE_PRODUCTS.find((p) => p.id === "A03")!;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#66635d] hover:text-[#111111]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke beranda
      </Link>

      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
        PANDUAN UKURAN &amp; MODEL
      </p>
      <h1 className="mt-2 text-[48px] font-bold uppercase leading-[0.88] tracking-[-0.03em] sm:text-[64px] md:text-[84px]">
        UKUR DULU, PAKAI <em className="sf-serif-italic">dengan tenang.</em>
      </h1>

      {/* 3-step measurement + diagram */}
      <section className="mt-10 grid gap-8 border-y border-[#e4e4e4] py-10 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center bg-[#e9e2d5] p-8 lg:col-span-5">
          <svg
            viewBox="0 0 260 150"
            className="w-full max-w-[260px]"
            role="img"
            aria-label="Diagram pengukuran tumit ke jari terpanjang"
          >
            <path
              d="M35 95 C45 60 120 45 205 58 C230 62 238 82 222 98 C195 112 95 118 45 108 Z"
              fill="#ffffff"
              stroke="#111111"
              strokeWidth="2"
            />
            <line x1="35" y1="130" x2="232" y2="130" stroke="#bd3628" strokeWidth="2" />
            <line x1="35" y1="120" x2="35" y2="140" stroke="#bd3628" strokeWidth="2" />
            <line x1="232" y1="120" x2="232" y2="140" stroke="#bd3628" strokeWidth="2" />
            <text x="134" y="146" textAnchor="middle" fontSize="11" fontWeight="700" fill="#111111">
              TUMIT ↔ JARI TERPANJANG
            </text>
          </svg>
        </div>

        <div className="flex flex-col justify-between gap-6 lg:col-span-7">
          <ol className="space-y-4">
            {[
              "Berdiri tegak di atas kertas putih dengan tumit menempel ke dinding.",
              "Tandai ujung jari kaki paling panjang menggunakan pensil secara tegak lurus.",
              "Ukur jarak dari dinding ke tanda pensil dalam sentimeter, lalu pilih ukuran EU di bawah.",
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-4">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-xs font-bold text-white">
                  {i + 1}
                </span>
                <p className="pt-1 text-base text-[#111111]">{step}</p>
              </li>
            ))}
          </ol>

          <div className="border-l-4 border-[#f0b62b] bg-[#fff7d6] p-4 text-sm text-[#111111]">
            <strong>Catatan ukuran AGF:</strong> Seluruh artikel katalog dijual dalam{" "}
            <strong>satu ukuran all-size</strong> (rentang EU 36–44) tanpa perlu memilih varian
            ukuran saat checkout.
          </div>
        </div>
      </section>

      {/* Interactive EU 36-44 Grid */}
      <section className="py-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
          SIMULATOR FIT KAKI
        </p>
        <h2 className="mt-2 text-4xl font-bold uppercase leading-none">
          PILIH UKURAN SEPATUMU (EU)
        </h2>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-9 lg:col-span-7 lg:grid-cols-3">
            {EU_SIZES.map((item) => {
              const active = item.eu === selectedEu;
              return (
                <button
                  key={item.eu}
                  type="button"
                  onClick={() => setSelectedEu(item.eu)}
                  className="flex h-16 flex-col items-center justify-center border border-[#111111] font-bold transition-colors"
                  style={{
                    backgroundColor: active ? "#111111" : "#ffffff",
                    color: active ? "#ffffff" : "#111111",
                  }}
                >
                  <span className="text-xl">{item.eu}</span>
                  <span className="text-[11px] opacity-75">{item.cm}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col justify-between border border-[#111111] bg-[#f6f3ed] p-6 lg:col-span-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                PEMBACAAN FIT · EU {current.eu} ({current.cm})
              </p>
              <p className="mt-2 text-7xl font-bold leading-none text-[#111111]">
                {current.eu}
              </p>
              <p className="mt-4 text-base text-[#111111]">{current.fit}</p>
            </div>
            <Link
              href="/#koleksi"
              className="mt-6 inline-flex h-[50px] items-center justify-center gap-2 bg-[#bd3628] px-5 text-sm font-bold uppercase tracking-[0.04em] text-white"
            >
              <span>Pilih kaos kaki sekarang</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Model Highlight: A03 Wudhu */}
      <section className="border-t border-[#e4e4e4] pt-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
          MODEL DALAM DATA AWAL
        </p>
        <div className="mt-4 grid gap-6 bg-[#e9e2d5] p-6 md:grid-cols-12 md:p-8">
          <div className="aspect-[4/5] max-w-[260px] bg-white md:col-span-4">
            <SockVisual product={wudhuProd} />
          </div>
          <div className="flex flex-col justify-between md:col-span-8">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                {wudhuProd.id} · {wudhuProd.sku}
              </span>
              <h3 className="mt-1 text-4xl font-bold uppercase text-[#111111]">
                {wudhuProd.nama}
              </h3>
              <p className="mt-3 max-w-xl text-base text-[#111111]">{wudhuProd.deskripsi}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => sfAddProduct(wudhuProd, 1)}
                className="inline-flex h-[50px] items-center justify-center bg-[#bd3628] px-6 text-sm font-bold uppercase tracking-[0.04em] text-white"
              >
                Tambah ke keranjang · Rp{new Intl.NumberFormat("id-ID").format(wudhuProd.harga)}
              </button>
              <Link
                href="/#koleksi"
                className="inline-flex h-[50px] items-center justify-center border border-[#111111] bg-white px-6 text-sm font-bold uppercase tracking-[0.04em] text-[#111111]"
              >
                Lihat koleksi lain
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
