"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  FlaskConical,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  BatasFilter,
  OrderCardDto,
  OrderSummaryDto,
} from "@/modules/order-management/domain/types";
import { SUMMARY_STAGES } from "@/modules/order-management/domain/types";
import {
  demoAdvanceOrderStatus,
  demoAssignShipments,
  demoGetSummary,
  demoListOrders,
  demoRunSimulator,
} from "@/shared/demo/demo-store";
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
  { value: "JNT_EXPRESS", label: "J&T Express" },
  { value: "JNE_TRUCKING", label: "JNE Trucking" },
  { value: "SPX_SAMEDAY", label: "SPX Sameday" },
  { value: "JNT_CARGO", label: "J&T Cargo" },
  { value: "JNE_REGULER", label: "JNE Reguler" },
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

function isSamedayCourier(eksp: string | null): boolean {
  const lower = (eksp ?? "").toLowerCase();
  return lower.includes("same") || lower.includes("instant");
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
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const summaryQuery = useQuery<OrderSummaryDto>({
    queryKey: ["orders-summary", kanal],
    queryFn: async () => {
      try {
        const qs = kanal ? `?kanal=${encodeURIComponent(kanal)}` : "";
        const res = await fetch(`/api/v1/orders/summary${qs}`, {
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          setIsDemoMode(false);
          return (await res.json()) as OrderSummaryDto;
        }
      } catch {
        // Fallback ke prototype interaktif lokal
      }
      setIsDemoMode(true);
      return demoGetSummary(kanal || undefined);
    },
  });

  const ordersQuery = useQuery<{
    data: OrderCardDto[];
    next_cursor: string | null;
    limit: number;
    facets?: {
      byKanal: Record<string, number>;
      byEkspedisi: Record<string, number>;
      kurang24Jam: number;
      sudahLewat: number;
      adaCatatan: number;
    };
  }>({
    queryKey: ["orders-list", status, kanal, ekspedisi, batas, searchQuery, cursor],
    queryFn: async () => {
      try {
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
        if (res.ok) {
          setIsDemoMode(false);
          return (await res.json()) as {
            data: OrderCardDto[];
            next_cursor: string | null;
            limit: number;
          };
        }
      } catch {
        // Fallback ke prototype interaktif lokal
      }
      setIsDemoMode(true);
      return demoListOrders({
        status,
        kanal: kanal || undefined,
        ekspedisi: ekspedisi || undefined,
        batas,
        q: searchQuery,
      });
    },
  });

  const orders = useMemo(() => ordersQuery.data?.data ?? [], [ordersQuery.data]);
  const facets = ordersQuery.data?.facets;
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
      if (isDemoMode) {
        const run = demoRunSimulator({
          kanal: (kanal || "shopee") as "shopee" | "tiktok" | "tokopedia",
          tokoKode: `agf-sim-${kanal || "shopee"}`,
          skenario: "normal",
          jumlah: 2,
          seed: Math.floor(Date.now() / 1000) % 10000,
        });
        setFeedback({
          ok: true,
          text: `Sinkronisasi selesai: ${run.jumlahBaru} pesanan baru masuk ke Diproses Admin.`,
        });
      }
      await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
    } finally {
      setSyncing(false);
    }
  }

  async function handleAssignSubmit() {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setAssignModalOpen(false);

    if (isDemoMode) {
      const result = demoAssignShipments(ids, assignEkspedisi);
      setFeedback({
        ok: result.ringkasan.berhasil > 0,
        text: `Atur pengiriman selesai: ${result.ringkasan.berhasil} berhasil, ${result.ringkasan.gagal} gagal.`,
      });
      setSelectedIds(new Set());
      await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
      return;
    }

    const res = await fetch("/api/v1/shipments/assign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
        ...getAuthHeaders(),
      },
      body: JSON.stringify({
        pesanan_ids: ids,
        ekspedisi_kode: assignEkspedisi,
      }),
    });
    const json = (await res.json().catch(() => null)) as {
      ringkasan?: { berhasil: number; gagal: number };
      error?: { message?: string };
    } | null;

    if (res.ok && json?.ringkasan) {
      setFeedback({
        ok: true,
        text: `Atur pengiriman selesai: ${json.ringkasan.berhasil} berhasil, ${json.ringkasan.gagal} gagal.`,
      });
      setSelectedIds(new Set());
      await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
    } else {
      setFeedback({
        ok: false,
        text: json?.error?.message ?? "Gagal mengatur pengiriman.",
      });
    }
  }

  async function handleBulkPacking() {
    if (selectedIds.size === 0) return;
    if (isDemoMode) {
      for (const id of selectedIds) {
        demoAdvanceOrderStatus(id, "menunggu_pickup", "Packing selesai (massal)");
      }
      setFeedback({
        ok: true,
        text: `${selectedIds.size} pesanan dipindahkan ke Menunggu Pickup.`,
      });
      setSelectedIds(new Set());
      await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
    }
  }

  function resetCursor() {
    setCursor(null);
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Baris 1: Header ringkas persis screenshot */}
      <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
        <div>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            E-Commerce / <span className="font-bold text-[var(--agf-ink)]">Pesanan</span>
          </p>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">Pesanan</h1>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            Pesanan semua toko Shopee, TikTok, dan Tokopedia, dikerjakan dari kiri ke kanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/staf/simulator"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3.5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Panduan</span>
          </Link>

          <span className="hidden items-center gap-1.5 text-sm text-[var(--agf-ink-muted)] sm:inline-flex">
            <span
              className="h-2 w-2 rounded-full bg-[var(--agf-success)]"
              aria-hidden="true"
            />
            <span>Otomatis · pesanan terakhir masuk 1 menit lalu</span>
          </span>

          <button
            type="button"
            onClick={handleSyncClick}
            disabled={syncing}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-4 w-4", syncing && "animate-spin")}
              aria-hidden="true"
            />
            <span>{syncing ? "Menyinkronkan…" : "Sinkronkan"}</span>
          </button>
        </div>
      </div>

      {/* Baris 2: Summary bar 7 tahap ringkas & rapat persis screenshot */}
      <section aria-label="Ringkasan 7 tahap pesanan" className="grid grid-cols-1 gap-2.5 xl:grid-cols-12">
        <div className="grid grid-cols-2 divide-y divide-[var(--agf-border)] overflow-hidden rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-6 xl:col-span-10">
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
                    "relative flex items-start gap-2.5 px-3.5 py-3 text-left transition-colors",
                    active
                      ? "bg-[var(--agf-cta-tint)]"
                      : "bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      active
                        ? "bg-[var(--agf-cta)] text-[var(--agf-ink)]"
                        : "bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]",
                    )}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--agf-ink-muted)]">
                      {stage.label}
                    </p>
                    <p className="font-[var(--font-heading)] text-xl font-semibold leading-tight text-[var(--agf-ink)]">
                      {stage.jumlah.toLocaleString("id-ID")}
                    </p>
                    <p className="truncate text-xs text-[var(--agf-ink-muted)]">
                      {stage.keterangan}
                    </p>
                  </div>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--agf-cta)]"
                    />
                  )}
                </button>
              );
            },
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setStatus("belum_dibayar");
            resetCursor();
          }}
          className={cn(
            "relative flex flex-col justify-center rounded-lg border px-4 py-3 text-left transition-colors xl:col-span-2",
            status === "belum_dibayar"
              ? "border-[var(--agf-cta)] bg-[var(--agf-cta-tint)]"
              : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
          )}
        >
          <span className="text-xs font-bold text-[var(--agf-ink-muted)]">Belum Dibayar</span>
          <p className="font-[var(--font-heading)] text-xl font-semibold text-[var(--agf-ink)]">
            {(summary?.belum_dibayar ?? 0).toLocaleString("id-ID")}
          </p>
        </button>
      </section>

      {/* Baris 3: Strip tipis peringatan Instant/Sameday persis screenshot */}
      {(summary?.terlambat ?? 0) > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--agf-error)]/30 bg-[var(--agf-error-tint)] px-4 py-2 text-sm"
        >
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 shrink-0 text-[var(--agf-error)]" aria-hidden="true" />
            <p className="text-[var(--agf-ink)]">
              <strong>{summary?.terlambat} paket Instant / Sameday</strong> melewati batas kirim.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatus("diproses_admin");
              setBatas("sudah_lewat");
              resetCursor();
            }}
            className="inline-flex h-7 items-center rounded-md border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            Diproses Admin · {summary?.terlambat}
          </button>
        </div>
      )}

      {/* Baris 4: Filter berlapis ringkas persis screenshot */}
      <section
        aria-label="Filter daftar pesanan"
        className="flex flex-col gap-2.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-24 shrink-0 text-xs font-bold uppercase tracking-wide text-[var(--agf-ink-muted)]">
            Marketplace
          </span>
          {MARKETPLACE_OPTIONS.map((opt) => {
            const active = kanal === opt.value;
            const count =
              opt.value === ""
                ? Object.values(facets?.byKanal ?? {}).reduce((a, b) => a + b, 0)
                : (facets?.byKanal[opt.value] ?? 0);
            return (
              <button
                key={opt.value || "all"}
                type="button"
                onClick={() => {
                  setKanal(opt.value);
                  resetCursor();
                }}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm transition-colors",
                  active
                    ? "bg-[var(--agf-ink)] font-bold text-[var(--agf-surface)]"
                    : "bg-[var(--agf-canvas)] text-[var(--agf-ink)] hover:bg-[var(--agf-border)]/60",
                )}
              >
                <span>{opt.label}</span>
                {facets && (
                  <span className={active ? "opacity-80" : "text-[var(--agf-ink-muted)]"}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-24 shrink-0 text-xs font-bold uppercase tracking-wide text-[var(--agf-ink-muted)]">
            Ekspedisi
          </span>
          {EKSPEDISI_OPTIONS.map((opt) => {
            const active = ekspedisi === opt.value;
            return (
              <button
                key={opt.value || "all-eksp"}
                type="button"
                onClick={() => {
                  setEkspedisi(opt.value);
                  resetCursor();
                }}
                className={cn(
                  "inline-flex h-8 items-center rounded-md px-2.5 text-sm transition-colors",
                  active
                    ? "bg-[var(--agf-ink)] font-bold text-[var(--agf-surface)]"
                    : "bg-[var(--agf-canvas)] text-[var(--agf-ink)] hover:bg-[var(--agf-border)]/60",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-24 shrink-0 text-xs font-bold uppercase tracking-wide text-[var(--agf-ink-muted)]">
              Batas kirim
            </span>
            {BATAS_OPTIONS.map((opt) => {
              const active = batas === opt.value;
              const badgeCount =
                opt.value === "kurang_24_jam"
                  ? facets?.kurang24Jam
                  : opt.value === "sudah_lewat"
                    ? facets?.sudahLewat
                    : opt.value === "ada_catatan"
                      ? facets?.adaCatatan
                      : undefined;
              return (
                <button
                  key={opt.value || "all-batas"}
                  type="button"
                  onClick={() => {
                    setBatas(opt.value);
                    resetCursor();
                  }}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-md px-3 text-sm transition-colors",
                    active
                      ? "bg-[var(--agf-ink)] font-bold text-[var(--agf-surface)]"
                      : opt.value === "kurang_24_jam"
                        ? "bg-[var(--agf-warning-tint)] text-[var(--agf-ink)]"
                        : opt.value === "sudah_lewat"
                          ? "bg-[var(--agf-error-tint)] text-[var(--agf-ink)]"
                          : "bg-[var(--agf-canvas)] text-[var(--agf-ink)] hover:bg-[var(--agf-border)]/60",
                  )}
                >
                  <span>{opt.label}</span>
                  {badgeCount !== undefined && badgeCount > 0 && <span>· {badgeCount}</span>}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="order-search-input" className="sr-only">
              Cari nomor pesanan, resi, pembeli, atau SKU
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--agf-ink-muted)]"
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
              placeholder="Cari nomor pesanan, resi, pembeli, SKU"
              className="h-9 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] pl-9 pr-3 text-sm text-[var(--agf-ink)] placeholder:text-[var(--agf-ink-muted)] focus:bg-[var(--agf-surface)]"
            />
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold text-[var(--agf-ink)]",
            feedback.ok
              ? "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
              : "border-[var(--agf-error)] bg-[var(--agf-error-tint)]",
          )}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--agf-success)]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--agf-error)]" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {assignModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih ekspedisi untuk atur pengiriman"
          className="flex flex-wrap items-end justify-between gap-3 rounded-lg border-2 border-[var(--agf-cta)] bg-[var(--agf-surface)] p-4"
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
              className="h-11 w-64 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm text-[var(--agf-ink)]"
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
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="inline-flex h-11 items-center rounded-lg border border-[var(--agf-border)] px-4 text-sm font-bold text-[var(--agf-ink)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleAssignSubmit}
              className="inline-flex h-11 items-center rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              Terbitkan resi uji
            </button>
          </div>
        </div>
      )}

      {/* Baris 5: Tabel / Kartu Pesanan persis screenshot */}
      <section className="overflow-hidden rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)]">
        {/* Toolbar pilih semua + CTA utama Cyan */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--agf-border)] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-[var(--agf-ink)]">
              <input
                type="checkbox"
                checked={allCurrentPageSelected}
                onChange={toggleSelectAllPage}
                className="h-4 w-4 rounded border-[var(--agf-border)]"
              />
              <span>
                Pilih semua di halaman ini
                {selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
              </span>
            </label>

            {status === "diproses_admin" && (
              <button
                type="button"
                onClick={() => setAssignModalOpen(true)}
                disabled={selectedIds.size === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <Truck className="h-4 w-4" aria-hidden="true" />
                <span>Atur Pengiriman</span>
              </button>
            )}

            {status === "sudah_diresi" && (
              <button
                type="button"
                onClick={handleBulkPacking}
                disabled={selectedIds.size === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <Package className="h-4 w-4" aria-hidden="true" />
                <span>Tandai Packing</span>
              </button>
            )}
          </div>

          <span className="text-xs text-[var(--agf-ink-muted)]">
            {orders.length > 0
              ? `1–${orders.length} dari ${orders.length} · batas kirim terdekat dulu`
              : "0 pesanan"}
          </span>
        </div>

        {/* Header kolom desktop */}
        {orders.length > 0 && (
          <div className="hidden border-b border-[var(--agf-border)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--agf-ink-muted)] lg:grid lg:grid-cols-12 lg:gap-4">
            <div className="lg:col-span-5">Produk</div>
            <div className="lg:col-span-2">Pembayaran</div>
            <div className="lg:col-span-2">Penerima</div>
            <div className="lg:col-span-1">Pengiriman</div>
            <div className="lg:col-span-2 text-right">Waktu</div>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <FlaskConical className="h-8 w-8 text-[var(--agf-ink-muted)]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[var(--agf-ink)]">
              Belum ada pesanan pada tahap ini
            </h2>
            <p className="max-w-md text-sm text-[var(--agf-ink-muted)]">
              Klik Sinkronkan atau buka Simulator Kanal untuk menghasilkan pesanan uji.
            </p>
            <Link
              href="/staf/simulator"
              className="inline-flex h-11 items-center rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              Buka simulator kanal
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--agf-border)]">
            {orders.map((order) => (
              <article key={order.id}>
                {/* Strip header kartu ramping persis screenshot */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--agf-canvas)]/70 px-4 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label={`Pilih pesanan ${order.id_asal}`}
                      checked={selectedIds.has(order.id)}
                      onChange={() => toggleSelectOrder(order.id)}
                      className="h-4 w-4"
                    />
                    <span className="inline-flex h-6 items-center rounded bg-[var(--agf-ink)] px-2 text-xs font-bold text-[var(--agf-surface)]">
                      {order.kanal.toUpperCase()}
                    </span>
                    <span className="text-sm font-bold text-[var(--agf-ink)]">
                      {order.toko.nama}
                    </span>
                    <Link
                      href={`/staf/pesanan/${order.id}`}
                      className="font-mono text-sm text-[var(--agf-ink-muted)] hover:text-[var(--agf-ink)] hover:underline"
                    >
                      {order.id_asal}
                    </Link>

                    {isSamedayCourier(order.pengiriman.ekspedisi) && (
                      <span className="inline-flex h-6 items-center gap-1 rounded bg-[var(--agf-accent)] px-2 text-xs font-bold text-white">
                        <Zap className="h-3 w-3" aria-hidden="true" />
                        <span>Sameday</span>
                      </span>
                    )}

                    {order.ada_tinjauan_terbuka && (
                      <Link
                        href="/staf/tinjauan"
                        className="inline-flex h-6 items-center gap-1 rounded bg-[var(--agf-warning)] px-2 text-xs font-bold text-[var(--agf-ink)]"
                      >
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        <span>Tinjauan SKU</span>
                      </Link>
                    )}
                  </div>

                  {order.terlambat && order.lewat_jam !== null && (
                    <span className="inline-flex h-6 items-center rounded-full bg-[var(--agf-error-tint)] px-2.5 text-xs font-bold text-[var(--agf-error)]">
                      Lewat {order.lewat_jam} jam
                    </span>
                  )}
                </div>

                {/* Baris isi 5 kolom persis screenshot */}
                <div className="grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-2 lg:grid-cols-12 lg:items-center">
                  {/* Produk */}
                  <div className="flex flex-col gap-2 lg:col-span-5">
                    {order.baris.map((line) => (
                      <div key={line.id} className="flex items-center gap-2.5">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--agf-border)] bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]">
                          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[var(--agf-ink)]">
                            {line.nama ?? line.listing_id_asal}
                          </p>
                          <p className="truncate font-mono text-xs text-[var(--agf-ink-muted)]">
                            {line.sku ?? line.listing_id_asal}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-[var(--agf-ink)]">
                          ×{line.qty}
                        </span>
                      </div>
                    ))}

                    {order.catatan_tim && (
                      <div className="flex items-center gap-1.5 rounded bg-[var(--agf-canvas)] px-2.5 py-1.5 text-xs text-[var(--agf-ink-muted)]">
                        <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong className="text-[var(--agf-ink)]">Catatan tim:</strong>{" "}
                          {order.catatan_tim}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Pembayaran */}
                  <div className="lg:col-span-2">
                    <p className="text-sm font-bold text-[var(--agf-ink)]">
                      {formatRupiah(order.pembayaran.total)}
                    </p>
                    <p className="text-xs text-[var(--agf-ink-muted)]">
                      {order.pembayaran.metode}
                    </p>
                  </div>

                  {/* Penerima */}
                  <div className="lg:col-span-2">
                    <p className="text-sm font-bold text-[var(--agf-ink)]">
                      {order.penerima.kota}
                    </p>
                    <p className="text-xs text-[var(--agf-ink-muted)]">
                      {order.penerima.nama}
                    </p>
                  </div>

                  {/* Pengiriman */}
                  <div className="lg:col-span-1">
                    <p className="text-sm font-bold text-[var(--agf-ink)]">
                      {order.pengiriman.ekspedisi ?? "—"}
                    </p>
                    <p className="truncate font-mono text-xs text-[var(--agf-ink-muted)]">
                      {order.pengiriman.resi ?? "Belum diatur"}
                    </p>
                  </div>

                  {/* Waktu + ikon lihat detail */}
                  <div className="flex items-center justify-between gap-2 lg:col-span-2 lg:justify-end lg:text-right">
                    <div>
                      <p className="text-xs text-[var(--agf-ink-muted)]">
                        Dibayar <span className="text-[var(--agf-ink)]">{formatWib(order.waktu.dibayar)}</span>
                      </p>
                      <p className="text-xs text-[var(--agf-ink-muted)]">
                        Batas <strong className="text-[var(--agf-ink)]">{formatWib(order.batas_kirim)}</strong>
                      </p>
                    </div>
                    <Link
                      href={`/staf/pesanan/${order.id}`}
                      aria-label={`Lihat detail pesanan ${order.id_asal}`}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--agf-border)] text-[var(--agf-ink-muted)] hover:bg-[var(--agf-canvas)] hover:text-[var(--agf-ink)]"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Cursor pagination */}
        {orders.length > 0 && (ordersQuery.data?.next_cursor || cursor) && (
          <div className="flex items-center justify-between border-t border-[var(--agf-border)] px-4 py-3">
            <button
              type="button"
              disabled={!cursor}
              onClick={() => setCursor(null)}
              className="inline-flex h-9 items-center rounded-lg border border-[var(--agf-border)] px-4 text-sm font-bold text-[var(--agf-ink)] disabled:opacity-45"
            >
              Halaman pertama
            </button>
            <button
              type="button"
              disabled={!ordersQuery.data?.next_cursor}
              onClick={() => setCursor(ordersQuery.data?.next_cursor ?? null)}
              className="inline-flex h-9 items-center rounded-lg border border-[var(--agf-border)] px-4 text-sm font-bold text-[var(--agf-ink)] disabled:opacity-45"
            >
              Halaman berikutnya
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
