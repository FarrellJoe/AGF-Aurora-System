"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  FlaskConical,
  Package,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  BatasFilter,
  OrderCardDto,
  OrderSummaryDto,
} from "@/modules/order-management/domain/types";
import { SUMMARY_STAGES } from "@/modules/order-management/domain/types";
import { cn } from "@/shared/utils/cn";

const MARKETPLACE_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "shopee", label: "Shopee" },
  { value: "tiktok", label: "TikTok" },
  { value: "tokopedia", label: "Tokopedia" },
] as const;

const EKSPEDISI_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "SPX_HEMAT", label: "SPX Hemat" },
  { value: "SPX_STANDARD", label: "SPX Standard" },
  { value: "SPX_SAMEDAY", label: "SPX Sameday" },
  { value: "JNT_EXPRESS", label: "J&T Express" },
  { value: "JNE_TRUCKING", label: "JNE Trucking" },
  { value: "JNE_REGULER", label: "JNE Reguler" },
  { value: "JNT_CARGO", label: "J&T Cargo" },
  { value: "GOSEND_SAMEDAY", label: "GoSend Same Day" },
  { value: "INSTANT_SAMEDAY", label: "Instant & Sameday" },
] as const;

const BATAS_OPTIONS: ReadonlyArray<{ value: "" | BatasFilter; label: string }> = [
  { value: "", label: "Semua" },
  { value: "kurang_24_jam", label: "Kurang dari 24 jam" },
  { value: "sudah_lewat", label: "Sudah lewat" },
  { value: "ada_catatan", label: "Ada catatan" },
];

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatWib(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = window.sessionStorage.getItem("agf_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function OrdersDashboard() {
  const [status, setStatus] = useState<string>("diproses_admin");
  const [kanal, setKanal] = useState<string>("");
  const [ekspedisi, setEkspedisi] = useState<string>("");
  const [batas, setBatas] = useState<"" | BatasFilter>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [syncing, setSyncing] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignEkspedisi, setAssignEkspedisi] = useState("SPX_STANDARD");
  const [assignFeedback, setAssignFeedback] = useState<string | null>(null);

  const summaryQuery = useQuery<OrderSummaryDto>({
    queryKey: ["orders-summary", kanal],
    queryFn: async () => {
      const qs = kanal ? `?kanal=${encodeURIComponent(kanal)}` : "";
      const res = await fetch(`/api/v1/orders/summary${qs}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        return {
          tahap: SUMMARY_STAGES.map((s) => ({ ...s, jumlah: 0 })),
          belum_dibayar: 0,
          terlambat: 0,
          dibuat_pada: new Date().toISOString(),
          cache_detik: 15,
        };
      }
      return (await res.json()) as OrderSummaryDto;
    },
  });

  const ordersQuery = useQuery<{
    data: OrderCardDto[];
    next_cursor: string | null;
    limit: number;
  }>({
    queryKey: ["orders-list", status, kanal, ekspedisi, batas, searchQuery, cursor],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (kanal) params.set("kanal", kanal);
      if (ekspedisi) params.set("ekspedisi", ekspedisi);
      if (batas) params.set("batas", batas);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (cursor) params.set("cursor", cursor);
      params.set("limit", "50");

      const res = await fetch(`/api/v1/orders?${params.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        return { data: [], next_cursor: null, limit: 50 };
      }
      return (await res.json()) as {
        data: OrderCardDto[];
        next_cursor: string | null;
        limit: number;
      };
    },
  });

  const orders = useMemo(() => ordersQuery.data?.data ?? [], [ordersQuery.data]);
  const summary = summaryQuery.data;

  const allCurrentPageSelected =
    orders.length > 0 && orders.every((o) => selectedIds.has(o.id));

  function toggleSelectAllPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allCurrentPageSelected) {
        for (const o of orders) next.delete(o.id);
      } else {
        for (const o of orders) next.add(o.id);
      }
      return next;
    });
  }

  function toggleSelectOrder(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSyncClick() {
    if (syncing) return;
    setSyncing(true);
    try {
      await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
    } finally {
      setSyncing(false);
    }
  }

  async function handleAssignSubmit() {
    if (selectedIds.size === 0) return;
    const res = await fetch("/api/v1/shipments/assign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        pesanan_ids: Array.from(selectedIds),
        ekspedisi_kode: assignEkspedisi,
      }),
    });
    const json = (await res.json().catch(() => null)) as {
      ringkasan?: { berhasil: number; gagal: number };
      error?: { message?: string };
    } | null;

    setAssignModalOpen(false);
    if (res.ok && json?.ringkasan) {
      setAssignFeedback(
        `Atur pengiriman selesai: ${json.ringkasan.berhasil} berhasil, ${json.ringkasan.gagal} gagal.`,
      );
      setSelectedIds(new Set());
      await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
    } else {
      setAssignFeedback(json?.error?.message ?? "Gagal mengatur pengiriman.");
    }
  }

  function resetCursor() {
    setCursor(null);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header halaman */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="text-sm text-[var(--agf-ink)]">E-Commerce / Pesanan</p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">Pesanan</h1>
          <p className="mt-1 text-base text-[var(--agf-ink)]">
            Pesanan semua toko Shopee, TikTok, dan Tokopedia, dikerjakan dari kiri ke kanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/staf/simulator"
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <BookOpen className="h-6 w-6" aria-hidden="true" />
            <span>Panduan</span>
          </Link>
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--agf-surface)] px-4 text-sm text-[var(--agf-ink)] border border-[var(--agf-border)]">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[var(--agf-success)]"
              aria-hidden="true"
            />
            <span>Otomatis · sinkron aktif</span>
          </span>
          <button
            type="button"
            onClick={handleSyncClick}
            disabled={syncing}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-6 w-6", syncing && "animate-spin")}
              aria-hidden="true"
            />
            <span>{syncing ? "Menyinkronkan…" : "Sinkronkan"}</span>
          </button>
        </div>
      </div>

      {/* Summary bar 7 tahap */}
      <section aria-label="Ringkasan tahap pesanan" className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {(summary?.tahap ?? SUMMARY_STAGES.map((s) => ({ ...s, jumlah: 0 }))).map(
          (stage, idx) => {
            const active = status === stage.kode;
            return (
              <button
                key={stage.kode}
                type="button"
                onClick={() => {
                  setStatus(stage.kode);
                  resetCursor();
                }}
                className={cn(
                  "flex min-h-[88px] flex-col items-start justify-between rounded-lg border p-4 text-left transition-colors",
                  active
                    ? "border-[var(--agf-cta)] bg-[var(--agf-surface)] ring-2 ring-[var(--agf-cta)]"
                    : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
                )}
              >
                <span className="text-sm font-bold text-[var(--agf-ink)]">
                  {idx + 1}. {stage.label}
                </span>
                <span className="text-2xl font-semibold text-[var(--agf-ink)]">
                  {stage.jumlah}
                </span>
                <span className="text-sm text-[var(--agf-ink)]">{stage.keterangan}</span>
              </button>
            );
          },
        )}

        <button
          type="button"
          onClick={() => {
            setStatus("belum_dibayar");
            resetCursor();
          }}
          className={cn(
            "flex min-h-[88px] flex-col items-start justify-between rounded-lg border p-4 text-left transition-colors",
            status === "belum_dibayar"
              ? "border-[var(--agf-cta)] bg-[var(--agf-surface)] ring-2 ring-[var(--agf-cta)]"
              : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
          )}
        >
          <span className="text-sm font-bold text-[var(--agf-ink)]">Belum dibayar</span>
          <span className="text-2xl font-semibold text-[var(--agf-ink)]">
            {summary?.belum_dibayar ?? 0}
          </span>
          <span className="text-sm text-[var(--agf-ink)]">Menunggu bayar</span>
        </button>
      </section>

      {/* Banner peringatan batas kirim */}
      {(summary?.terlambat ?? 0) > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--agf-error)] bg-[var(--agf-surface)] p-4"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle
              className="h-6 w-6 shrink-0 text-[var(--agf-error)]"
              aria-hidden="true"
            />
            <p className="text-base text-[var(--agf-ink)]">
              <strong>{summary?.terlambat} paket melewati batas kirim</strong> dan perlu segera
              diproses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBatas("sudah_lewat");
              resetCursor();
            }}
            className="inline-flex h-11 items-center rounded-full bg-[var(--agf-error)] px-4 text-sm font-bold text-[var(--agf-ink)]"
          >
            Lihat pesanan lewat batas
          </button>
        </div>
      )}

      {/* Panel filter berlapis */}
      <section
        aria-label="Filter daftar pesanan"
        className="flex flex-col gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 md:p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-28 text-sm font-bold text-[var(--agf-ink)]">Marketplace</span>
          {MARKETPLACE_OPTIONS.map((opt) => (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => {
                setKanal(opt.value);
                resetCursor();
              }}
              className={cn(
                "min-h-[44px] rounded-lg border px-4 text-sm font-bold transition-colors",
                kanal === opt.value
                  ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                  : "border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="w-28 text-sm font-bold text-[var(--agf-ink)]">Ekspedisi</span>
          {EKSPEDISI_OPTIONS.map((opt) => (
            <button
              key={opt.value || "all-eksp"}
              type="button"
              onClick={() => {
                setEkspedisi(opt.value);
                resetCursor();
              }}
              className={cn(
                "min-h-[44px] rounded-lg border px-3 text-sm font-bold transition-colors",
                ekspedisi === opt.value
                  ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                  : "border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-sm font-bold text-[var(--agf-ink)]">Batas kirim</span>
            {BATAS_OPTIONS.map((opt) => (
              <button
                key={opt.value || "all-batas"}
                type="button"
                onClick={() => {
                  setBatas(opt.value);
                  resetCursor();
                }}
                className={cn(
                  "min-h-[44px] rounded-lg border px-4 text-sm font-bold transition-colors",
                  batas === opt.value
                    ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                    : "border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="w-full lg:w-96">
            <label
              htmlFor="order-search-input"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Cari pesanan
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[var(--agf-ink)]"
                aria-hidden="true"
              />
              <input
                id="order-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  resetCursor();
                }}
                placeholder="Nomor pesanan, resi, pembeli, atau SKU"
                className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] pl-12 pr-4 text-base text-[var(--agf-ink)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Baris aksi massal */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-base font-bold text-[var(--agf-ink)]">
            <input
              type="checkbox"
              checked={allCurrentPageSelected}
              onChange={toggleSelectAllPage}
              className="h-5 w-5 rounded border-[var(--agf-border)]"
            />
            <span>Pilih semua di halaman ini ({selectedIds.size} dipilih)</span>
          </label>

          {/* Satu CTA utama per area: Cyan + teks Ink, tinggi 48px */}
          <button
            type="button"
            onClick={() => setAssignModalOpen(true)}
            disabled={selectedIds.size === 0 || status !== "diproses_admin"}
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
          >
            <Truck className="h-6 w-6" aria-hidden="true" />
            <span>Atur pengiriman</span>
          </button>

          {status === "sudah_diresi" && (
            <button
              type="button"
              disabled={selectedIds.size === 0}
              className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
            >
              <Package className="h-6 w-6" aria-hidden="true" />
              <span>Tandai packing</span>
            </button>
          )}
        </div>

        <p className="text-sm text-[var(--agf-ink)]">
          Menampilkan {orders.length} pesanan · batas kirim terdekat dulu
        </p>
      </div>

      {assignFeedback && (
        <div
          role="status"
          className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 text-base text-[var(--agf-ink)]"
        >
          {assignFeedback}
        </div>
      )}

      {assignModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih ekspedisi untuk atur pengiriman"
          className="flex flex-wrap items-end justify-between gap-4 rounded-lg border-2 border-[var(--agf-cta)] bg-[var(--agf-surface)] p-6"
        >
          <div>
            <label
              htmlFor="assign-eksp-select"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Ekspedisi untuk {selectedIds.size} pesanan terpilih
            </label>
            <select
              id="assign-eksp-select"
              value={assignEkspedisi}
              onChange={(e) => setAssignEkspedisi(e.target.value)}
              className="h-14 w-72 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
            >
              {EKSPEDISI_OPTIONS.filter(
                (e) => e.value !== "" && e.value !== "INSTANT_SAMEDAY",
              ).map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] px-6 text-base font-bold text-[var(--agf-ink)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleAssignSubmit}
              className="inline-flex h-12 items-center rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              Terbitkan resi uji
            </button>
          </div>
        </div>
      )}

      {/* Daftar kartu pesanan atau empty state */}
      {orders.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 py-14 text-center">
          <FlaskConical className="h-10 w-10 text-[var(--agf-ink)]" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
            Belum ada pesanan pada filter ini
          </h2>
          <p className="max-w-md text-base text-[var(--agf-ink)]">
            Jalankan Sinkronkan di Simulator untuk menghasilkan pesanan uji dari Shopee,
            TikTok, dan Tokopedia.
          </p>
          <Link
            href="/staf/simulator"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            Buka simulator kanal
          </Link>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 md:p-6"
            >
              {/* Header kartu pesanan */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--agf-border)] pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      aria-label={`Pilih pesanan ${order.id_asal}`}
                      checked={selectedIds.has(order.id)}
                      onChange={() => toggleSelectOrder(order.id)}
                      className="h-5 w-5"
                    />
                  </label>
                  <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-ink)] px-4 text-sm font-bold text-[var(--agf-surface)]">
                    {order.kanal.toUpperCase()}
                  </span>
                  <span className="text-sm font-bold text-[var(--agf-ink)]">
                    {order.toko.nama}
                  </span>
                  <Link
                    href={`/staf/pesanan/${order.id}`}
                    className="font-mono text-sm font-bold text-[var(--agf-ink)] underline"
                  >
                    {order.id_asal}
                  </Link>
                  {order.ada_tinjauan_terbuka && (
                    <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-warning)] px-4 text-sm font-bold text-[var(--agf-ink)]">
                      Perlu tinjauan SKU
                    </span>
                  )}
                </div>

                {order.terlambat && order.lewat_jam !== null && (
                  <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-error)] px-4 text-sm font-bold text-[var(--agf-ink)]">
                    Lewat {order.lewat_jam} jam
                  </span>
                )}
              </div>

              {/* Isi responsif: grid 5 kolom di desktop, kartu vertikal di mobile */}
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <p className="text-sm font-bold text-[var(--agf-ink)]">Produk</p>
                  <ul className="mt-2 flex flex-col gap-2">
                    {order.baris.map((line) => (
                      <li key={line.id} className="text-base text-[var(--agf-ink)]">
                        <span className="font-bold">{line.nama ?? line.listing_id_asal}</span>{" "}
                        ×{line.qty}
                        <p className="text-sm text-[var(--agf-ink)]">
                          SKU: {line.sku ?? "Belum dipetakan"}
                        </p>
                      </li>
                    ))}
                  </ul>
                  {order.catatan_tim && (
                    <p className="mt-3 rounded-lg bg-[var(--agf-canvas)] p-2 text-sm text-[var(--agf-ink)]">
                      <strong>Catatan tim:</strong> {order.catatan_tim}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-sm font-bold text-[var(--agf-ink)]">Pembayaran</p>
                  <p className="mt-2 text-base font-bold text-[var(--agf-ink)]">
                    {formatRupiah(order.pembayaran.total)}
                  </p>
                  <p className="text-sm text-[var(--agf-ink)]">{order.pembayaran.metode}</p>
                </div>

                <div>
                  <p className="text-sm font-bold text-[var(--agf-ink)]">Penerima & pengiriman</p>
                  <p className="mt-2 text-base text-[var(--agf-ink)]">{order.penerima.kota}</p>
                  <p className="text-sm text-[var(--agf-ink)]">{order.penerima.nama}</p>
                  <p className="text-sm text-[var(--agf-ink)]">
                    {order.pengiriman.ekspedisi ?? "Ekspedisi belum dipilih"}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-bold text-[var(--agf-ink)]">Waktu (WIB)</p>
                  <p className="mt-2 text-sm text-[var(--agf-ink)]">
                    Dibayar: {formatWib(order.waktu.dibayar)}
                  </p>
                  <p className="text-sm font-bold text-[var(--agf-ink)]">
                    Batas: {formatWib(order.batas_kirim)}
                  </p>
                </div>
              </div>
            </article>
          ))}

          {/* Cursor pagination */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={!cursor}
              onClick={() => setCursor(null)}
              className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] disabled:opacity-50"
            >
              Halaman pertama
            </button>
            <button
              type="button"
              disabled={!ordersQuery.data?.next_cursor}
              onClick={() => setCursor(ordersQuery.data?.next_cursor ?? null)}
              className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] disabled:opacity-50"
            >
              Halaman berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
