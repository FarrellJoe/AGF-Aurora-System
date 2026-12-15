"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Eye,
  Filter,
  FlaskConical,
  MessageSquare,
  PackageCheck,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Truck,
  UserCheck,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChannelBadge, ChannelIcon } from "@/components/ui/channel-badge";
import type {
  BatasFilter,
  OrderCardDto,
  OrderSummaryDto,
} from "@/modules/order-management/domain/types";
import { SUMMARY_STAGES } from "@/modules/order-management/domain/types";
import {
  canAccessSimulatorModule,
  canExecuteFulfillment,
} from "@/modules/auth-access/domain/portal-rbac";
import { useStaffSession } from "@/shared/auth/role-session";
import {
  demoAdvanceOrderStatus,
  demoAssignShipments,
  demoGetSummary,
  demoListOrders,
  demoRunSimulator,
  demoScanResi,
} from "@/shared/demo/demo-store";
import { cn } from "@/shared/utils/cn";

const STAGE_STYLE: Readonly<
  Record<
    string,
    {
      icon: typeof ClipboardCheck;
      barColor: string;
      badgeBg: string;
      badgeText: string;
      activeTint: string;
      dotBg: string;
    }
  >
> = {
  diproses_admin: {
    icon: ClipboardCheck,
    barColor: "bg-[var(--agf-cta)]",
    badgeBg: "bg-[var(--agf-cta-tint)]",
    badgeText: "text-[var(--agf-ink)]",
    activeTint: "bg-[var(--agf-cta-tint)]",
    dotBg: "bg-[var(--agf-cta)] text-[var(--agf-ink)]",
  },
  menunggu_diresi: {
    icon: QrCode,
    barColor: "bg-[var(--agf-warning)]",
    badgeBg: "bg-[var(--agf-warning-tint)]",
    badgeText: "text-[var(--agf-ink)]",
    activeTint: "bg-[var(--agf-warning-tint)]",
    dotBg: "bg-[var(--agf-warning)] text-[var(--agf-ink)]",
  },
  sudah_diresi: {
    icon: PackageCheck,
    barColor: "bg-[var(--agf-accent)]",
    badgeBg: "bg-[var(--agf-accent-tint)]",
    badgeText: "text-[var(--agf-ink)]",
    activeTint: "bg-[var(--agf-accent-tint)]",
    dotBg: "bg-[var(--agf-accent)] text-white",
  },
  menunggu_pickup: {
    icon: Clock,
    barColor: "bg-[var(--agf-cta-hover)]",
    badgeBg: "bg-[var(--agf-cta-tint)]",
    badgeText: "text-[var(--agf-cta-hover)]",
    activeTint: "bg-[var(--agf-cta-tint)]",
    dotBg: "bg-[var(--agf-cta-hover)] text-white",
  },
  dikirim: {
    icon: Truck,
    barColor: "bg-[var(--agf-success)]",
    badgeBg: "bg-[var(--agf-success-tint)]",
    badgeText: "text-[var(--agf-ink)]",
    activeTint: "bg-[var(--agf-success-tint)]",
    dotBg: "bg-[var(--agf-success)] text-[var(--agf-ink)]",
  },
  selesai: {
    icon: CheckCircle2,
    barColor: "bg-[var(--agf-success)]",
    badgeBg: "bg-[var(--agf-success)]",
    badgeText: "text-[var(--agf-ink)]",
    activeTint: "bg-[var(--agf-success-tint)]",
    dotBg: "bg-[var(--agf-success)] text-[var(--agf-ink)]",
  },
  belum_dibayar: {
    icon: CreditCard,
    barColor: "bg-[var(--agf-error)]",
    badgeBg: "bg-[var(--agf-error-tint)]",
    badgeText: "text-[var(--agf-ink)]",
    activeTint: "bg-[var(--agf-error-tint)]",
    dotBg: "bg-[var(--agf-error)] text-[var(--agf-ink)]",
  },
};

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
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  // Default aman: mengikuti ekspedisi yang sudah ditentukan marketplace/pembeli
  const [assignEkspedisi, setAssignEkspedisi] = useState("SESUAI_PESANAN");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    targetStage?: string;
  } | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const { session } = useStaffSession();
  const canFulfill = canExecuteFulfillment(session);
  const canOpenSim = canAccessSimulatorModule(session);
  const isLiveSession = session?.mode === "live";

  const summaryQuery = useQuery<OrderSummaryDto>({
    queryKey: ["orders-summary", kanal, session?.mode],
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
        if (isLiveSession) {
          throw new Error("Gagal memuat ringkasan pesanan dari server live.");
        }
      } catch (err) {
        if (isLiveSession) throw err;
        // Fallback ke prototype interaktif lokal khusus mode demo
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
    queryKey: ["orders-list", status, kanal, ekspedisi, batas, searchQuery, cursor, session?.mode],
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
        if (isLiveSession) {
          throw new Error("Gagal memuat daftar pesanan dari server live.");
        }
      } catch (err) {
        if (isLiveSession) throw err;
        // Fallback ke prototype interaktif lokal khusus mode demo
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

  async function refreshAll() {
    await Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]);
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
          targetStage: "diproses_admin",
          text: `Sinkronisasi selesai: ${run.jumlahBaru} pesanan baru masuk ke Diproses Admin.`,
        });
      }
      await refreshAll();
    } finally {
      setSyncing(false);
    }
  }

  async function executeAssign(ids: number[], ekspedisiKode: string) {
    if (ids.length === 0) return;

    if (isDemoMode) {
      const result = demoAssignShipments(ids, ekspedisiKode);
      const firstErr = result.hasil.find((h) => h.status === "gagal")?.error?.message;
      setFeedback({
        ok: result.ringkasan.berhasil > 0 && result.ringkasan.gagal === 0,
        targetStage: "menunggu_diresi",
        text:
          result.ringkasan.gagal > 0 && firstErr
            ? `Atur pengiriman: ${result.ringkasan.berhasil} berhasil, ${result.ringkasan.gagal} gagal (${firstErr}).`
            : `Berhasil mengatur pengiriman ${result.ringkasan.berhasil} pesanan → pindah ke Menunggu Diresi.`,
      });
      setSelectedIds(new Set());
      await refreshAll();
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
        ekspedisi_kode: ekspedisiKode,
      }),
    });
    const json = (await res.json().catch(() => null)) as {
      ringkasan?: { berhasil: number; gagal: number };
      error?: { message?: string };
    } | null;

    if (res.ok && json?.ringkasan) {
      setFeedback({
        ok: json.ringkasan.berhasil > 0,
        targetStage: "menunggu_diresi",
        text: `Atur pengiriman: ${json.ringkasan.berhasil} berhasil, ${json.ringkasan.gagal} gagal.`,
      });
      setSelectedIds(new Set());
      await refreshAll();
    } else {
      setFeedback({
        ok: false,
        text: json?.error?.message ?? "Gagal mengatur pengiriman.",
      });
    }
  }

  async function handleQuickStep(order: OrderCardDto) {
    if (order.status === "diproses_admin") {
      await executeAssign([order.id], "SESUAI_PESANAN");
      return;
    }
    if (order.status === "menunggu_diresi" && order.pengiriman.resi) {
      if (isDemoMode) {
        const scan = demoScanResi(order.pengiriman.resi);
        setFeedback({
          ok: scan.ok,
          targetStage: "sudah_diresi",
          text: scan.ok
            ? `QR Resi ${order.pengiriman.resi} dipindai → pindah ke Sudah Diresi.`
            : scan.message,
        });
        await refreshAll();
      }
      return;
    }
    if (order.status === "sudah_diresi") {
      if (isDemoMode) {
        demoAdvanceOrderStatus(order.id, "menunggu_pickup", "Packing selesai");
        setFeedback({
          ok: true,
          targetStage: "menunggu_pickup",
          text: `Pesanan ${order.id_asal} selesai packing → pindah ke Menunggu Pickup.`,
        });
        await refreshAll();
      }
      return;
    }
    if (order.status === "menunggu_pickup") {
      if (isDemoMode) {
        demoAdvanceOrderStatus(order.id, "dikirim", "Serah kurir (pickup dikonfirmasi)");
        setFeedback({
          ok: true,
          targetStage: "dikirim",
          text: `Pickup kurir dikonfirmasi untuk ${order.id_asal} → pindah ke Dikirim (stok keluar tercatat 1×).`,
        });
        await refreshAll();
      }
      return;
    }
    if (order.status === "dikirim") {
      if (isDemoMode) {
        demoAdvanceOrderStatus(order.id, "selesai", "Paket diterima pelanggan");
        setFeedback({
          ok: true,
          targetStage: "selesai",
          text: `Pesanan ${order.id_asal} diterima pelanggan → status Selesai.`,
        });
        await refreshAll();
      }
      return;
    }
    if (order.status === "belum_dibayar" && isDemoMode) {
      demoAdvanceOrderStatus(order.id, "diproses_admin", "Pembayaran dikonfirmasi (simulasi)");
      setFeedback({
        ok: true,
        targetStage: "diproses_admin",
        text: `Pesanan ${order.id_asal} lunas → pindah ke Diproses Admin.`,
      });
      await refreshAll();
    }
  }

  async function handleBulkNextStep() {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    if (status === "diproses_admin") {
      setAssignModalOpen(true);
      return;
    }
    if (!isDemoMode) return;

    if (status === "sudah_diresi") {
      for (const id of ids) demoAdvanceOrderStatus(id, "menunggu_pickup", "Packing selesai (massal)");
      setFeedback({
        ok: true,
        targetStage: "menunggu_pickup",
        text: `${ids.length} pesanan selesai packing → pindah ke Menunggu Pickup.`,
      });
    } else if (status === "menunggu_pickup") {
      for (const id of ids)
        demoAdvanceOrderStatus(id, "dikirim", "Serah kurir (pickup massal)");
      setFeedback({
        ok: true,
        targetStage: "dikirim",
        text: `${ids.length} pesanan diserahkan ke kurir → pindah ke Dikirim.`,
      });
    }
    setSelectedIds(new Set());
    await refreshAll();
  }

  function resetCursor() {
    setCursor(null);
  }

  const activeStageStyle = STAGE_STYLE[status] ?? STAGE_STYLE.diproses_admin!;

  return (
    <div className="flex flex-col gap-3.5">
      {/* Baris 1: Header ringkas */}
      <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
        <div>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            E-Commerce / <span className="font-bold text-[var(--agf-ink)]">Pesanan</span>
          </p>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">Pesanan</h1>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            Alur pesanan Shopee, TikTok, dan Tokopedia — dikerjakan berurutan dari kiri ke kanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canOpenSim && (
            <Link
              href="/staf/simulator"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3.5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Simulator</span>
            </Link>
          )}

          <span className="hidden items-center gap-1.5 text-sm text-[var(--agf-ink-muted)] xl:inline-flex">
            <span
              className="h-2 w-2 rounded-full bg-[var(--agf-success)]"
              aria-hidden="true"
            />
            <span>Otomatis · sinkron aktif</span>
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

      {/* Baris 2: Summary bar 7 tahap — warna & ikon berbeda per tahap, scroll mulus di mobile */}
      <section aria-label="Ringkasan 7 tahap pesanan" className="grid grid-cols-1 gap-2.5 xl:grid-cols-12">
        <div className="overflow-x-auto rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] xl:col-span-10">
          <div className="grid min-w-[780px] grid-cols-6 divide-x divide-[var(--agf-border)]">
            {(summary?.tahap ?? SUMMARY_STAGES.map((s) => ({ ...s, jumlah: 0 }))).map(
              (stage) => {
                const active = status === stage.kode;
                const st = STAGE_STYLE[stage.kode] ?? STAGE_STYLE.diproses_admin!;
                const StageIcon = st.icon;
                return (
                  <button
                    key={stage.kode}
                    type="button"
                    onClick={() => {
                      setStatus(stage.kode);
                      setSelectedIds(new Set());
                      resetCursor();
                    }}
                    className={cn(
                      "relative flex items-start gap-2.5 px-3 py-3 text-left transition-colors",
                      active
                        ? st.activeTint
                        : "bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                        active
                          ? st.dotBg
                          : "bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]",
                      )}
                    >
                      <StageIcon className="h-4 w-4" aria-hidden="true" />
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
                        className={cn("absolute inset-x-0 bottom-0 h-1", st.barColor)}
                      />
                    )}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Kartu ke-7: Belum Dibayar */}
        <button
          type="button"
          onClick={() => {
            setStatus("belum_dibayar");
            setSelectedIds(new Set());
            resetCursor();
          }}
          className={cn(
            "relative flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors xl:col-span-2",
            status === "belum_dibayar"
              ? "border-[var(--agf-error)] bg-[var(--agf-error-tint)]"
              : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
          )}
        >
          <span
            className={cn(
              "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
              status === "belum_dibayar"
                ? "bg-[var(--agf-error)] text-[var(--agf-ink)]"
                : "bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]",
            )}
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <span className="text-xs font-bold text-[var(--agf-ink-muted)]">Belum Dibayar</span>
            <p className="font-[var(--font-heading)] text-xl font-semibold leading-tight text-[var(--agf-ink)]">
              {(summary?.belum_dibayar ?? 0).toLocaleString("id-ID")}
            </p>
          </div>
        </button>
      </section>

      {/* Baris 3: Strip tipis peringatan Instant/Sameday */}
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
            className="inline-flex h-8 items-center rounded-md border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            Lihat lewat batas · {summary?.terlambat}
          </button>
        </div>
      )}

      {/* Baris 4: Filter berlapis (collapsible di mobile agar HP lega, selalu tampil di desktop) */}
      <section
        aria-label="Filter daftar pesanan"
        className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 py-3"
      >
        <div className="flex items-center justify-between gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold text-[var(--agf-ink)]"
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            <span>{mobileFilterOpen ? "Sembunyikan filter" : "Filter & pencarian"}</span>
          </button>
          <span className="text-xs text-[var(--agf-ink-muted)]">{orders.length} pesanan</span>
        </div>

        <div
          className={cn(
            "flex-col gap-2.5",
            mobileFilterOpen ? "mt-3 flex" : "hidden md:flex",
          )}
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
                  {opt.value && <ChannelIcon kanal={opt.value} />}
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
        </div>
      </section>

      {/* Feedback perpindahan tahap dengan warna & tombol lompat ke tahap tujuan */}
      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold text-[var(--agf-ink)]",
            feedback.ok
              ? "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
              : "border-[var(--agf-error)] bg-[var(--agf-error-tint)]",
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--agf-success)]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--agf-error)]" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.ok && feedback.targetStage && feedback.targetStage !== status && (
            <button
              type="button"
              onClick={() => {
                setStatus(feedback.targetStage!);
                setFeedback(null);
              }}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--agf-surface)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
            >
              <span>Lihat tahap tujuan</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Modal Atur Pengiriman: default mengikuti ekspedisi pilihan Marketplace */}
      {assignModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Atur pengiriman pesanan"
          className="flex flex-col gap-3 rounded-lg border-2 border-[var(--agf-cta)] bg-[var(--agf-surface)] p-4 md:flex-row md:items-end md:justify-between"
        >
          <div className="flex-1">
            <label
              htmlFor="assign-eksp-select"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Pengaturan ekspedisi untuk {selectedIds.size} pesanan terpilih
            </label>
            <p className="mb-2 text-xs text-[var(--agf-ink-muted)]">
              Secara default ekspedisi <strong>diatur oleh Marketplace</strong> (sesuai pilihan
              pembeli). Override manual oleh Internal akan divalidasi kesesuaian kanal &amp; SLA.
            </p>
            <select
              id="assign-eksp-select"
              value={assignEkspedisi}
              onChange={(e) => setAssignEkspedisi(e.target.value)}
              className="h-11 w-full max-w-md rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm text-[var(--agf-ink)]"
            >
              <option value="SESUAI_PESANAN">
                Sesuai ekspedisi marketplace (Diatur Marketplace — Disarankan)
              </option>
              {EKSPEDISI_OPTIONS.filter(
                (e) => e.value !== "" && e.value !== "INSTANT_SAMEDAY",
              ).map((e) => (
                <option key={e.value} value={e.value}>
                  Override Internal: {e.label}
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
              onClick={() => {
                setAssignModalOpen(false);
                void executeAssign(Array.from(selectedIds), assignEkspedisi);
              }}
              className="inline-flex h-11 items-center rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              Konfirmasi &amp; terbitkan resi
            </button>
          </div>
        </div>
      )}

      {/* Baris 5: Container Daftar Pesanan */}
      <section className="overflow-hidden rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)]">
        {/* Toolbar pilih semua + CTA massal sesuai tahap aktif */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--agf-border)] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-bold text-[var(--agf-ink)]">
              <input
                type="checkbox"
                checked={allCurrentPageSelected}
                onChange={toggleSelectAllPage}
                className="h-4 w-4 rounded border-[var(--agf-border)]"
              />
              <span>
                Pilih semua
                {selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
              </span>
            </label>

            {canFulfill && status === "diproses_admin" && (
              <button
                type="button"
                onClick={handleBulkNextStep}
                disabled={selectedIds.size === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Atur Pengiriman</span>
              </button>
            )}

            {canFulfill && status === "sudah_diresi" && (
              <button
                type="button"
                onClick={handleBulkNextStep}
                disabled={selectedIds.size === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                <span>Packing Selesai</span>
              </button>
            )}

            {canFulfill && status === "menunggu_pickup" && (
              <button
                type="button"
                onClick={handleBulkNextStep}
                disabled={selectedIds.size === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
              >
                <Truck className="h-4 w-4" aria-hidden="true" />
                <span>Konfirmasi Pickup Kurir</span>
              </button>
            )}
          </div>

          <span className="text-xs text-[var(--agf-ink-muted)]">
            {orders.length > 0
              ? `1–${orders.length} pesanan · batas kirim terdekat dulu`
              : "0 pesanan"}
          </span>
        </div>

        {/* Header kolom desktop */}
        {orders.length > 0 && (
          <div className="hidden border-b border-[var(--agf-border)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--agf-ink-muted)] lg:grid lg:grid-cols-12 lg:gap-4">
            <div className="lg:col-span-4">Produk</div>
            <div className="lg:col-span-2">Pembayaran</div>
            <div className="lg:col-span-2">Penerima</div>
            <div className="lg:col-span-2">Pengiriman &amp; Sumber</div>
            <div className="lg:col-span-2 text-right">Waktu &amp; Aksi</div>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <FlaskConical className="h-8 w-8 text-[var(--agf-ink-muted)]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[var(--agf-ink)]">
              Belum ada pesanan pada tahap ini
            </h2>
            <p className="max-w-md text-sm text-[var(--agf-ink-muted)]">
              {canOpenSim
                ? "Klik Sinkronkan atau buka Simulator Kanal untuk menghasilkan pesanan uji."
                : "Tidak ada pesanan pada tahap ini saat ini."}
            </p>
            {canOpenSim && (
              <Link
                href="/staf/simulator"
                className="inline-flex h-11 items-center rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
              >
                Buka simulator kanal
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--agf-border)]">
            {orders.map((order) => {
              const diaturInternal = order.pengiriman.diatur_oleh === "internal";
              const StageIcon = activeStageStyle.icon;

              return (
                <article key={order.id}>
                  {/* Strip header kartu */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--agf-canvas)]/70 px-4 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="checkbox"
                        aria-label={`Pilih pesanan ${order.id_asal}`}
                        checked={selectedIds.has(order.id)}
                        onChange={() => toggleSelectOrder(order.id)}
                        className="h-4 w-4"
                      />
                      <ChannelBadge kanal={order.kanal} size="sm" />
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

                    <div className="flex items-center gap-2">
                      {order.terlambat && order.lewat_jam !== null ? (
                        <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[var(--agf-error-tint)] px-2.5 text-xs font-bold text-[var(--agf-error)]">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          <span>Lewat {order.lewat_jam} jam</span>
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-bold",
                            activeStageStyle.badgeBg,
                            activeStageStyle.badgeText,
                          )}
                        >
                          <StageIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{order.status_label}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Baris isi responsif: 12 kolom di desktop, kartu vertikal rapi di mobile */}
                  <div className="grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-2 lg:grid-cols-12 lg:items-center">
                    {/* Produk */}
                    <div className="flex flex-col gap-2 lg:col-span-4">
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
                            <strong className="text-[var(--agf-ink)]">Catatan:</strong>{" "}
                            {order.catatan_tim}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Pembayaran */}
                    <div className="lg:col-span-2">
                      <p className="text-xs font-bold text-[var(--agf-ink-muted)] lg:hidden">
                        Pembayaran
                      </p>
                      <p className="text-sm font-bold text-[var(--agf-ink)]">
                        {formatRupiah(order.pembayaran.total)}
                      </p>
                      <p className="text-xs text-[var(--agf-ink-muted)]">
                        {order.pembayaran.metode}
                      </p>
                    </div>

                    {/* Penerima */}
                    <div className="lg:col-span-2">
                      <p className="text-xs font-bold text-[var(--agf-ink-muted)] lg:hidden">
                        Penerima
                      </p>
                      <p className="text-sm font-bold text-[var(--agf-ink)]">
                        {order.penerima.kota}
                      </p>
                      <p className="text-xs text-[var(--agf-ink-muted)]">
                        {order.penerima.nama}
                      </p>
                    </div>

                    {/* Pengiriman + Sumber (Diatur Marketplace vs Internal) */}
                    <div className="lg:col-span-2">
                      <p className="text-xs font-bold text-[var(--agf-ink-muted)] lg:hidden">
                        Pengiriman
                      </p>
                      <p className="text-sm font-bold text-[var(--agf-ink)]">
                        {order.pengiriman.ekspedisi ?? "—"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold",
                            diaturInternal
                              ? "bg-[var(--agf-accent-tint)] text-[var(--agf-ink)]"
                              : "bg-[var(--agf-canvas)] text-[var(--agf-ink-muted)]",
                          )}
                        >
                          {diaturInternal ? (
                            <UserCheck className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Store className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {diaturInternal ? "Diatur Internal" : "Diatur Marketplace"}
                          </span>
                        </span>
                      </div>
                      {order.pengiriman.resi && (
                        <p className="mt-1 truncate font-mono text-xs text-[var(--agf-ink-muted)]">
                          {order.pengiriman.resi}
                        </p>
                      )}
                    </div>

                    {/* Waktu + Tombol Aksi Alur 1-Klik */}
                    <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-2 lg:flex-col lg:items-end lg:text-right">
                      <div>
                        <p className="text-xs text-[var(--agf-ink-muted)]">
                          Batas <strong className="text-[var(--agf-ink)]">{formatWib(order.batas_kirim)}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {canFulfill && order.status === "diproses_admin" && !order.ada_tinjauan_terbuka && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStep(order)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[var(--agf-cta)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Atur Kirim</span>
                          </button>
                        )}

                        {canFulfill && order.status === "menunggu_diresi" && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStep(order)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[var(--agf-warning)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:opacity-90"
                          >
                            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Scan Resi</span>
                          </button>
                        )}

                        {canFulfill && order.status === "sudah_diresi" && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStep(order)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[var(--agf-accent)] px-3 text-xs font-bold text-white hover:opacity-90"
                          >
                            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Packing</span>
                          </button>
                        )}

                        {canFulfill && order.status === "menunggu_pickup" && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStep(order)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[var(--agf-cta-hover)] px-3 text-xs font-bold text-white hover:opacity-90"
                          >
                            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pickup</span>
                          </button>
                        )}

                        {canFulfill && order.status === "dikirim" && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStep(order)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[var(--agf-success)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:opacity-90"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Selesai</span>
                          </button>
                        )}

                        {order.status === "belum_dibayar" && isDemoMode && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStep(order)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
                          >
                            <span>Simulasi Lunas</span>
                          </button>
                        )}

                        <Link
                          href={`/staf/pesanan/${order.id}`}
                          aria-label={`Lihat detail pesanan ${order.id_asal}`}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--agf-border)] text-[var(--agf-ink-muted)] hover:bg-[var(--agf-canvas)] hover:text-[var(--agf-ink)]"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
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
