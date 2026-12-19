"use client";

import { motion } from "framer-motion";
import { ArrowRight, Compass, Layers, QrCode, ShieldCheck } from "lucide-react";
import { useState } from "react";
import {
  AGF_LUXURY_EASE,
  AgfEditorialHeader,
  AgfPillButton,
  AgfPillLink,
  AgfPixelCluster,
} from "@/components/storefront/agf-ui-primitives";
import { sfOpenFitGuide } from "@/shared/demo/storefront-store";

interface CraftPillar {
  num: string;
  code: string;
  title: string;
  summary: string;
  stamp: string;
  accent: string;
  icon: typeof Layers;
  specs: ReadonlyArray<{ label: string; value: string }>;
  note: string;
}

const CRAFT_PILLARS: readonly CraftPillar[] = [
  {
    num: "01",
    code: "BAHAN KATUN SISIR",
    title: "Combed Cotton 200-Needle",
    summary:
      "Serat katun sisir berkerapatan tinggi yang adem menyerap keringat, lembut di kulit, dan tidak menerawang.",
    stamp: "KATUN 200 JARUM",
    accent: "#0EA5E9",
    icon: Layers,
    specs: [
      { label: "Kerapatan", value: "200 Jarum Presisi" },
      { label: "Karakter", value: "Adem & Anti Gerah" },
      { label: "Tinggi", value: "Sebetis / Mid-Calf" },
    ],
    note: "Diuji untuk mobilitas 10+ jam di iklim tropis Indonesia.",
  },
  {
    num: "02",
    code: "BUKAAN WUDHU",
    title: "Presisi Bukaan Wudhu",
    summary:
      "Celah tumpang-tindih di ujung jari yang tetap rapat saat melangkah dan lentur ditarik dalam satu gerakan.",
    stamp: "PRAKTIS WUDHU",
    accent: "#C026D3",
    icon: ShieldCheck,
    specs: [
      { label: "Konstruksi", value: "Bukaan Jari Rapat" },
      { label: "Keamanan", value: "Rapat saat berjalan" },
      { label: "Praktis", value: "Gulung tanpa lepas" },
    ],
    note: "Memudahkan basuhan mata kaki & sela jari tanpa menaruh kaos kaki di lantai.",
  },
  {
    num: "03",
    code: "SATU UKURAN",
    title: "Satu Ukuran All Size",
    summary:
      "Elastisitas spandeks terukur yang menyesuaikan kontur kaki wanita dan pria tanpa menekan atau melorot.",
    stamp: "ALL SIZE 36–44",
    accent: "#33B27C",
    icon: Compass,
    specs: [
      { label: "Rentang", value: "Unisex EU 36 – 44" },
      { label: "Manset", value: "Rib Anti-Melorot" },
      { label: "Checkout", value: "Langsung pas" },
    ],
    note: "Bentuk manset kembali rapi meski digulung berulang kali.",
  },
  {
    num: "04",
    code: "PRODUKSI AURORA",
    title: "Jejak Produksi Aurora",
    summary:
      "Dirajut, diobras, di-oven, dan lolos QC langsung di unit produksi Aurora Cimahi dengan pelacakan QR batch.",
    stamp: "KONTROL QR BATCH",
    accent: "#E9B93F",
    icon: QrCode,
    specs: [
      { label: "Pabrik", value: "Aurora, Cimahi" },
      { label: "Kendali", value: "Kode QR Batch" },
      { label: "B2B MOQ", value: "24 Pasang / Custom" },
    ],
    note: "Kontrol penuh dari gulungan benang hingga kotak kiriman ke pelanggan.",
  },
] as const;

const LIVE_LEDGER = [
  { label: "KOLEKSI AKTIF", value: "13 Artikel · Polos, Bermotif & Wudhu" },
  { label: "STANDAR STUDIO", value: "4.9 ★ · Foto Fisik Studio AGF" },
  { label: "LAYANAN BISNIS", value: "Grosir MOQ 24 & Custom Logo Aurora" },
] as const;

/**
 * Deep Black Atelier Chapter ("05 / KERAJINAN AURORA"):
 * Dual-world editorial contrast (Day Canvas -> Deep Black Atelier -> Crisp Surface)
 * featuring architectural hairline pillars, tactile spec dossiers, and live production ledger.
 */
export function AgfAtelierSection() {
  const [activePillar, setActivePillar] = useState<number>(0);

  return (
    <section
      id="atelier-aurora"
      className="sf-atelier-dark relative scroll-mt-20 overflow-hidden border-y border-white/10 py-20 text-white md:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <AgfEditorialHeader
          indexCode="05 / Atelier & Kerajinan Aurora"
          title="Dirajut presisi langsung dari pabrik Aurora, Cimahi."
          lead="Setiap pasang A Good Foot melewati pengawasan rajut, obras, oven pembentukan, hingga pemeriksaan jahitan dengan standar studio yang konsisten."
          accentColor="#0EA5E9"
          dark
          action={<AgfPixelCluster />}
        />

        {/* 4-Column Architectural Hairline Pillars with Tactile Spec Dossier */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CRAFT_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            const isActive = activePillar === idx;
            return (
              <motion.article
                key={pillar.code}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: AGF_LUXURY_EASE }}
                onMouseEnter={() => setActivePillar(idx)}
                onClick={() => setActivePillar(idx)}
                className={`group relative flex cursor-pointer flex-col justify-between border-t pt-6 transition-colors duration-500 ${
                  isActive ? "border-[#0EA5E9]" : "border-white/20 hover:border-white/45"
                }`}
              >
                <div>
                  {/* Number index + category label + rotating line icon */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="font-[var(--font-sf-display)] text-base font-bold tabular-nums"
                        style={{ color: pillar.accent }}
                      >
                        {pillar.num}
                      </span>
                      <span className="sf-mono text-[10px] font-medium uppercase text-white/60">
                        {pillar.code}
                      </span>
                    </div>
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/85 transition-transform duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] group-hover:rotate-12 group-hover:border-[#0EA5E9]/60 group-hover:text-[#0EA5E9]"
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-bold leading-snug text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                    {pillar.summary}
                  </p>
                </div>

                {/* Tactile Architect Dossier Card (always crisp, elevates on active/hover) */}
                <div
                  className={`mt-6 rounded-xl border border-dashed p-4 transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                    isActive
                      ? "-translate-y-1 border-[#0EA5E9]/55 bg-white/[0.07] shadow-[0_18px_36px_-22px_rgba(14,165,233,0.45)]"
                      : "border-white/15 bg-white/[0.025] group-hover:border-white/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="sf-mono inline-block rounded-xs border px-2 py-0.5 text-[9px] font-semibold uppercase"
                      style={{
                        borderColor: `${pillar.accent}66`,
                        color: pillar.accent,
                      }}
                    >
                      {pillar.stamp}
                    </span>
                    <span className="h-1.5 w-1.5" style={{ backgroundColor: pillar.accent }} />
                  </div>

                  <dl className="mt-3 divide-y divide-white/10 text-xs">
                    {pillar.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="flex items-center justify-between gap-2 py-1.5"
                      >
                        <dt className="text-white/50">{spec.label}</dt>
                        <dd className="font-medium text-white/95">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-white/58">
                    {pillar.note}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Live "Now" Production Ledger Strip (Frans Keith #now rhythm in AGF Emerald & Mono) */}
        <div className="mt-14 grid gap-6 border-y border-white/14 py-6 lg:grid-cols-[240px_repeat(3,minmax(0,1fr))] lg:items-center">
          <div className="flex items-center gap-3">
            <span className="sf-live-dot shrink-0" aria-hidden="true" />
            <div>
              <p className="sf-mono text-[10px] font-semibold uppercase text-[#10B981]">
                PRODUKSI AKTIF
              </p>
              <p className="mt-0.5 text-xs text-white/65">Aurora · Cimahi, Bandung</p>
            </div>
          </div>

          {LIVE_LEDGER.map((row) => (
            <div
              key={row.label}
              className="border-t border-white/10 pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0"
            >
              <p className="sf-mono text-[10px] uppercase text-white/50">{row.label}</p>
              <p className="mt-1 text-sm font-medium text-white/90">{row.value}</p>
            </div>
          ))}
        </div>

        {/* Concise Dual Callout Actions inside Dark Atelier */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-sm text-white/70">
            Ingin melihat tampilan All Size di model wanita &amp; pria atau berdiskusi kebutuhan
            grosir &amp; custom logo perusahaan?
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <AgfPillButton variant="ghost-dark" onClick={() => sfOpenFitGuide()}>
              <span>Buka Fit &amp; Look Guide</span>
            </AgfPillButton>
            <AgfPillLink href="/grosir" variant="cyan">
              <span>AGF for Business</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
            </AgfPillLink>
          </div>
        </div>
      </div>
    </section>
  );
}
