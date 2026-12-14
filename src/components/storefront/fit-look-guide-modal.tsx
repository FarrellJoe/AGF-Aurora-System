"use client";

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
    sockColor: string;
    accentColor: string;
    mode: "wanita" | "pria" | "wudhu";
  }
> = {
  wanita: {
    tabLabel: "Tampilan Dipakai (Wanita)",
    caption: "Tinggi sebetis (Mid-Calf) yang mengikuti kontur betis dengan rapi tanpa terasa ketat.",
    heightLabel: "Sebetis / Mid-Calf",
    heightSub: "Aman menutup aurat saat duduk maupun berdiri",
    sockColor: "#262626",
    accentColor: "#d8cfc2",
    mode: "wanita",
  },
  pria: {
    tabLabel: "Tampilan Dipakai (Pria)",
    caption: "Rajutan elastis yang menyesuaikan bentuk kaki lebih lebar dengan tetap nyaman di sepatu kerja atau sneakers.",
    heightLabel: "Sebetis / Mid-Calf",
    heightSub: "Tetap rapi dan tidak melorot saat berjalan jauh",
    sockColor: "#1d2b44",
    accentColor: "#8a5a3b",
    mode: "pria",
  },
  wudhu: {
    tabLabel: "Mode Wudhu (Saat Digulung)",
    caption: "Ujung jari dibuka dan telapak digulung ke pergelangan — seluruh bagian wajib wudhu terbuka bersih.",
    heightLabel: "Tergulung di Pergelangan",
    heightSub: "Praktis membasuh kaki hingga mata kaki tanpa lepas penuh",
    sockColor: "#262626",
    accentColor: "#bd3628",
    mode: "wudhu",
  },
};

function ModelPerspectiveVisual({ mode, sockColor, accentColor }: { mode: PerspectiveTab; sockColor: string; accentColor: string }) {
  const isPria = mode === "pria";
  const isWudhu = mode === "wudhu";
  const legWidth = isPria ? 74 : 62;
  const legX = isPria ? 115 : 122;

  return (
    <svg
      viewBox="0 0 360 300"
      className="h-full w-full"
      role="img"
      aria-label={`Visual model ${mode}`}
    >
      <rect width="360" height="300" fill="#f6f3ed" />

      {/* Kaki & betis model */}
      <path
        d={`M${legX} 18 H${legX + legWidth} V194 C${legX + legWidth} 222 ${legX + legWidth - 14} 244 ${legX + 18} 258 L82 270 C62 274 48 260 54 242 C60 226 84 214 ${legX} 202 Z`}
        fill="#e7d0bc"
        stroke="#111111"
        strokeWidth="2"
      />

      {isWudhu ? (
        <>
          {/* Kaos kaki tergulung rapi di atas mata kaki */}
          <path
            d={`M${legX - 2} 76 H${legX + legWidth + 2} V152 C${legX + legWidth + 2} 162 ${legX + legWidth - 8} 168 ${legX + legWidth / 2} 168 C${legX + 8} 168 ${legX - 2} 162 ${legX - 2} 152 Z`}
            fill={sockColor}
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x={legX - 6}
            y="148"
            width={legWidth + 12}
            height="18"
            rx="9"
            fill="#3a3a3a"
            stroke="#111111"
            strokeWidth="2"
          />
          {/* Tetesan air wudhu di area kaki yang terbuka */}
          <path d="M84 188 C84 188 74 202 74 208 A10 10 0 0 0 94 208 C94 202 84 188 84 188 Z" fill="#0ea5e9" />
          <path d="M106 172 C106 172 99 182 99 187 A7 7 0 0 0 113 187 C113 182 106 172 106 172 Z" fill="#0ea5e9" opacity="0.7" />
        </>
      ) : (
        <>
          {/* Kaos kaki penuh sebetis (Mid-Calf) */}
          <path
            d={`M${legX - 2} 76 H${legX + legWidth + 2} V196 C${legX + legWidth + 2} 224 ${legX + legWidth - 14} 246 ${legX + 18} 260 L82 272 C60 276 46 260 54 242 C62 224 86 212 ${legX - 2} 200 Z`}
            fill={sockColor}
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Manset rib atas */}
          <rect x={legX - 2} y="76" width={legWidth + 4} height="24" fill={sockColor} stroke="#111111" strokeWidth="2" />
          {/* Aksen tumit & garis bukaan jari rapat */}
          <path
            d={`M${legX + legWidth + 2} 186 C${legX + legWidth - 16} 190 ${legX + legWidth - 22} 208 ${legX + legWidth - 12} 224 C${legX + legWidth - 2} 214 ${legX + legWidth + 2} 200 ${legX + legWidth + 2} 186 Z`}
            fill={accentColor}
            opacity="0.9"
          />
          <path
            d="M66 236 Q86 246 78 272"
            fill="none"
            stroke="#bd3628"
            strokeWidth="3.5"
            strokeDasharray="6 3"
          />
        </>
      )}

      {/* Indikator Garis Ukur Tinggi Kaos Kaki (Sebetis / Mid-Calf) */}
      <g>
        <line x1="252" y1="76" x2="252" y2={isWudhu ? 166 : 268} stroke="#bd3628" strokeWidth="2" strokeDasharray="4 3" />
        <line x1="242" y1="76" x2="262" y2="76" stroke="#bd3628" strokeWidth="2.5" />
        <line x1="242" y1={isWudhu ? 166 : 268} x2="262" y2={isWudhu ? 166 : 268} stroke="#bd3628" strokeWidth="2.5" />
        <text x="270" y={isWudhu ? 118 : 168} fontSize="11" fontWeight="800" fill="#111111">
          {isWudhu ? "TERGULUNG" : "SEBETIS"}
        </text>
        <text x="270" y={isWudhu ? 134 : 184} fontSize="10" fontWeight="600" fill="#66635d">
          {isWudhu ? "Mata kaki bebas" : "Mid-Calf"}
        </text>
      </g>
    </svg>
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
              mode={current.mode}
              sockColor={current.sockColor}
              accentColor={current.accentColor}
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
