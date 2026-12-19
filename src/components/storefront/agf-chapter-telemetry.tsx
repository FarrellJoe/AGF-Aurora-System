"use client";

import { useEffect, useState } from "react";

export interface AgfChapterItem {
  id: string;
  num: string;
  label: string;
  tone: "sky" | "light" | "dark";
}

const CHAPTERS: readonly AgfChapterItem[] = [
  { id: "beranda", num: "01", label: "BERANDA", tone: "sky" },
  { id: "unggulan", num: "02", label: "SERI UNGGULAN", tone: "light" },
  { id: "koleksi", num: "03", label: "KOLEKSI STUDIO", tone: "light" },
  { id: "keunggulan-wudhu", num: "04", label: "PANDUAN WUDHU", tone: "light" },
  { id: "inspirasi-ootd", num: "05", label: "INSPIRASI OOTD", tone: "light" },
  { id: "atelier-aurora", num: "06", label: "ATELIER AURORA", tone: "dark" },
] as const;

const PIXEL_COLORS = ["#0EA5E9", "#C026D3", "#33B27C", "#E9B93F", "#0EA5E9", "#C026D3"] as const;

/**
 * Living Chapter Telemetry HUD (bottom-left) & Right-Edge Vertical Chapter Rail (xl+ desktop).
 * Inspired by bespoke editorial navigation chrome, rendered 100% in AGF's 50-30-20 pixel identity.
 */
export function AgfChapterTelemetry() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [heroProgress, setHeroProgress] = useState(0);

  useEffect(() => {
    const computeActive = () => {
      const viewportMid = window.scrollY + window.innerHeight * 0.42;

      // Track desktop hero progress so HUD tone switches cleanly when rising onto white pedestal
      const heroEl = document.querySelector<HTMLElement>("[data-hero-stage='true']");
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect();
        if (rect.height > window.innerHeight) {
          const p = Math.min(1, Math.max(0, -rect.top / (rect.height - window.innerHeight)));
          setHeroProgress(p);
        } else {
          setHeroProgress(rect.bottom < window.innerHeight * 0.5 ? 1 : 0);
        }
      }

      let found = 0;
      for (let i = 0; i < CHAPTERS.length; i += 1) {
        const el = document.getElementById(CHAPTERS[i]!.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (viewportMid >= top) {
          found = i;
        }
      }
      setActiveIdx(found);
    };

    computeActive();
    window.addEventListener("scroll", computeActive, { passive: true });
    window.addEventListener("resize", computeActive);
    return () => {
      window.removeEventListener("scroll", computeActive);
      window.removeEventListener("resize", computeActive);
    };
  }, []);

  const current = CHAPTERS[activeIdx] ?? CHAPTERS[0]!;
  const effectiveTone: "sky" | "light" | "dark" =
    current.id === "beranda" && heroProgress > 0.58 ? "light" : current.tone;

  const isDarkSurface = effectiveTone === "dark" || effectiveTone === "sky";

  function jumpTo(id: string) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      {/* Bottom-Left Living Chapter Telemetry HUD (2xl+ only so 1440px content stays 100% unobstructed) */}
      <aside
        aria-label="Penunjuk bab halaman"
        className={`pointer-events-none fixed bottom-6 left-5 z-30 hidden items-center gap-3.5 rounded-full border px-4 py-2.5 backdrop-blur-md transition-all duration-500 2xl:flex ${
          effectiveTone === "dark"
            ? "border-white/15 bg-[#111827]/82 text-white shadow-[0_14px_30px_-18px_rgba(0,0,0,0.65)]"
            : effectiveTone === "sky"
              ? "border-white/30 bg-[#0369A1]/40 text-white shadow-[0_12px_28px_-16px_rgba(3,105,161,0.45)]"
              : "border-[#111827]/12 bg-white/88 text-[#111827] shadow-[0_14px_30px_-20px_rgba(17,24,39,0.22)]"
        }`}
      >
        {/* 6-pixel AGF progress matrix */}
        <span className="grid grid-cols-3 gap-1" aria-hidden="true">
          {CHAPTERS.map((chap, idx) => {
            const lit = idx <= activeIdx;
            return (
              <span
                key={chap.id}
                className="h-1.5 w-1.5 transition-all duration-500"
                style={{
                  backgroundColor: lit
                    ? PIXEL_COLORS[idx]
                    : isDarkSurface
                      ? "rgba(255,255,255,0.22)"
                      : "rgba(17,24,39,0.14)",
                  transform: idx === activeIdx ? "scale(1.25)" : "scale(1)",
                }}
              />
            );
          })}
        </span>

        <div className="leading-none">
          <p className="sf-mono text-[10px] font-semibold uppercase">
            {current.num} / 0{CHAPTERS.length} — {current.label}
          </p>
          <p
            className={`sf-mono mt-1 text-[9px] uppercase ${
              isDarkSurface ? "text-white/60" : "text-[#6B7280]"
            }`}
          >
            AURORA CIMAHI · 6.89°S 107.54°E
          </p>
        </div>
      </aside>

      {/* Right-Edge Ultra-Slim Vertical Chapter Rail (xl+ only; labels appear strictly on hover to guarantee zero overlap) */}
      <nav
        aria-label="Navigasi cepat antar bagian"
        className="fixed right-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
      >
        {CHAPTERS.map((chap, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => jumpTo(chap.id)}
              aria-label={`Ke bagian ${chap.label}`}
              aria-current={active ? "location" : undefined}
              className="group relative flex items-center justify-end py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0EA5E9]"
            >
              <span
                className={`sf-mono pointer-events-none absolute right-7 whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase opacity-0 shadow-md backdrop-blur-md transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                  isDarkSurface
                    ? "translate-x-1 border border-white/15 bg-[#111827]/90 text-white"
                    : "translate-x-1 border border-[#111827]/12 bg-white/95 text-[#111827]"
                }`}
              >
                {chap.num} · {chap.label}
              </span>
              <span
                className={`block h-[2px] transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                  active
                    ? "w-5 bg-[#0EA5E9]"
                    : isDarkSurface
                      ? "w-2.5 bg-white/35 group-hover:w-4 group-hover:bg-white"
                      : "w-2.5 bg-[#111827]/25 group-hover:w-4 group-hover:bg-[#111827]"
                }`}
              />
            </button>
          );
        })}
      </nav>
    </>
  );
}
