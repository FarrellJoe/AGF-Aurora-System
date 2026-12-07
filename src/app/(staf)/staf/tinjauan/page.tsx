"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import type { ReviewQueueItem } from "@/modules/sku-mapping/domain/types";

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = window.sessionStorage.getItem("agf_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function AntreanTinjauanPage() {
  const [skuByReview, setSkuByReview] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  const reviewQuery = useQuery<{ data: ReviewQueueItem[] }>({
    queryKey: ["review-queue"],
    queryFn: async () => {
      const res = await fetch("/api/v1/review-queue", { headers: getAuthHeaders() });
      if (!res.ok) return { data: [] };
      return (await res.json()) as { data: ReviewQueueItem[] };
    },
  });

  async function handleResolve(item: ReviewQueueItem) {
    const sku = (skuByReview[item.id] ?? "").trim();
    if (!sku) {
      setMessage("Masukkan kode SKU internal terlebih dahulu.");
      return;
    }
    const res = await fetch(`/api/v1/review-queue/${item.id}/resolve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        item_sku: sku,
        simpan_pemetaan: true,
        versi: item.pesananVersi,
      }),
    });
    if (res.ok) {
      setMessage(`Tinjauan #${item.id} berhasil dipetakan ke ${sku}.`);
      await reviewQuery.refetch();
    } else {
      const err = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setMessage(err?.error?.message ?? "Gagal menyelesaikan tinjauan.");
    }
  }

  const items = reviewQuery.data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink)]">E-Commerce / Antrean tinjauan</p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
          Antrean tinjauan & pemetaan SKU
        </h1>
        <p className="mt-1 text-base text-[var(--agf-ink)]">
          Petakan SKU tak dikenal agar pesanan tertahan dapat segera diatur pengirimannya.
        </p>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 text-base text-[var(--agf-ink)]"
        >
          {message}
        </div>
      )}

      {items.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 py-14 text-center">
          <CheckCircle2 className="h-10 w-10 text-[var(--agf-success)]" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
            Tidak ada antrean tinjauan terbuka
          </h2>
          <p className="text-base text-[var(--agf-ink)]">
            Semua pesanan sudah terpetakan dan siap diproses di daftar pesanan.
          </p>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 md:flex-row md:items-end"
            >
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-9 items-center gap-1 rounded-full bg-[var(--agf-warning)] px-4 text-sm font-bold text-[var(--agf-ink)]">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    <span>{item.alasan}</span>
                  </span>
                  <span className="text-sm font-bold text-[var(--agf-ink)]">
                    {item.kanal.toUpperCase()} · {item.tokoKode}
                  </span>
                </div>
                <p className="text-base font-bold text-[var(--agf-ink)]">
                  Pesanan {item.idAsal} · Listing: {item.listingIdAsal ?? "—"}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div>
                  <label
                    htmlFor={`sku-input-${item.id}`}
                    className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
                  >
                    SKU internal
                  </label>
                  <input
                    id={`sku-input-${item.id}`}
                    type="text"
                    value={skuByReview[item.id] ?? ""}
                    onChange={(e) =>
                      setSkuByReview((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Contoh: AGF-EC-BK-M"
                    className="h-14 w-64 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleResolve(item)}
                  className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
                >
                  Petakan dan lanjutkan
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
