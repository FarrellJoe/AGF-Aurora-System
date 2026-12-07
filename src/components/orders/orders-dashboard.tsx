"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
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
  resetDemoState,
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
          text: `Sinkronisasi selesai (Run #${run.id}): ${run.jumlahBaru} pesanan baru masuk ke Diproses Admin.`,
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
        text: `Atur pengiriman selesai: ${result.ringkasan.berhasil} berhasil diterbitkan resi uji, ${result.ringkasan.gagal} gagal.`,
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

  async function handleResetDemo() {
    resetDemoState();
    setSelectedIds(new Set());
    setFeedback({ ok: true, text: "Data prototype dikembalikan ke kondisi awal." });
    await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
  }

  function resetCursor() {
    setCursor(null);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header halaman persis tata letak screenshot */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <nav aria-label="Breadcrumb" className="text-sm text-[var(--agf-ink-muted)]">
            AGF / E-Commerce / <span className="font-bold text-[var(--agf-ink)]">Pesanan</span>
          </nav>
          <h1 className="mt-1 text-3xl font-semibold text-[var(--agf-ink)]">Pesanan</h1>
          <p className="mt-1 text-base text-[var(--agf-ink-muted)]">
            Pesanan semua toko Shopee, TikTok, dan Tokopedia, dikerjakan dari kiri ke kanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/staf/simulator"
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-5 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-canvas)]"
          >
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <span>Panduan</span>
          </Link>

          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm text-[var(--agf-ink-muted)]">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[var(--agf-success)]"
              aria-hidden="true"
            />
            <span>Otomatis · sinkron terakhir baru saja</span>
          </span>

          <button
            type="button"
            onClick={handleSyncClick}
            disabled={syncing}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] shadow-xs transition-colors hover:bg-[var(--agf-canvas)] disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-5 w-5", syncing && "animate-spin")}
              aria-hidden="true"
            />
            <span>{syncing ? "Menyinkronkan…" : "Sinkronkan"}</span>
          </button>
        </div>
      </div>

      {/* Info Mode Prototype Interaktif */}
      {isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-cta-tint)] px-4 py-3 text-sm text-[var(--agf-ink)]">
          <p>
            <strong>Mode Prototype Interaktif</strong> — menampilkan data uji lokal agar seluruh
            alur (filter, atur pengiriman, scan QR resi, pemetaan SKU, simulator) dapat langsung
            dicoba tanpa database eksternal.
          </p>
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset data contoh</span>
          </button>
        </div>
      )}

      {/* Summary bar 7 tahap — desain kartu terhubung persis screenshot */}
      <section aria-label="Ringkasan 7 tahap pesanan" className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="grid grid-cols-2 divide-y divide-[var(--agf-border)] overflow-hidden rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] shadow-xs sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-6 xl:col-span-10">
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
                    "relative flex min-h-[104px] flex-col justify-between p-4 text-left transition-colors",
                    active
                      ? "bg-[var(--agf-cta-tint)]"
                      : "bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                        active
                          ? "bg-[var(--agf-cta)] text-[var(--agf-ink)]"
                          : "bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]",
                      )}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm font-bold text-[var(--agf-ink)]">
                      {stage.label}
                    </span>
                  </div>

                  <p className="mt-2 font-[var(--font-heading)] text-2xl font-semibold text-[var(--agf-ink)]">
                    {stage.jumlah.toLocaleString("id-ID")}
                  </p>
                  <p className="text-sm text-[var(--agf-ink-muted)]">{stage.keterangan}</p>

                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 bg-[var(--agf-cta)]"
                    />
                  )}
                </button>
              );
            },
          )}
        </div>

        {/* Kartu ke-7: Belum Dibayar */}
        <button
          type="button"
          onClick={() => {
            setStatus("belum_dibayar");
            resetCursor();
          }}
          className={cn(
            "relative flex min-h-[104px] flex-col justify-between rounded-xl border p-4 text-left shadow-xs transition-colors xl:col-span-2",
            status === "belum_dibayar"
              ? "border-[var(--agf-cta)] bg-[var(--agf-cta-tint)]"
              : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
          )}
        >
          <span className="text-sm font-bold text-[var(--agf-ink)]">Belum Dibayar</span>
          <p className="mt-2 font-[var(--font-heading)] text-2xl font-semibold text-[var(--agf-ink)]">
            {(summary?.belum_dibayar ?? 0).toLocaleString("id-ID")}
          </p>
          <p className="text-sm text-[var(--agf-ink-muted)]">Menunggu bayar</p>
          {status === "belum_dibayar" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-1 rounded-b-xl bg-[var(--agf-cta)]"
            />
          )}
        </button>
      </section>

      {/* Banner peringatan Instant / Sameday lewat batas */}
      {(summary?.terlambat ?? 0) > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--agf-error)]/40 bg-[var(--agf-error-tint)] px-5 py-3.5"
        >
          <div className="flex items-center gap-3">
            <Zap
              className="h-6 w-6 shrink-0 text-[var(--agf-error)]"
              aria-hidden="true"
            />
            <p className="text-base text-[var(--agf-ink)]">
              <strong>{summary?.terlambat} paket Instant / Sameday</strong> melewati batas kirim
              dan perlu segera diproses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatus("diproses_admin");
              setBatas("sudah_lewat");
              resetCursor();
            }}
            className="inline-flex h-9 items-center rounded-full bg-[var(--agf-error)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-opacity hover:opacity-90"
          >
            Filter lewat batas ({summary?.terlambat})
          </button>
        </div>
      )}

      {/* Panel filter berlapis 3 baris terstruktur */}
      <section
        aria-label="Filter daftar pesanan"
        className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5 shadow-xs"
      >
        {/* Baris Marketplace */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-28 shrink-0 text-sm font-bold uppercase tracking-wide text-[var(--agf-ink-muted)]">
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
                  "inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-sm font-bold transition-colors",
                  active
                    ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                    : "border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                )}
              >
                <span>{opt.label}</span>
                {facets && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-sm",
                      active
                        ? "bg-[var(--agf-surface)]/20 text-[var(--agf-surface)]"
                        : "bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]",
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Baris Ekspedisi */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--agf-border)] pt-3">
          <span className="w-28 shrink-0 text-sm font-bold uppercase tracking-wide text-[var(--agf-ink-muted)]">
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
                  "inline-flex min-h-[44px] items-center rounded-lg border px-3.5 text-sm font-bold transition-colors",
                  active
                    ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                    : "border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Baris Batas Kirim + Pencarian */}
        <div className="flex flex-col justify-between gap-4 border-t border-[var(--agf-border)] pt-3 lg:flex-row lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 shrink-0 text-sm font-bold uppercase tracking-wide text-[var(--agf-ink-muted)]">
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
                    "inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-sm font-bold transition-colors",
                    active
                      ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                      : opt.value === "kurang_24_jam"
                        ? "border-[var(--agf-warning)]/50 bg-[var(--agf-warning-tint)] text-[var(--agf-ink)]"
                        : opt.value === "sudah_lewat"
                          ? "border-[var(--agf-error)]/40 bg-[var(--agf-error-tint)] text-[var(--agf-ink)]"
                          : "border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                  )}
                >
                  <span>{opt.label}</span>
                  {badgeCount !== undefined && badgeCount > 0 && (
                    <span className="font-bold">· {badgeCount}</span>
                  )}
                </button>
              );
            })}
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
                className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[var(--agf-ink-muted)]"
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
                className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] pl-12 pr-4 text-base text-[var(--agf-ink)] placeholder:text-[var(--agf-ink-muted)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Feedback notifikasi aksi */}
      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-3 rounded-xl border px-5 py-3.5 text-base text-[var(--agf-ink)]",
            feedback.ok
              ? "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
              : "border-[var(--agf-error)] bg-[var(--agf-error-tint)]",
          )}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-6 w-6 shrink-0 text-[var(--agf-success)]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-6 w-6 shrink-0 text-[var(--agf-error)]" aria-hidden="true" />
          )}
          <p className="font-bold">{feedback.text}</p>
        </div>
      )}

      {/* Modal Atur Pengiriman */}
      {assignModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih ekspedisi untuk atur pengiriman"
          className="flex flex-wrap items-end justify-between gap-4 rounded-xl border-2 border-[var(--agf-cta)] bg-[var(--agf-surface)] p-6 shadow-md"
        >
          <div>
            <label
              htmlFor="assign-eksp-select"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Pilih ekspedisi untuk {selectedIds.size} pesanan terpilih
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
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleAssignSubmit}
              className="inline-flex h-12 items-center rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              Terbitkan resi uji
            </button>
          </div>
        </div>
      )}

      {/* Container Daftar Pesanan */}
      <section className="overflow-hidden rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] shadow-xs">
        {/* Toolbar Aksi Massal */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--agf-border)] px-5 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-base font-bold text-[var(--agf-ink)]">
              <input
                type="checkbox"
                checked={allCurrentPageSelected}
                onChange={toggleSelectAllPage}
                className="h-5 w-5 rounded border-[var(--agf-border)]"
              />
              <span>
                Pilih semua di halaman ini
                {selectedIds.size > 0 ? ` (${selectedIds.size} dipilih)` : ""}
              </span>
            </label>

            {/* Satu CTA utama Cyan + teks Ink, tinggi 48 px, radius 8 px */}
            {status === "diproses_admin" && (
              <button
                type="button"
                onClick={() => setAssignModalOpen(true)}
                disabled={selectedIds.size === 0}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <Truck className="h-5 w-5" aria-hidden="true" />
                <span>Atur pengiriman</span>
              </button>
            )}

            {status === "sudah_diresi" && (
              <button
                type="button"
                onClick={handleBulkPacking}
                disabled={selectedIds.size === 0}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <Package className="h-5 w-5" aria-hidden="true" />
                <span>Tandai packing selesai</span>
              </button>
            )}
          </div>

          <p className="text-sm text-[var(--agf-ink-muted)]">
            {orders.length > 0
              ? `1–${orders.length} pesanan · batas kirim terdekat dulu`
              : "0 pesanan"}
          </p>
        </div>

        {/* Header kolom desktop */}
        {orders.length > 0 && (
          <div className="hidden border-b border-[var(--agf-border)] bg-[var(--agf-canvas)] px-5 py-3 text-sm font-bold uppercase tracking-wide text-[var(--agf-ink-muted)] lg:grid lg:grid-cols-12 lg:gap-4">
            <div className="lg:col-span-5">Produk</div>
            <div className="lg:col-span-2">Pembayaran</div>
            <div className="lg:col-span-2">Penerima</div>
            <div className="lg:col-span-1">Pengiriman</div>
            <div className="lg:col-span-2 text-right">Waktu (WIB)</div>
          </div>
        )}

        {/* Daftar kartu pesanan atau empty state */}
        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[var(--agf-canvas)] text-[var(--agf-ink)]">
              <FlaskConical className="h-8 w-8" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
              Belum ada pesanan pada tahap ini
            </h2>
            <p className="max-w-md text-base text-[var(--agf-ink-muted)]">
              Jalankan Sinkronkan di Simulator Kanal untuk menghasilkan pesanan uji dari
              Shopee, TikTok, dan Tokopedia.
            </p>
            <Link
              href="/staf/simulator"
              className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              Buka simulator kanal
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--agf-border)]">
            {orders.map((order) => (
              <article key={order.id} className="transition-colors hover:bg-[var(--agf-canvas)]/40">
                {/* Strip header kartu per pesanan */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--agf-canvas)]/70 px-5 py-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                      <input
                        type="checkbox"
                        aria-label={`Pilih pesanan ${order.id_asal}`}
                        checked={selectedIds.has(order.id)}
                        onChange={() => toggleSelectOrder(order.id)}
                        className="h-5 w-5"
                      />
                    </label>

                    <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-ink)] px-3.5 text-sm font-bold text-[var(--agf-surface)]">
                      {order.kanal.toUpperCase()}
                    </span>

                    <span className="text-sm font-bold text-[var(--agf-ink)]">
                      {order.toko.nama}
                    </span>

                    <Link
                      href={`/staf/pesanan/${order.id}`}
                      className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[var(--agf-ink)] underline decoration-[var(--agf-cta)] underline-offset-4 hover:text-[var(--agf-cta-hover)]"
                    >
                      <span>{order.id_asal}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    {isSamedayCourier(order.pengiriman.ekspedisi) && (
                      <span className="inline-flex h-9 items-center gap-1 rounded-full bg-[var(--agf-accent)] px-3.5 text-sm font-bold text-white">
                        <Zap className="h-4 w-4" aria-hidden="true" />
                        <span>Sameday</span>
                      </span>
                    )}

                    {order.ada_tinjauan_terbuka && (
                      <Link
                        href="/staf/tinjauan"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--agf-warning)] px-3.5 text-sm font-bold text-[var(--agf-ink)]"
                      >
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        <span>Perlu tinjauan SKU</span>
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {order.terlambat && order.lewat_jam !== null ? (
                      <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-error)] px-3.5 text-sm font-bold text-[var(--agf-ink)]">
                        Lewat {order.lewat_jam} jam
                      </span>
                    ) : (
                      <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-success-tint)] px-3.5 text-sm font-bold text-[var(--agf-ink)]">
                        {order.status_label}
                      </span>
                    )}
                  </div>
                </div>

                {/* Isi baris kartu — 12 kolom di desktop, vertikal rapi di mobile */}
                <div className="grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-2 lg:grid-cols-12 lg:items-start">
                  {/* Produk */}
                  <div className="flex flex-col gap-3 lg:col-span-5">
                    {order.baris.map((line) => (
                      <div key={line.id} className="flex items-start gap-3">
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] text-[var(--agf-ink)]">
                          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold text-[var(--agf-ink)]">
                            {line.nama ?? line.listing_id_asal}{" "}
                            <span className="font-normal text-[var(--agf-ink-muted)]">
                              ×{line.qty}
                            </span>
                          </p>
                          <span className="mt-1 inline-flex rounded bg-[var(--agf-canvas)] px-2 py-0.5 font-mono text-sm text-[var(--agf-ink-muted)]">
                            {line.sku ?? `Listing: ${line.listing_id_asal}`}
                          </span>
                        </div>
                      </div>
                    ))}

                    {order.catatan_tim && (
                      <div className="flex items-start gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-3 py-2 text-sm text-[var(--agf-ink)]">
                        <MessageSquare
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--agf-ink-muted)]"
                          aria-hidden="true"
                        />
                        <span>
                          <strong>Catatan tim:</strong> {order.catatan_tim}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Pembayaran */}
                  <div className="lg:col-span-2">
                    <p className="text-sm font-bold text-[var(--agf-ink-muted)] lg:hidden">
                      Pembayaran
                    </p>
                    <p className="text-base font-bold text-[var(--agf-ink)]">
                      {formatRupiah(order.pembayaran.total)}
                    </p>
                    <p className="text-sm text-[var(--agf-ink-muted)]">
                      {order.pembayaran.metode}
                    </p>
                  </div>

                  {/* Penerima */}
                  <div className="lg:col-span-2">
                    <p className="text-sm font-bold text-[var(--agf-ink-muted)] lg:hidden">
                      Penerima
                    </p>
                    <p className="text-base font-bold text-[var(--agf-ink)]">
                      {order.penerima.kota}
                    </p>
                    <p className="text-sm text-[var(--agf-ink-muted)]">
                      {order.penerima.nama} · {order.penerima.hp}
                    </p>
                  </div>

                  {/* Pengiriman */}
                  <div className="lg:col-span-1">
                    <p className="text-sm font-bold text-[var(--agf-ink-muted)] lg:hidden">
                      Pengiriman
                    </p>
                    <p className="text-sm font-bold text-[var(--agf-ink)]">
                      {order.pengiriman.ekspedisi ?? "Belum dipilih"}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-sm text-[var(--agf-ink-muted)]">
                      {order.pengiriman.resi ?? "Belum diatur"}
                    </p>
                  </div>

                  {/* Waktu + Aksi Detail */}
                  <div className="flex flex-col gap-2 lg:col-span-2 lg:items-end lg:text-right">
                    <div>
                      <p className="text-sm text-[var(--agf-ink-muted)]">
                        Dibayar: <span className="text-[var(--agf-ink)]">{formatWib(order.waktu.dibayar)}</span>
                      </p>
                      <p className="text-sm font-bold text-[var(--agf-ink)]">
                        Batas: {formatWib(order.batas_kirim)}
                      </p>
                    </div>
                    <Link
                      href={`/staf/pesanan/${order.id}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3.5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
                    >
                      <span>Detail</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Cursor pagination */}
        {orders.length > 0 && (
          <div className="flex items-center justify-between border-t border-[var(--agf-border)] px-5 py-4">
            <button
              type="button"
              disabled={!cursor}
              onClick={() => setCursor(null)}
              className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] disabled:opacity-45"
            >
              Halaman pertama
            </button>
            <button
              type="button"
              disabled={!ordersQuery.data?.next_cursor}
              onClick={() => setCursor(ordersQuery.data?.next_cursor ?? null)}
              className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] disabled:opacity-45"
            >
              Halaman berikutnya
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
