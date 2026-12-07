"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, MessageSquarePlus, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import type { OrderDetailDto } from "@/modules/order-management/domain/types";

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = window.sessionStorage.getItem("agf_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function OrderDetailPage() {
  const params = useParams<{ order_id: string }>();
  const orderId = params.order_id;
  const [revealPii, setRevealPii] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const detailQuery = useQuery<OrderDetailDto | null>({
    queryKey: ["order-detail", orderId, revealPii],
    queryFn: async () => {
      const qs = revealPii ? "?reveal_pii=true" : "";
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderId)}${qs}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) return null;
      return (await res.json()) as OrderDetailDto;
    },
  });

  const order = detailQuery.data;
  const resi = order?.pengiriman.resi ?? null;

  useEffect(() => {
    let active = true;
    if (!resi) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(resi, { width: 180, margin: 1 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [resi]);

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    const isi = noteInput.trim();
    if (!isi) return;
    const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderId)}/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
        ...getAuthHeaders(),
      },
      body: JSON.stringify({ isi }),
    });
    if (res.ok) {
      setNoteInput("");
      setFeedback("Catatan tim tersimpan.");
      await detailQuery.refetch();
    } else {
      const err = (await res.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setFeedback(err?.error?.message ?? "Gagal menambahkan catatan.");
    }
  }

  if (detailQuery.isLoading) {
    return (
      <p className="p-6 text-base text-[var(--agf-ink)]">Memuat detail pesanan…</p>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
        <p className="text-base font-bold text-[var(--agf-ink)]">
          Pesanan tidak ditemukan atau di luar cakupan toko Anda.
        </p>
        <Link
          href="/staf/pesanan"
          className="inline-flex h-12 w-fit items-center gap-2 rounded-lg border border-[var(--agf-border)] px-6 text-base font-bold text-[var(--agf-ink)]"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden="true" />
          <span>Kembali ke daftar pesanan</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/staf/pesanan"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[var(--agf-ink)]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            <span>Kembali ke daftar pesanan</span>
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            Pesanan {order.id_asal}
          </h1>
          <p className="text-base text-[var(--agf-ink)]">
            {order.kanal.toUpperCase()} · {order.toko.nama} · Status: {order.status_label}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {!revealPii && (
            <button
              type="button"
              onClick={() => setRevealPii(true)}
              className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)]"
            >
              <Eye className="h-6 w-6" aria-hidden="true" />
              <span>Tampilkan data penerima</span>
            </button>
          )}
          {resi && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              <Printer className="h-6 w-6" aria-hidden="true" />
              <span>Cetak label resi</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 text-base text-[var(--agf-ink)]"
        >
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Produk & Catatan */}
        <section className="flex flex-col gap-6 lg:col-span-2">
          <div className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <h2 className="text-xl font-semibold text-[var(--agf-ink)]">Baris produk</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {order.baris.map((line) => (
                <li
                  key={line.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--agf-border)] pb-3"
                >
                  <div>
                    <p className="text-base font-bold text-[var(--agf-ink)]">
                      {line.nama ?? line.listing_id_asal}
                    </p>
                    <p className="text-sm text-[var(--agf-ink)]">
                      SKU: {line.sku ?? "Belum dipetakan"} · Listing: {line.listing_id_asal}
                    </p>
                  </div>
                  <p className="text-base font-bold text-[var(--agf-ink)]">
                    ×{line.qty} · Rp {line.harga.toLocaleString("id-ID")}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <h2 className="text-xl font-semibold text-[var(--agf-ink)]">Catatan tim</h2>
            <form onSubmit={handleAddNote} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <label
                  htmlFor="detail-note-input"
                  className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
                >
                  Tambah catatan (maks. 500 karakter)
                </label>
                <input
                  id="detail-note-input"
                  type="text"
                  maxLength={500}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Contoh: dh input, tunggu stok"
                  className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 self-end rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
              >
                <MessageSquarePlus className="h-6 w-6" aria-hidden="true" />
                <span>Simpan</span>
              </button>
            </form>

            <ul className="mt-4 flex flex-col gap-2">
              {order.catatan.map((c) => (
                <li
                  key={c.id}
                  className="rounded-lg bg-[var(--agf-canvas)] p-3 text-base text-[var(--agf-ink)]"
                >
                  <p>{c.isi}</p>
                  <p className="mt-1 text-sm text-[var(--agf-ink)]">
                    {c.penulis_nama} ·{" "}
                    {new Intl.DateTimeFormat("id-ID", {
                      timeZone: "Asia/Jakarta",
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(c.dibuat_at))}{" "}
                    WIB
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Penerima, Label QR Resi, dan Riwayat Status */}
        <aside className="flex flex-col gap-6">
          <div className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
              Penerima {order.pii_terbuka ? "(terbuka · tercatat di audit)" : "(ter-mask)"}
            </h2>
            <dl className="mt-4 flex flex-col gap-2 text-base">
              <div>
                <dt className="text-sm font-bold">Nama</dt>
                <dd>{order.penerima.nama}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold">Nomor HP</dt>
                <dd>{order.penerima.hp}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold">Alamat</dt>
                <dd>{order.penerima.alamat ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold">Kota</dt>
                <dd>{order.penerima.kota}</dd>
              </div>
            </dl>
          </div>

          {resi && qrDataUrl && (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 text-center">
              <h2 className="text-xl font-semibold text-[var(--agf-ink)]">Label QR resi</h2>
              <img
                src={qrDataUrl}
                alt={`QR Resi ${resi}`}
                width={180}
                height={180}
                className="rounded border border-[var(--agf-border)]"
              />
              <p className="font-mono text-base font-bold text-[var(--agf-ink)]">{resi}</p>
            </div>
          )}

          <div className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <h2 className="text-xl font-semibold text-[var(--agf-ink)]">Riwayat status</h2>
            <ol className="mt-4 flex flex-col gap-2 text-sm">
              {order.status_log.map((l) => (
                <li
                  key={l.id}
                  className="border-b border-[var(--agf-border)] pb-2 text-[var(--agf-ink)]"
                >
                  <p className="font-bold">
                    {l.dari_status ? `${l.dari_status} → ` : ""}
                    {l.ke_status} ({l.sumber})
                  </p>
                  {l.alasan && <p>{l.alasan}</p>}
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
