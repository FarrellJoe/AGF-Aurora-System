"use client";

import { Search, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { TrackPackageResult } from "@/modules/shipping-fulfillment/domain/types";

export default function LacakPaketPage() {
  const [resi, setResi] = useState("");
  const [result, setResult] = useState<TrackPackageResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
      const res = await fetch(`/api/v1/shipments/track/${encodeURIComponent(trimmed)}`);
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setErrorMsg(err?.error?.message ?? "Nomor resi tidak ditemukan.");
      } else {
        setResult((await res.json()) as TrackPackageResult);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink)]">E-Commerce / Lacak paket</p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">Lacak paket</h1>
        <p className="mt-1 text-base text-[var(--agf-ink)]">
          Lihat riwayat status pengiriman internal dan simulator berdasarkan nomor resi.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="flex flex-col gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 sm:flex-row sm:items-end"
      >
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
          <Search className="h-6 w-6" aria-hidden="true" />
          <span>{loading ? "Mencari…" : "Lacak"}</span>
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--agf-error)] bg-[var(--agf-surface)] p-4 text-base text-[var(--agf-ink)]"
        >
          {errorMsg}
        </div>
      )}

      {result && (
        <section className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--agf-border)] pb-4">
            <div className="flex items-center gap-2">
              <Truck className="h-6 w-6 text-[var(--agf-ink)]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[var(--agf-ink)]">{result.resi}</h2>
            </div>
            <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-success)] px-4 text-sm font-bold text-[var(--agf-ink)]">
              {result.ekspedisi} · {result.status_saat_ini}
            </span>
          </div>

          <ol className="mt-4 flex flex-col gap-3">
            {result.riwayat.map((step, i) => (
              <li
                key={`${step.status}-${i}`}
                className="flex items-center justify-between border-b border-[var(--agf-border)] pb-2 text-base"
              >
                <span className="font-bold text-[var(--agf-ink)]">{step.status}</span>
                <span className="text-sm text-[var(--agf-ink)]">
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
