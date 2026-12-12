"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  Gift,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  canApproveOpname,
  canConductOpname,
  computeNilaiPersediaan,
  computeOpnameSummary,
  computeTotalKeluar,
  evaluateStockHealth,
  type AgfSeries,
  type StockHealthStatus,
} from "@/modules/inventory/domain/stock-opname";
import {
  getActiveStaffProfile,
  type ActiveStaffProfile,
} from "@/shared/auth/role-session";
import {
  opnameCreateSession,
  opnameDecideApproval,
  opnameGetSnapshot,
  opnameRecordPoMasuk,
  opnameRecordPromosi,
  opnameReset,
  opnameSubmitForApproval,
  opnameUpdateLineCount,
  type OpnameState,
} from "@/shared/demo/opname-store";

type ActiveTab = "kartu" | "po" | "sesi" | "approval";

const SERIES_OPTIONS: Array<{ value: "semua" | AgfSeries; label: string }> = [
  { value: "semua", label: "Semua Seri" },
  { value: "ANKLE SERIES", label: "Ankle Series" },
  { value: "ANKLE PLAIN SERIES", label: "Ankle Plain" },
  { value: "CASUAL PLAIN SERIES", label: "Casual Plain & True" },
  { value: "CASUAL SERIES", label: "Casual Series" },
  { value: "MONOCHROME SERIES", label: "Monochrome" },
  { value: "WUDHU SERIES", label: "Wudhu Series" },
  { value: "TAWAS", label: "Tawas 60/100ml" },
];

const HEALTH_BADGE: Record<
  StockHealthStatus,
  { label: string; bg: string; fg: string; border: string }
> = {
  aman: {
    label: "Stok Aman",
    bg: "var(--agf-success-tint)",
    fg: "var(--agf-ink)",
    border: "var(--agf-success)",
  },
  menipis: {
    label: "Stok Menipis",
    bg: "var(--agf-warning-tint)",
    fg: "var(--agf-ink)",
    border: "var(--agf-warning)",
  },
  selisih: {
    label: "Ada Adj.",
    bg: "var(--agf-accent-tint)",
    fg: "var(--agf-ink)",
    border: "var(--agf-accent)",
  },
  minus: {
    label: "Stok Minus",
    bg: "var(--agf-error-tint)",
    fg: "var(--agf-ink)",
    border: "var(--agf-error)",
  },
};

function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function StokOpnamePage() {
  const [profile, setProfile] = useState<ActiveStaffProfile>(() => getActiveStaffProfile());
  const [state, setState] = useState<OpnameState>(() => opnameGetSnapshot());
  const [tab, setTab] = useState<ActiveTab>("kartu");
  const [search, setSearch] = useState("");
  const [seriFilter, setSeriFilter] = useState<"semua" | AgfSeries>("semua");
  const [healthFilter, setHealthFilter] = useState<"semua" | StockHealthStatus>("semua");
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [newLocation, setNewLocation] = useState("Gudang Utama AGF — Rak A–F");
  const [newSessionSeri, setNewSessionSeri] = useState<"semua" | AgfSeries>("semua");
  const [approvalNotes, setApprovalNotes] = useState<Record<number, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Form PO Masuk (Produksi Aurora)
  const [poItemId, setPoItemId] = useState<number>(1);
  const [poQty, setPoQty] = useState<number>(24);
  const [poVendor, setPoVendor] = useState<string>("Aurora");
  const [poCatatan, setPoCatatan] = useState<string>("oven aurora batch baru");

  // Form Promosi / Sample
  const [promoItemId, setPromoItemId] = useState<number>(16);
  const [promoQty, setPromoQty] = useState<number>(1);
  const [promoDeskripsi, setPromoDeskripsi] = useState<string>("sample konten / endorsement");

  useEffect(() => {
    const sync = () => setProfile(getActiveStaffProfile());
    window.addEventListener("agf-profile-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("agf-profile-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const canCount = canConductOpname(profile.peran);
  const canApprove = canApproveOpname(profile.peran);
  const isOwner = profile.peran.includes("owner");

  const kpis = useMemo(() => {
    let totalPasang = 0;
    let nilaiHpp = 0;
    let stokAman = 0;
    let perluPerhatian = 0;
    for (const item of state.items) {
      totalPasang += item.stokSistem;
      nilaiHpp += computeNilaiPersediaan(item);
      const h = evaluateStockHealth(item);
      if (h === "aman") stokAman += 1;
      else perluPerhatian += 1;
    }
    const pendingApprovals = state.sessions.filter(
      (s) => s.status === "menunggu_approval",
    ).length;
    return {
      totalArtikel: state.items.length,
      totalPasang,
      nilaiHpp,
      stokAman,
      perluPerhatian,
      pendingApprovals,
    };
  }, [state]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.items.filter((item) => {
      const h = evaluateStockHealth(item);
      if (seriFilter !== "semua" && item.seri !== seriFilter) return false;
      if (healthFilter !== "semua" && h !== healthFilter) return false;
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.lokasiRak.toLowerCase().includes(q)
      );
    });
  }, [state.items, search, seriFilter, healthFilter]);

  const activeSession = useMemo(() => {
    if (activeSessionId !== null) {
      return state.sessions.find((s) => s.id === activeSessionId) ?? null;
    }
    return state.sessions.find((s) => s.status === "draft") ?? state.sessions[0] ?? null;
  }, [state.sessions, activeSessionId]);

  const handleCreateSession = () => {
    if (!canCount) {
      showToast("Hanya Warehouse Staff atau Owner yang dapat memulai sesi stok opname.");
      return;
    }
    const res = opnameCreateSession({
      lokasi: newLocation,
      dibuatOleh: profile.nama,
      seriFilter: newSessionSeri,
    });
    setState(res.state);
    setActiveSessionId(res.sessionId);
    setTab("sesi");
    showToast("Sesi hitung fisik baru dibuat. Masukkan angka stok fisik lalu ajukan ke Owner.");
  };

  const handleUpdateLine = (sessionId: number, itemId: number, stokFisik: number, catatan: string) => {
    setState(opnameUpdateLineCount(sessionId, itemId, stokFisik, catatan));
  };

  const handleSubmitApproval = (sessionId: number) => {
    setState(opnameSubmitForApproval(sessionId));
    setTab("approval");
    showToast("Sesi opname diajukan ke Owner untuk persetujuan penyesuaian (Adj.).");
  };

  const handleDecide = (sessionId: number, decision: "disetujui" | "ditolak") => {
    if (!canApprove) {
      showToast("Hanya peran Owner yang dapat menyetujui atau menolak penyesuaian stok.");
      return;
    }
    const catatan = approvalNotes[sessionId] ?? "";
    setState(
      opnameDecideApproval({
        sessionId,
        decision,
        actorName: profile.nama,
        catatan,
      }),
    );
    showToast(
      decision === "disetujui"
        ? "Penyesuaian stok disetujui. Kolom Adj. dan Stok Akhir pada Kartu Stok diperbarui."
        : "Sesi opname ditolak. Stok sistem tidak berubah.",
    );
  };

  const handleRecordPo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCount) {
      showToast("Hanya Tim Gudang atau Owner yang dapat mencatat PO masuk.");
      return;
    }
    const next = opnameRecordPoMasuk({
      itemId: poItemId,
      qty: poQty,
      vendor: poVendor,
      catatan: poCatatan,
    });
    setState(next);
    const item = next.items.find((i) => i.id === poItemId);
    showToast(
      `PO masuk +${poQty} pasang untuk ${item?.nama ?? "artikel"} tercatat. Kolom Masuk & Stok Akhir otomatis bertambah.`,
    );
  };

  const handleRecordPromosi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCount) {
      showToast("Hanya Tim Gudang atau Owner yang dapat mencatat keluar promosi.");
      return;
    }
    const next = opnameRecordPromosi({
      itemId: promoItemId,
      qty: promoQty,
      deskripsi: promoDeskripsi,
    });
    setState(next);
    const item = next.items.find((i) => i.id === promoItemId);
    showToast(
      `Keluar promosi -${promoQty} pasang (${item?.nama ?? "artikel"}) tercatat. Stok Akhir otomatis berkurang.`,
    );
  };

  const handleReset = () => {
    setState(opnameReset());
    setActiveSessionId(null);
    showToast("Data Kartu Stok, PO Aurora, Promosi, dan Opname dikembalikan ke baseline AS-IS.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: "#ECFDF5",
              color: "#047857",
              border: "1px solid #A7F3D0",
            }}
          >
            Selaras Google Sheets AS-IS AGF · Kartu Stok + PO Aurora + Opname
          </span>
          <h1
            className="mt-2 text-2xl font-semibold md:text-3xl"
            style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
          >
            Kartu Stok, PO Produksi &amp; Stok Opname
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rumus otomatis AS-IS: <strong className="text-slate-900">Stok Akhir = Awal + Masuk (PO) − Keluar (5 kanal) + Adj.</strong>{" "}
            · Peran aktif: <strong className="text-slate-900">{profile.jabatanLabel}</strong> ({profile.nama}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-12 items-center gap-2 rounded-lg border px-4 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
            style={{ borderColor: "var(--agf-border)", backgroundColor: "var(--agf-surface)" }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset Data AS-IS
          </button>
          <button
            type="button"
            onClick={handleCreateSession}
            disabled={!canCount}
            className="inline-flex h-12 items-center gap-2 rounded-lg px-5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: "var(--agf-cta)", color: "var(--agf-ink)" }}
          >
            <Plus className="h-4 w-4" />
            Mulai Sesi Opname
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-lg border px-4 py-3 text-sm font-semibold"
          style={{
            backgroundColor: "var(--agf-cta-tint)",
            borderColor: "var(--agf-cta)",
            color: "var(--agf-ink)",
          }}
        >
          {toast}
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          className="rounded-xl border p-5"
          style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Stok Gudang
            </span>
            <Package className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-bold" style={{ color: "var(--agf-ink)" }}>
            {kpis.totalPasang}
            <span className="ml-1.5 text-sm font-normal text-slate-500">psg/unit</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Dari {kpis.totalArtikel} artikel aktif (8 seri)
          </p>
        </div>

        <div
          className="rounded-xl border p-5"
          style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isOwner ? "Nilai Persediaan (HPP)" : "Artikel Stok Aman"}
            </span>
            <CheckCircle2 className="h-5 w-5" style={{ color: "var(--agf-success)" }} />
          </div>
          {isOwner ? (
            <>
              <p className="mt-2 text-2xl font-bold" style={{ color: "var(--agf-success)" }}>
                {formatRupiah(kpis.nilaiHpp)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Khusus Owner · HPP Tabel Referensi</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-3xl font-bold" style={{ color: "var(--agf-success)" }}>
                {kpis.stokAman}
                <span className="ml-1.5 text-sm font-normal text-slate-500">artikel</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">Di atas batas minimum gudang</p>
            </>
          )}
        </div>

        <div
          className="rounded-xl border p-5"
          style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Perlu Perhatian
            </span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-700">{kpis.perluPerhatian}</p>
          <p className="mt-1 text-xs text-slate-500">
            Stok menipis, minus, atau ada selisih Adj.
          </p>
        </div>

        <div
          className="rounded-xl border p-5"
          style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Menunggu Approval
            </span>
            <ShieldCheck className="h-5 w-5 text-fuchsia-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-fuchsia-700">{kpis.pendingApprovals}</p>
          <p className="mt-1 text-xs text-slate-500">Sesi opname menunggu Owner</p>
        </div>
      </section>

      {/* Tabs */}
      <div
        className="flex flex-wrap gap-2 border-b pb-3"
        style={{ borderColor: "var(--agf-border)" }}
      >
        {(
          [
            { key: "kartu", label: "Kartu Stok (AS-IS)", icon: Package },
            { key: "po", label: `PO Masuk / Produksi (${state.poRecords.length})`, icon: Factory },
            { key: "sesi", label: "Sesi Hitung Fisik (Adj.)", icon: ClipboardCheck },
            {
              key: "approval",
              label: `Approval & Promosi${kpis.pendingApprovals > 0 ? ` (${kpis.pendingApprovals})` : ""}`,
              icon: ShieldCheck,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className="inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors"
              style={{
                backgroundColor: active ? "#E0F2FE" : "transparent",
                color: active ? "#0369A1" : "#475569",
              }}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: KARTU STOK AS-IS */}
      {tab === "kartu" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari artikel, SKU (mis. 123-NP, Velocity, Black Mini), atau rak..."
                aria-label="Cari artikel stok"
                className="h-12 w-full rounded-lg border bg-white pl-10 pr-4 text-sm"
                style={{ borderColor: "var(--agf-border)" }}
              />
            </div>

            <select
              aria-label="Filter seri produk"
              value={seriFilter}
              onChange={(e) => setSeriFilter(e.target.value as "semua" | AgfSeries)}
              className="h-12 rounded-lg border bg-white px-3 text-sm font-semibold text-slate-700"
              style={{ borderColor: "var(--agf-border)" }}
            >
              {SERIES_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5">
              {(["semua", "aman", "menipis", "selisih", "minus"] as const).map((st) => {
                const active = healthFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setHealthFilter(st)}
                    className="h-10 rounded-full border px-3.5 text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: active ? "var(--agf-ink)" : "var(--agf-surface)",
                      color: active ? "#FFFFFF" : "#334155",
                      borderColor: active ? "var(--agf-ink)" : "var(--agf-border)",
                    }}
                  >
                    {st === "semua" ? "Semua" : HEALTH_BADGE[st].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daftar kartu mobile (320px - 767px) */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredItems.map((item) => {
              const health = evaluateStockHealth(item);
              const badge = HEALTH_BADGE[health];
              const totalKeluar = computeTotalKeluar(item.keluar);
              const nilai = computeNilaiPersediaan(item);
              return (
                <article
                  key={item.id}
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--agf-ink)]">{item.nama}</p>
                      <p className="font-mono text-xs text-[var(--agf-ink-muted)]">
                        {item.sku} · {item.lokasiRak} · {item.kategori}
                      </p>
                    </div>
                    <span
                      className="inline-flex h-8 shrink-0 items-center rounded-full border px-2.5 text-xs font-bold"
                      style={{ backgroundColor: badge.bg, color: badge.fg, borderColor: badge.border }}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-5 gap-1 rounded-lg bg-[var(--agf-canvas)] p-2 text-center text-xs">
                    <div>
                      <span className="block text-[10px] text-[var(--agf-ink-muted)]">Awal</span>
                      <strong>{item.stokAwal}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--agf-ink-muted)]">Masuk</span>
                      <strong className="text-emerald-700">+{item.masukPo}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--agf-ink-muted)]">Keluar</span>
                      <strong className="text-rose-700">-{totalKeluar}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--agf-ink-muted)]">Adj.</span>
                      <strong>{item.adjustment > 0 ? `+${item.adjustment}` : item.adjustment}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--agf-ink-muted)]">Akhir</span>
                      <strong className={item.stokSistem < 0 ? "text-red-700" : ""}>{item.stokSistem}</strong>
                    </div>
                  </div>
                  {isOwner && (
                    <p className="mt-2 text-xs text-[var(--agf-ink-muted)]">
                      HPP {formatRupiah(item.hpp)} · Nilai {formatRupiah(nilai)}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <div
            className="hidden overflow-x-auto rounded-xl border md:block"
            style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
          >
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Artikel &amp; SKU</th>
                  <th className="px-3 py-3">Seri / Kategori</th>
                  <th className="px-3 py-3 text-right">Awal</th>
                  <th className="px-3 py-3 text-right text-emerald-700">Masuk (PO)</th>
                  <th className="px-3 py-3 text-right text-rose-700">Keluar (5 Kanal)</th>
                  <th className="px-3 py-3 text-right text-fuchsia-700">Adj.</th>
                  <th className="px-3 py-3 text-right">Stok Akhir</th>
                  {isOwner && <th className="px-3 py-3 text-right">HPP / Nilai</th>}
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const health = evaluateStockHealth(item);
                  const badge = HEALTH_BADGE[health];
                  const totalKeluar = computeTotalKeluar(item.keluar);
                  const nilai = computeNilaiPersediaan(item);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{item.nama}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {item.sku} · {item.lokasiRak}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="text-xs font-bold text-slate-700">{item.seri}</p>
                        <p className="text-xs text-slate-500">{item.kategori}</p>
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-700">
                        {item.stokAwal}
                      </td>
                      <td className="px-3 py-3.5 text-right font-bold text-emerald-700">
                        {item.masukPo > 0 ? `+${item.masukPo}` : "0"}
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <span className="font-bold text-rose-700">
                          {totalKeluar > 0 ? `-${totalKeluar}` : "0"}
                        </span>
                        {totalKeluar > 0 && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            SHP {item.keluar.shopee} · TT {item.keluar.tiktokTokped}
                            {item.keluar.waOffline > 0 ? ` · WA ${item.keluar.waOffline}` : ""}
                            {item.keluar.toco > 0 ? ` · TC ${item.keluar.toco}` : ""}
                            {item.keluar.promosi > 0 ? ` · PRO ${item.keluar.promosi}` : ""}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-bold">
                        <span
                          className={
                            item.adjustment === 0
                              ? "text-slate-400"
                              : item.adjustment > 0
                                ? "text-emerald-700"
                                : "text-red-700"
                          }
                        >
                          {item.adjustment > 0 ? `+${item.adjustment}` : item.adjustment}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right text-base font-bold text-slate-900">
                        <span className={item.stokSistem < 0 ? "text-red-700" : ""}>
                          {item.stokSistem}
                        </span>
                      </td>
                      {isOwner && (
                        <td className="px-3 py-3.5 text-right">
                          <p className="text-xs font-semibold text-slate-800">
                            {formatRupiah(item.hpp)}
                          </p>
                          <p className="text-[11px] text-slate-500">{formatRupiah(nilai)}</p>
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <span
                          className="inline-flex h-8 items-center rounded-full border px-3 text-xs font-bold"
                          style={{
                            backgroundColor: badge.bg,
                            color: badge.fg,
                            borderColor: badge.border,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: PO MASUK (PRODUKSI AURORA) */}
      {tab === "po" && (
        <section className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleRecordPo}
            className="space-y-4 rounded-xl border p-5 lg:col-span-1"
            style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
          >
            <div>
              <h2
                className="text-lg font-semibold"
                style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
              >
                Catat PO Masuk (Produksi)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Otomatis menambah kolom <strong>Masuk (PO)</strong> &amp; <strong>Stok Akhir</strong>{" "}
                seperti rumus <code>SUMIFS(PO!...)</code> di spreadsheet AS-IS.
              </p>
            </div>

            <div>
              <label
                htmlFor="po-item"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Artikel Produk
              </label>
              <select
                id="po-item"
                value={poItemId}
                onChange={(e) => setPoItemId(Number(e.target.value))}
                className="h-12 w-full rounded-lg border bg-white px-3 text-sm"
                style={{ borderColor: "var(--agf-border)" }}
              >
                {state.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama} ({item.kategori})
                    {isOwner ? ` — HPP ${formatRupiah(item.hpp)}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="po-qty"
                  className="mb-1.5 block text-sm font-bold text-slate-800"
                >
                  Qty Masuk (psg)
                </label>
                <input
                  id="po-qty"
                  type="number"
                  min={1}
                  step={1}
                  value={poQty}
                  onChange={(e) => setPoQty(Number(e.target.value))}
                  className="h-12 w-full rounded-lg border bg-white px-3 text-sm font-bold"
                  style={{ borderColor: "var(--agf-border)" }}
                />
              </div>
              <div>
                <label
                  htmlFor="po-vendor"
                  className="mb-1.5 block text-sm font-bold text-slate-800"
                >
                  Vendor / Pabrik
                </label>
                <input
                  id="po-vendor"
                  type="text"
                  value={poVendor}
                  onChange={(e) => setPoVendor(e.target.value)}
                  className="h-12 w-full rounded-lg border bg-white px-3 text-sm"
                  style={{ borderColor: "var(--agf-border)" }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="po-catatan"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Catatan Batch / Oven
              </label>
              <input
                id="po-catatan"
                type="text"
                value={poCatatan}
                onChange={(e) => setPoCatatan(e.target.value)}
                placeholder="mis. oven aurora tgl 12 agustus"
                className="h-12 w-full rounded-lg border bg-white px-3 text-sm"
                style={{ borderColor: "var(--agf-border)" }}
              />
            </div>

            <button
              type="submit"
              disabled={!canCount}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: "var(--agf-cta)", color: "var(--agf-ink)" }}
            >
              <ArrowDownRight className="h-4 w-4" />
              Simpan PO Masuk ke Kartu Stok
            </button>
            {!canCount && (
              <p className="text-xs text-amber-700">
                Peran {profile.jabatanLabel} hanya dapat melihat riwayat PO. Ganti ke{" "}
                <Link href="/staf/login" className="underline">
                  Tim Gudang / Owner
                </Link>{" "}
                untuk mencatat PO masuk.
              </p>
            )}
          </form>

          <div
            className="overflow-x-auto rounded-xl border lg:col-span-2"
            style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
          >
            <div className="border-b px-5 py-4" style={{ borderColor: "var(--agf-border)" }}>
              <h2
                className="text-base font-semibold"
                style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
              >
                Riwayat PO Masuk (Tab PO AS-IS)
              </h2>
            </div>
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tgl &amp; Batch</th>
                  <th className="px-4 py-3">Catatan Oven / PO</th>
                  <th className="px-4 py-3">Produk &amp; Kategori</th>
                  {isOwner && <th className="px-3 py-3 text-right">HPP</th>}
                  <th className="px-3 py-3 text-right">Qty</th>
                  {isOwner && <th className="px-4 py-3 text-right">Total</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.poRecords.map((rec) => (
                  <tr key={rec.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{rec.tanggal}</p>
                      <p className="text-xs text-slate-500">
                        Batch #{rec.noBatch} · {rec.vendor}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{rec.catatan}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{rec.namaArtikel}</p>
                      <p className="text-xs text-slate-500">{rec.kategori}</p>
                    </td>
                    {isOwner && (
                      <td className="px-3 py-3 text-right text-slate-700">
                        {formatRupiah(rec.hpp)}
                      </td>
                    )}
                    <td className="px-3 py-3 text-right font-bold text-emerald-700">
                      +{rec.qty}
                    </td>
                    {isOwner && (
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatRupiah(rec.total)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: SESI HITUNG FISIK (ADJ.) */}
      {tab === "sesi" && (
        <section className="space-y-4">
          <div
            className="flex flex-wrap items-end gap-3 rounded-xl border p-4"
            style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
          >
            <div className="min-w-[200px] flex-1">
              <label
                htmlFor="lokasi-opname"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Lokasi / Rak Sesi Baru
              </label>
              <input
                id="lokasi-opname"
                type="text"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="h-12 w-full rounded-lg border bg-white px-3 text-sm"
                style={{ borderColor: "var(--agf-border)" }}
              />
            </div>
            <div className="min-w-[180px]">
              <label
                htmlFor="seri-opname"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Cakupan Seri
              </label>
              <select
                id="seri-opname"
                value={newSessionSeri}
                onChange={(e) => setNewSessionSeri(e.target.value as "semua" | AgfSeries)}
                className="h-12 w-full rounded-lg border bg-white px-3 text-sm font-semibold"
                style={{ borderColor: "var(--agf-border)" }}
              >
                {SERIES_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleCreateSession}
              disabled={!canCount}
              className="inline-flex h-12 items-center gap-2 rounded-lg px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: "var(--agf-cta)", color: "var(--agf-ink)" }}
            >
              <Plus className="h-4 w-4" />
              Buat Sesi Hitung
            </button>
          </div>

          {activeSession && (
            <div
              className="rounded-xl border p-5"
              style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
            >
              {(() => {
                const summary = computeOpnameSummary(activeSession.lines);
                const isDraft = activeSession.status === "draft";

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                      <div>
                        <p className="font-mono text-xs font-bold text-sky-700">
                          {activeSession.kodeSesi} · {activeSession.periode}
                        </p>
                        <h2
                          className="text-lg font-semibold"
                          style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
                        >
                          {activeSession.lokasi}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Oleh {activeSession.dibuatOleh} · Cocok: {summary.cocok}/{summary.totalSku}{" "}
                          · Selisih: {summary.selisihItem} artikel
                          {isOwner && (
                            <>
                              {" "}
                              (Dampak HPP: <strong>{formatRupiah(summary.dampakNilaiHpp)}</strong>)
                            </>
                          )}
                        </p>
                      </div>

                      {isDraft ? (
                        <button
                          type="button"
                          onClick={() => handleSubmitApproval(activeSession.id)}
                          disabled={!canCount}
                          className="inline-flex h-12 items-center gap-2 rounded-lg px-5 text-sm font-bold"
                          style={{ backgroundColor: "var(--agf-cta)", color: "var(--agf-ink)" }}
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Ajukan Approval Adj. ke Owner
                        </button>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
                          Status: {activeSession.status.replace("_", " ")}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2.5">Artikel &amp; Rak</th>
                            <th className="px-3 py-2.5 text-right">Stok Sistem</th>
                            <th className="px-3 py-2.5 text-right">Stok Fisik</th>
                            <th className="px-3 py-2.5 text-right">Selisih (Adj.)</th>
                            <th className="px-3 py-2.5">Catatan Temuan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeSession.lines.map((line) => {
                            const diff = line.stokFisik - line.stokSistem;
                            return (
                              <tr key={line.itemId}>
                                <td className="px-3 py-3">
                                  <p className="font-semibold text-slate-900">{line.nama}</p>
                                  <p className="font-mono text-xs text-slate-500">
                                    {line.sku} · {line.lokasiRak}
                                  </p>
                                </td>
                                <td className="px-3 py-3 text-right font-semibold text-slate-700">
                                  {line.stokSistem}
                                </td>
                                <td className="px-3 py-3 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={!isDraft || !canCount}
                                    value={line.stokFisik}
                                    aria-label={`Stok fisik ${line.nama}`}
                                    onChange={(e) =>
                                      handleUpdateLine(
                                        activeSession.id,
                                        line.itemId,
                                        Number(e.target.value),
                                        line.catatan,
                                      )
                                    }
                                    className="h-10 w-24 rounded-lg border px-2.5 text-right font-bold disabled:bg-slate-50"
                                    style={{ borderColor: "var(--agf-border)" }}
                                  />
                                </td>
                                <td className="px-3 py-3 text-right font-bold">
                                  <span
                                    className={
                                      diff === 0
                                        ? "text-emerald-700"
                                        : diff < 0
                                          ? "text-red-700"
                                          : "text-amber-700"
                                    }
                                  >
                                    {diff > 0 ? `+${diff}` : diff}
                                  </span>
                                </td>
                                <td className="px-3 py-3">
                                  <input
                                    type="text"
                                    disabled={!isDraft || !canCount}
                                    value={line.catatan}
                                    placeholder="Keterangan selisih (opsional)"
                                    aria-label={`Catatan ${line.nama}`}
                                    onChange={(e) =>
                                      handleUpdateLine(
                                        activeSession.id,
                                        line.itemId,
                                        line.stokFisik,
                                        e.target.value,
                                      )
                                    }
                                    className="h-10 w-full min-w-[200px] rounded-lg border px-3 text-xs disabled:bg-slate-50"
                                    style={{ borderColor: "var(--agf-border)" }}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: APPROVAL OWNER & PENGELUARAN PROMOSI */}
      {tab === "approval" && (
        <section className="space-y-6">
          {/* Bagian Approval Opname */}
          <div className="space-y-4">
            <h2
              className="text-lg font-semibold"
              style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
            >
              Persetujuan Penyesuaian Stok (Owner)
            </h2>

            {!canApprove && (
              <div
                className="rounded-xl border px-4 py-3 text-sm"
                style={{
                  backgroundColor: "#FEFCE8",
                  borderColor: "#FDE68A",
                  color: "#854D0E",
                }}
              >
                Kamu masuk sebagai <strong>{profile.jabatanLabel}</strong>. Hanya{" "}
                <strong>Owner</strong> yang dapat menyetujui penyesuaian kolom <code>Adj.</code>{" "}
                <Link href="/staf/login" className="ml-1 font-bold underline">
                  Ganti ke peran Owner →
                </Link>
              </div>
            )}

            {state.sessions.map((session) => {
              const summary = computeOpnameSummary(session.lines);
              const pending = session.status === "menunggu_approval";

              return (
                <article
                  key={session.id}
                  className="rounded-xl border p-5"
                  style={{
                    backgroundColor: "var(--agf-surface)",
                    borderColor: "var(--agf-border)",
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {session.kodeSesi} · {session.periode}
                      </span>
                      <h3
                        className="mt-1 text-base font-semibold"
                        style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
                      >
                        {session.lokasi}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Diajukan oleh {session.dibuatOleh} · Selisih: {summary.selisihItem} artikel
                        ({summary.totalSelisihUnit > 0 ? `+${summary.totalSelisihUnit}` : summary.totalSelisihUnit}{" "}
                        unit{isOwner ? ` · Dampak HPP ${formatRupiah(summary.dampakNilaiHpp)}` : ""})
                      </p>
                    </div>
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor:
                          session.status === "disetujui"
                            ? "#ECFDF5"
                            : session.status === "ditolak"
                              ? "#FEF2F2"
                              : "#FEFCE8",
                        color:
                          session.status === "disetujui"
                            ? "#047857"
                            : session.status === "ditolak"
                              ? "#B91C1C"
                              : "#A16207",
                      }}
                    >
                      {session.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
                    {session.lines
                      .filter((l) => l.stokFisik !== l.stokSistem)
                      .map((l) => {
                        const diff = l.stokFisik - l.stokSistem;
                        return (
                          <div
                            key={l.itemId}
                            className="flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="font-semibold text-slate-800">
                              {l.nama} ({l.sku})
                            </span>
                            <span className="text-slate-600">
                              Sistem {l.stokSistem} → Fisik {l.stokFisik} (
                              <strong className={diff < 0 ? "text-red-700" : "text-emerald-700"}>
                                Adj {diff > 0 ? `+${diff}` : diff}
                              </strong>
                              ) {l.catatan ? `· ${l.catatan}` : ""}
                            </span>
                          </div>
                        );
                      })}
                  </div>

                  {pending && canApprove && (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={approvalNotes[session.id] ?? ""}
                        onChange={(e) =>
                          setApprovalNotes((prev) => ({
                            ...prev,
                            [session.id]: e.target.value,
                          }))
                        }
                        placeholder="Catatan keputusan Owner (opsional)"
                        className="h-12 min-w-[240px] flex-1 rounded-lg border bg-white px-3 text-sm"
                        style={{ borderColor: "var(--agf-border)" }}
                      />
                      <button
                        type="button"
                        onClick={() => handleDecide(session.id, "ditolak")}
                        className="inline-flex h-12 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Tolak
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecide(session.id, "disetujui")}
                        className="inline-flex h-12 items-center gap-2 rounded-lg px-5 text-sm font-bold text-white"
                        style={{ backgroundColor: "var(--agf-success)" }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Setujui &amp; Terapkan Adj.
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Bagian Pengeluaran Promosi / Sample (Tab Promosi AS-IS) */}
          <div className="grid gap-6 border-t pt-6 lg:grid-cols-3" style={{ borderColor: "var(--agf-border)" }}>
            <form
              onSubmit={handleRecordPromosi}
              className="space-y-4 rounded-xl border p-5 lg:col-span-1"
              style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
            >
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-fuchsia-600" />
                <h2
                  className="text-base font-semibold"
                  style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
                >
                  Catat Keluar Promosi / Sample
                </h2>
              </div>
              <p className="text-xs text-slate-600">
                Sesuai tab <strong>Promosi</strong> AS-IS (mis. free stuff / endorsement). Langsung
                memotong <strong>Stok Akhir</strong> tanpa dicatat sebagai omzet penjualan.
              </p>

              <div>
                <label htmlFor="promo-item" className="mb-1 block text-xs font-bold text-slate-700">
                  Artikel
                </label>
                <select
                  id="promo-item"
                  value={promoItemId}
                  onChange={(e) => setPromoItemId(Number(e.target.value))}
                  className="h-12 w-full rounded-lg border bg-white px-3 text-sm"
                  style={{ borderColor: "var(--agf-border)" }}
                >
                  {state.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama} (Sisa {item.stokSistem})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="promo-qty" className="mb-1 block text-xs font-bold text-slate-700">
                    Qty
                  </label>
                  <input
                    id="promo-qty"
                    type="number"
                    min={1}
                    value={promoQty}
                    onChange={(e) => setPromoQty(Number(e.target.value))}
                    className="h-12 w-full rounded-lg border bg-white px-3 text-sm font-bold"
                    style={{ borderColor: "var(--agf-border)" }}
                  />
                </div>
                <div className="col-span-2">
                  <label htmlFor="promo-desc" className="mb-1 block text-xs font-bold text-slate-700">
                    Keperluan / Deskripsi
                  </label>
                  <input
                    id="promo-desc"
                    type="text"
                    value={promoDeskripsi}
                    onChange={(e) => setPromoDeskripsi(e.target.value)}
                    className="h-12 w-full rounded-lg border bg-white px-3 text-sm"
                    style={{ borderColor: "var(--agf-border)" }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!canCount}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border px-4 text-sm font-bold text-fuchsia-800 transition-colors hover:bg-fuchsia-50 disabled:opacity-50"
                style={{ borderColor: "#F0ABFC", backgroundColor: "#FDF4FF" }}
              >
                <ArrowUpRight className="h-4 w-4" />
                Catat Keluar Promosi
              </button>
            </form>

            <div
              className="overflow-x-auto rounded-xl border lg:col-span-2"
              style={{ backgroundColor: "var(--agf-surface)", borderColor: "var(--agf-border)" }}
            >
              <div className="border-b px-5 py-4" style={{ borderColor: "var(--agf-border)" }}>
                <h3
                  className="text-base font-semibold"
                  style={{ fontFamily: "var(--font-heading)", color: "var(--agf-ink)" }}
                >
                  Riwayat Pengeluaran Promosi (Tab Promosi AS-IS)
                </h3>
              </div>
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Deskripsi</th>
                    <th className="px-4 py-3">Artikel</th>
                    <th className="px-3 py-3 text-right">Qty</th>
                    {isOwner && <th className="px-4 py-3 text-right">Total HPP</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.promosiRecords.map((rec) => (
                    <tr key={rec.id}>
                      <td className="px-4 py-3 text-slate-700">{rec.tanggal}</td>
                      <td className="px-4 py-3 text-slate-800">{rec.deskripsi}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{rec.namaArtikel}</p>
                        <p className="text-xs text-slate-500">{rec.kategori}</p>
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-rose-700">-{rec.qty}</td>
                      {isOwner && (
                        <td className="px-4 py-3 text-right font-semibold text-slate-900">
                          {formatRupiah(rec.total)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
