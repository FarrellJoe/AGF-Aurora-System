"use client";

import { Search, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { TrackPackageResult } from "@/modules/shipping-fulfillment/domain/types";
import { useStaffSession } from "@/shared/auth/role-session";
import { demoTrackResi } from "@/shared/demo/demo-store";

const SAMPLE_RESI = [
  "AGF-RSI-GSD-7F3C9A2B",
  "AGF-RSI-SPXS-4A19C02E",
  "AGF-RSI-JNTE-6B11D93A",
] as const;

export default function LacakPaketPage() {
  const [resi, setResi] = useState("");
  const [result, setResult] = useState<TrackPackageResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { session } = useStaffSession();
  const isLiveSession = session?.mode === "live";

  async function handleTrack(e: FormEvent) {
    e.preventDefault();
    const trimmed = resi.trim();
    if (!trimmed) {
      setErrorMsg("Masukkan nomor resi untuk melacak paket.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    try {
      let resolved = false;
      try {
        const res = await fetch(`/api/v1/shipments/track/${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          setResult((await res.json()) as TrackPackageResult);
          resolved = true;
        }
      } catch {
        resolved = false;
      }

      if (!resolved) {
        if (isLiveSession) {
          setErrorMsg("Nomor resi tidak ditemukan pada server live.");
          return;
        }
        const demo = demoTrackResi(trimmed);
        if (demo) setResult(demo);
        else setErrorMsg(`Nomor resi '${trimmed}' tidak ditemukan.`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink-muted)]">
          AGF / E-Commerce / <span className="font-bold text-[var(--agf-ink)]">Lacak paket</span>
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[var(--agf-ink)]">Lacak paket</h1>
        <p className="mt-1 text-base text-[var(--agf-ink-muted)]">
          Lihat riwayat status pengiriman internal dan simulator berdasarkan nomor resi.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="track-resi-input"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Nomor resi
            </label>
            <input
              id="track-resi-input"
              type="text"
              value={resi}
              onChange={(e) => setResi(e.target.value)}
              placeholder="AGF-RSI-GSD-7F3C9A2B"
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
            <span>{loading ? "Mencari…" : "Lacak"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[var(--agf-ink-muted)]">Contoh resi:</span>
          {SAMPLE_RESI.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setResi(r)}
              className="min-h-[36px] rounded-full border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-3 font-mono text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-tint)]"
            >
              {r}
            </button>
          ))}
        </div>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--agf-error)] bg-[var(--agf-error-tint)] p-4 text-base font-bold text-[var(--agf-ink)]"
        >
          {errorMsg}
        </div>
      )}

      {result && (
        <section className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--agf-border)] pb-4">
            <div className="flex items-center gap-2">
              <Truck className="h-6 w-6 text-[var(--agf-ink)]" aria-hidden="true" />
              <h2 className="font-mono text-xl font-semibold text-[var(--agf-ink)]">
                {result.resi}
              </h2>
            </div>
            <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-success)] px-4 text-sm font-bold text-[var(--agf-ink)]">
              {result.ekspedisi} · {result.status_saat_ini}
            </span>
          </div>

          <ol className="mt-4 flex flex-col gap-3">
            {result.riwayat.map((step, i) => (
              <li
                key={`${step.status}-${i}`}
                className="flex items-center justify-between border-l-2 border-[var(--agf-cta)] pl-3 text-base"
              >
                <span className="font-bold text-[var(--agf-ink)]">{step.status}</span>
                <span className="text-sm text-[var(--agf-ink-muted)]">
                  {step.sumber} ·{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    timeZone: "Asia/Jakarta",
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(step.waktu))}{" "}
                  WIB
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
