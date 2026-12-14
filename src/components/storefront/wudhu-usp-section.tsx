"use client";

import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Gift,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { useState } from "react";

interface StepItem {
  num: string;
  title: string;
  desc: string;
  badge: string;
  photoSrc: string;
  photoAlt: string;
}

const WUDHU_STEPS: readonly StepItem[] = [
  {
    num: "01",
    title: "Buka Ujung Jari",
    desc: "Tarik perlahan bukaan khusus di bagian depan jari kaki.",
    badge: "3 detik",
    photoSrc: "/images/products/wdh-htm/hitam-bukaan-jari.webp",
    photoAlt: "Detail bukaan ujung jari Kaos Kaki Wudhu AGF Hitam",
  },
  {
    num: "02",
    title: "Gulung ke Atas",
    desc: "Lipat bagian telapak kaos kaki ke arah pergelangan kaki dengan mudah.",
    badge: "Tanpa lepas sepatu lama",
    photoSrc: "/images/products/wdh-htm/hitam-belakang.webp",
    photoAlt: "Konstruksi tumit dan betis elastis Kaos Kaki Wudhu AGF Hitam",
  },
  {
    num: "03",
    title: "Basuh & Pakai Kembali",
    desc: "Wudhu dengan sempurna, lalu kembalikan posisi kaos kaki seperti semula.",
    badge: "Rapat kembali",
    photoSrc: "/images/products/wdh-htm/hitam-samping.webp",
    photoAlt: "Tampilan rapi Kaos Kaki Wudhu AGF Hitam setelah dipakai kembali",
  },
];

interface HotspotItem {
  id: "karet" | "bahan" | "bukaan";
  num: string;
  title: string;
  desc: string;
  /** Posisi pin (%) pada kanvas anatomi */
  xPct: number;
  yPct: number;
}

const HOTSPOTS: readonly HotspotItem[] = [
  {
    id: "karet",
    num: "01",
    title: "Karet Atas Anti-Melorot",
    desc: "Nyaman di betis, menjaga posisi kaos kaki tetap rapi seharian tanpa meninggalkan bekas merah.",
    xPct: 54,
    yPct: 18,
  },
  {
    id: "bahan",
    num: "02",
    title: "Bahan Breathable & Tidak Menerawang",
    desc: "Rajutan katun padat yang menutup aurat dengan sempurna, adem, dan tetap menyerap keringat saat beraktivitas.",
    xPct: 50,
    yPct: 52,
  },
  {
    id: "bukaan",
    num: "03",
    title: "Bukaan Jari Presisi",
    desc: "Jahitan lipat ganda yang rapat saat dipakai berjalan dan tidak mudah terbuka sendiri, namun elastis saat ditarik untuk wudhu.",
    xPct: 24,
    yPct: 82,
  },
];

function StepIllustration({ step }: { step: StepItem }) {
  return (
    <div className="relative h-48 w-full overflow-hidden bg-[#f6f3ed]">
      <Image
        src={step.photoSrc}
        alt={step.photoAlt}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        className="object-contain p-3"
      />
    </div>
  );
}

export function WudhuUspSection({
  onSelectWudhuCatalog,
}: {
  onSelectWudhuCatalog: () => void;
}) {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [activeHotspotId, setActiveHotspotId] = useState<HotspotItem["id"]>("bukaan");

  const activeHotspot =
    HOTSPOTS.find((h) => h.id === activeHotspotId) ?? HOTSPOTS[2]!;

  return (
    <section id="keunggulan-wudhu" className="border-b border-[#e4e4e4] bg-[#faf8f4] py-16 md:py-24">
      <div className="mx-auto max-w-[1440px] space-y-16 px-4 md:px-8">
        {/* 1. HERO SECTION USP */}
        <div className="grid items-end gap-8 border-b border-[#e4e4e4] pb-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 bg-[#deeee5] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.17em] text-[#1d9567]">
              <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
              KEUNGGULAN KAOS KAKI WUDHU AGF
            </span>
            <h2 className="mt-4 text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#111111] sm:text-[60px] md:text-[76px]">
              WUDHU PRAKTIS TANPA RIBET{" "}
              <em className="sf-serif-italic">lepas kaos kaki.</em>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#66635d] md:text-lg">
              Didesain khusus dengan bukaan elastis di ujung jari untuk memudahkan membasuh kaki
              saat berwudhu di mana saja — tetap rapat saat melangkah, tetap adem seharian.
            </p>
          </div>
          <div className="flex lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={onSelectWudhuCatalog}
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 bg-[#bd3628] px-7 text-sm font-bold uppercase tracking-[0.05em] text-white transition-opacity hover:opacity-90 sm:w-auto"
            >
              <span>Pilih Warna Kaos Kaki Wudhu</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 2. INTERACTIVE 3-STEP VISUAL GUIDE */}
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                CARA PAKAI SAAT WUDHU
              </p>
              <h3 className="mt-1 text-3xl font-bold uppercase leading-none text-[#111111] md:text-4xl">
                3 LANGKAH MUDAH DI MANA SAJA
              </h3>
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#66635d]">
              Ketuk langkah untuk menyorot detail
            </p>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3 md:gap-6">
            {WUDHU_STEPS.map((st, idx) => {
              const active = activeStep === idx;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  aria-pressed={active}
                  className="flex flex-col border-2 bg-white text-left transition-all"
                  style={{
                    borderColor: active ? "#111111" : "#e4e4e4",
                    boxShadow: active ? "0 10px 24px rgba(17,17,17,0.08)" : "none",
                  }}
                >
                  <div className="border-b border-[#e4e4e4]">
                    <StepIllustration step={st} />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: active ? "#bd3628" : "#111111",
                            color: "#ffffff",
                          }}
                        >
                          {st.num}
                        </span>
                        <span className="bg-[#f6f3ed] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#66635d]">
                          {st.badge}
                        </span>
                      </div>
                      <h4 className="mt-4 text-2xl font-bold uppercase text-[#111111]">
                        {st.title}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#66635d]">{st.desc}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. INTERACTIVE HOTSPOT / ANATOMY KAOS KAKI WUDHU */}
        <div className="grid items-center gap-8 border border-[#e4e4e4] bg-white p-6 md:p-10 lg:grid-cols-12">
          {/* Interactive Visual with Hotspots */}
          <div className="relative mx-auto w-full max-w-[440px] bg-[#f6f3ed] p-6 lg:col-span-6">
            <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
              ANATOMI INTERAKTIF · KETUK TITIK FITUR
            </span>
            <div className="relative mt-2 aspect-[4/4] w-full overflow-hidden bg-white">
              <Image
                src={
                  activeHotspot.id === "bukaan"
                    ? "/images/products/wdh-htm/hitam-bukaan-jari.webp"
                    : "/images/products/wdh-htm/hitam-samping.webp"
                }
                alt={
                  activeHotspot.id === "bukaan"
                    ? "Detail bukaan jari presisi Kaos Kaki Wudhu AGF Hitam"
                    : "Anatomi fitur Kaos Kaki Wudhu AGF Hitam"
                }
                fill
                sizes="(max-width: 1024px) 100vw, 440px"
                className="object-contain p-4"
              />

              {/* Clickable / Hoverable Hotspot Pins */}
              {HOTSPOTS.map((hs) => {
                const isActive = hs.id === activeHotspot.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => setActiveHotspotId(hs.id)}
                    onMouseEnter={() => setActiveHotspotId(hs.id)}
                    aria-label={`Fitur ${hs.title}`}
                    aria-pressed={isActive}
                    className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110"
                    style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                  >
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold shadow-md"
                      style={{
                        backgroundColor: isActive ? "#bd3628" : "#111111",
                        color: "#ffffff",
                      }}
                    >
                      {hs.num}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hotspot Details Column */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                DETAIL KONSTRUKSI
              </p>
              <h3 className="mt-1 text-3xl font-bold uppercase leading-none text-[#111111] md:text-4xl">
                DIRANCANG UNTUK KENYAMANAN SEHARIAN
              </h3>
            </div>

            <div className="space-y-3">
              {HOTSPOTS.map((hs) => {
                const isActive = hs.id === activeHotspot.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => setActiveHotspotId(hs.id)}
                    className="flex w-full items-start gap-4 border-2 p-4 text-left transition-colors"
                    style={{
                      borderColor: isActive ? "#bd3628" : "#e4e4e4",
                      backgroundColor: isActive ? "#fff8f6" : "#ffffff",
                    }}
                  >
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
                      style={{
                        backgroundColor: isActive ? "#bd3628" : "#f6f3ed",
                        color: isActive ? "#ffffff" : "#111111",
                      }}
                    >
                      {hs.num}
                    </span>
                    <div>
                      <p className="text-lg font-bold text-[#111111]">{hs.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-[#66635d]">{hs.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. BANNER PROMO / PENAWARAN SPESIAL (NON-BUNDLE) */}
        <div className="grid gap-4 bg-[#111111] p-6 text-white md:grid-cols-3 md:p-8">
          {[
            {
              icon: Truck,
              title: "Gratis Ongkir",
              desc: "Otomatis aktif untuk total belanja mulai Rp100.000 ke seluruh Pulau Jawa.",
            },
            {
              icon: ShieldCheck,
              title: "Garansi Ganti Baru jika Melar",
              desc: "Karet atas tetap kencang & nyaman — ajukan penggantian mudah jika melar dalam 14 hari.",
            },
            {
              icon: Gift,
              title: "Gratis Pouch Travel",
              desc: "Bonus pouch penyimpanan praktis untuk pembelian pertama di website resmi AGF.",
            },
          ].map((promo) => {
            const Icon = promo.icon;
            return (
              <div key={promo.title} className="flex items-start gap-4 border border-white/15 p-4">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-[#bd3628] text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-base font-bold">
                    {promo.title}
                    <Sparkles className="h-3.5 w-3.5 text-[#f0b62b]" aria-hidden="true" />
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">{promo.desc}</p>
                </div>
              </div>
            );
          })}
          <div className="flex items-center gap-2 text-xs text-white/65 md:col-span-3">
            <CheckCircle2 className="h-4 w-4 text-[#1d9567]" aria-hidden="true" />
            <span>Seluruh kaos kaki diproduksi langsung di pabrik Aurora Cimahi dengan kontrol QC per batch.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
