"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Droplets, Maximize2, Wind, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AgfFilterChip } from "@/components/storefront/agf-ui-primitives";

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
    caption:
      "Tinggi sebetis (Mid-Calf) yang mengikuti kontur betis dengan rapi tanpa terasa ketat.",
    heightLabel: "Sebetis / Mid-Calf",
    heightSub: "Aman menutup aurat saat duduk maupun berdiri",
    photoSrc: "/images/editorial/wanita.webp",
    photoAlt: "Wanita mengenakan kaos kaki hitam sebetis dengan rok lipit dan loafer",
    photoFit: "cover",
    badgeText: "SEBETIS · MID-CALF",
  },
  pria: {
    tabLabel: "Tampilan Dipakai (Pria)",
    caption:
      "Rajutan elastis yang menyesuaikan bentuk kaki lebih lebar dengan tetap nyaman di sepatu kerja atau sneakers.",
    heightLabel: "Sebetis / Mid-Calf",
    heightSub: "Tetap rapi dan tidak melorot saat berjalan jauh",
    photoSrc: "/images/editorial/ootd-kantor.webp",
    photoAlt: "Tampilan kaos kaki AGF dipakai pria dengan celana bahan dan sepatu loafer",
    photoFit: "cover",
    badgeText: "ALL SIZE · FIT PRIA",
  },
  wudhu: {
    tabLabel: "Mode Wudhu (Saat Digulung)",
    caption:
      "Ujung jari dibuka dan telapak digulung ke pergelangan — seluruh bagian wajib wudhu terbuka bersih.",
    heightLabel: "Bukaan Jari Presisi",
    heightSub: "Praktis membasuh kaki hingga mata kaki tanpa lepas penuh",
    photoSrc: "/images/editorial/step2.webp",
    photoAlt: "Kaos kaki digulung untuk wudhu",
    photoFit: "contain",
    badgeText: "MODE WUDHU · BUKAAN JARI",
  },
};

export function FitLookGuideContent({ onClose }: { onClose?: () => void }) {
  const [activeTab, setActiveTab] = useState<PerspectiveTab>("wanita");
  const current = PERSPECTIVES[activeTab];

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1 text-xs font-semibold text-[#111827]">
            <span className="h-2 w-2 bg-[#0EA5E9]" aria-hidden="true" />
            Fit &amp; Look Guide · All Size
          </span>
          <h2 className="mt-2.5 text-2xl font-bold text-[#111827] md:text-3xl">
            Satu Ukuran untuk Semua
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Rajutan elastis yang menyesuaikan bentuk kaki wanita maupun pria dengan nyaman.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Fit & Look Guide"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] hover:border-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Filter Chips Perspektif Model */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] bg-[#F9FAFB] px-6 py-3.5">
        {(["wanita", "pria", "wudhu"] as const).map((tabKey) => (
          <AgfFilterChip
            key={tabKey}
            label={PERSPECTIVES[tabKey].tabLabel}
            selected={activeTab === tabKey}
            accent="cyan"
            onClick={() => setActiveTab(tabKey)}
          />
        ))}
      </div>

      {/* Konten Utama */}
      <div className="space-y-6 p-6">
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="relative aspect-[6/5] w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6] md:col-span-7">
            <Image
              src={current.photoSrc}
              alt={current.photoAlt}
              fill
              loading="eager"
              sizes="(max-width: 768px) 100vw, 440px"
              className={current.photoFit === "cover" ? "object-cover" : "object-contain p-4"}
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-[#111827]/90 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-white backdrop-blur-xs">
              {current.badgeText}
            </span>
          </div>

          <div className="space-y-4 md:col-span-5">
            <div className="rounded-2xl border border-[#E5E7EB] border-l-4 border-l-[#0EA5E9] bg-[#F9FAFB] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                Indikator Tinggi Kaos Kaki
              </p>
              <p className="mt-1 text-xl font-bold text-[#111827]">{current.heightLabel}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">{current.heightSub}</p>
            </div>

            <p className="text-sm leading-relaxed text-[#374151]">{current.caption}</p>

            <div className="flex items-center gap-2 text-xs font-semibold text-[#33B27C]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tidak perlu pilih ukuran saat checkout — langsung pas.</span>
            </div>
          </div>
        </div>

        {/* 3 Ikon Keunggulan Singkat */}
        <div className="grid gap-3 border-t border-[#E5E7EB] pt-5 sm:grid-cols-3">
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
              title: "Bahan Adem Menyerap",
              desc: "Nyaman dipakai seharian dan tidak menerawang.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0EA5E9] border border-[#E5E7EB]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#111827]">{feat.title}</p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">{feat.desc}</p>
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#111827]/55 p-0 backdrop-blur-xs md:items-center md:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Fit & Look Guide"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.4, ease: [0.22, 0.8, 0.2, 1] }}
            className="sf-frame max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl md:rounded-2xl"
          >
            <FitLookGuideContent onClose={() => setOpen(false)} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
