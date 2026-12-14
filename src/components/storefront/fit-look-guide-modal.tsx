"use client";

import Image from "next/image";
import { CheckCircle2, Droplets, Maximize2, Wind, X } from "lucide-react";
import { useEffect, useState } from "react";

type PerspectiveTab = "wanita" | "pria" | "wudhu";

const PERSPECTIVES: Record<
  PerspectiveTab,
  {
    tabLabel: string;
    caption: string;
    heightLabel: string;
    heightSub: string;
    photoSrc: string;
    photoAlt: string;
    photoFit: "cover" | "contain";
    badgeText: string;
  }
> = {
  wanita: {
    tabLabel: "Tampilan Dipakai (Wanita)",
    caption: "Tinggi sebetis (Mid-Calf) yang mengikuti kontur betis dengan rapi tanpa terasa ketat.",
    heightLabel: "Sebetis / Mid-Calf",
    heightSub: "Aman menutup aurat saat duduk maupun berdiri",
    photoSrc: "/images/products/wdh-htm/hitam-samping.webp",
    photoAlt: "Kaos Kaki Wudhu AGF Hitam, tinggi sebetis (Mid-Calf)",
    photoFit: "contain",
    badgeText: "SEBETIS · MID-CALF",
  },
  pria: {
    tabLabel: "Tampilan Dipakai (Pria)",
    caption: "Rajutan elastis yang menyesuaikan bentuk kaki lebih lebar dengan tetap nyaman di sepatu kerja atau sneakers.",
    heightLabel: "Sebetis / Mid-Calf",
    heightSub: "Tetap rapi dan tidak melorot saat berjalan jauh",
    photoSrc: "/images/editorial/ootd-kantor.webp",
    photoAlt: "Tampilan kaos kaki AGF dipakai pria dengan celana bahan dan sepatu loafer",
    photoFit: "cover",
    badgeText: "ALL SIZE · FIT PRIA",
  },
  wudhu: {
    tabLabel: "Mode Wudhu (Saat Digulung)",
    caption: "Ujung jari dibuka dan telapak digulung ke pergelangan — seluruh bagian wajib wudhu terbuka bersih.",
    heightLabel: "Bukaan Jari Presisi",
    heightSub: "Praktis membasuh kaki hingga mata kaki tanpa lepas penuh",
    photoSrc: "/images/products/wdh-htm/hitam-bukaan-jari.webp",
    photoAlt: "Detail bukaan jari Kaos Kaki Wudhu AGF Hitam untuk berwudhu",
    photoFit: "contain",
    badgeText: "MODE WUDHU · BUKAAN JARI",
  },
};

function ModelPerspectiveVisual({
  photoSrc,
  photoAlt,
  photoFit,
  badgeText,
}: {
  photoSrc: string;
  photoAlt: string;
  photoFit: "cover" | "contain";
  badgeText: string;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <Image
        src={photoSrc}
        alt={photoAlt}
        fill
        sizes="(max-width: 768px) 100vw, 440px"
        className={photoFit === "cover" ? "object-cover" : "object-contain p-4"}
      />
      <span className="absolute bottom-3 left-3 bg-[#111111]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-xs">
        {badgeText}
      </span>
    </div>
  );
}

export function FitLookGuideContent({ onClose }: { onClose?: () => void }) {
  const [activeTab, setActiveTab] = useState<PerspectiveTab>("wanita");
  const current = PERSPECTIVES[activeTab];

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#e4e4e4] p-5 md:p-6">
        <div>
          <span className="inline-flex bg-[#f6f3ed] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
            FIT &amp; LOOK GUIDE
          </span>
          <h2 className="mt-2 text-3xl font-bold uppercase leading-none text-[#111111] md:text-4xl">
            Satu Ukuran untuk Semua (All Size)
          </h2>
          <p className="mt-1.5 text-sm text-[#66635d]">
            Rajutan elastis yang menyesuaikan bentuk kaki wanita maupun pria dengan nyaman.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Fit & Look Guide"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#111111] hover:bg-[#111111] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Tab Switcher Perspektif Model */}
      <div className="flex flex-wrap gap-2 border-b border-[#e4e4e4] bg-[#faf8f4] px-5 py-3 md:px-6">
        {(["wanita", "pria", "wudhu"] as const).map((tabKey) => {
          const active = activeTab === tabKey;
          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              aria-pressed={active}
              className="h-10 border px-4 text-xs font-bold uppercase tracking-[0.04em] transition-colors"
              style={{
                borderColor: active ? "#111111" : "#d7d7d7",
                backgroundColor: active ? "#111111" : "#ffffff",
                color: active ? "#ffffff" : "#111111",
              }}
            >
              {PERSPECTIVES[tabKey].tabLabel}
            </button>
          );
        })}
      </div>

      {/* Konten Utama */}
      <div className="space-y-5 p-5 md:p-6">
        <div className="grid items-center gap-5 md:grid-cols-12">
          <div className="aspect-[6/5] w-full border border-[#e4e4e4] bg-[#f6f3ed] md:col-span-7">
            <ModelPerspectiveVisual
              photoSrc={current.photoSrc}
              photoAlt={current.photoAlt}
              photoFit={current.photoFit}
              badgeText={current.badgeText}
            />
          </div>

          <div className="space-y-4 md:col-span-5">
            <div className="border-l-4 border-[#bd3628] bg-[#faf8f4] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                INDIKATOR TINGGI KAOS KAKI
              </p>
              <p className="mt-1 text-xl font-bold uppercase text-[#111111]">
                {current.heightLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#66635d]">{current.heightSub}</p>
            </div>

            <p className="text-sm leading-relaxed text-[#111111]">{current.caption}</p>

            <div className="flex items-center gap-2 text-xs font-bold text-[#1d9567]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tidak perlu pilih ukuran saat checkout — langsung pas.</span>
            </div>
          </div>
        </div>

        {/* 3 Ikon Keunggulan Singkat */}
        <div className="grid gap-3 border-t border-[#e4e4e4] pt-5 sm:grid-cols-3">
          {[
            {
              icon: Maximize2,
              title: "All Size Elastis",
              desc: "Menyesuaikan telapak kaki pria & wanita tanpa menekan.",
            },
            {
              icon: Droplets,
              title: "Bukaan Wudhu Rapat",
              desc: "Tidak mudah terbuka saat berjalan, mudah ditarik saat wudhu.",
            },
            {
              icon: Wind,
              title: "Bahan Adem Menyerap Keringat",
              desc: "Nyaman dipakai seharian dan tidak menerawang.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="flex items-start gap-3 border border-[#e4e4e4] p-3.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[#f6f3ed] text-[#111111]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase text-[#111111]">{feat.title}</p>
                  <p className="mt-0.5 text-xs text-[#66635d]">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Modal Pop-up (Desktop) / Bottom Sheet (Mobile) yang mendengarkan event `agf-sf-open-fit-guide` */
export function FitLookGuideModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("agf-sf-open-fit-guide", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("agf-sf-open-fit-guide", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 md:items-center md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Fit & Look Guide"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-white text-[#111111] shadow-2xl"
      >
        <FitLookGuideContent onClose={() => setOpen(false)} />
      </div>
    </div>
  );
}
