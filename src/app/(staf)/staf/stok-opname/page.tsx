"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  StafEmptyState,
  StafErrorState,
  StafForbiddenState,
  StafLoadingState,
} from "@/components/staf/staf-states";
import {
  computeTotalKeluar,
  evaluateStockHealth,
  type AgfSeries,
  type StockHealthStatus,
  type StockZonaKode,
} from "@/modules/inventory/domain/stock-opname";
import type { InventoryWorkspaceDto } from "@/modules/inventory/services/demo-inventory-service";
import { useStaffSession } from "@/shared/auth/role-session";
import { cn } from "@/shared/utils/cn";

type ActiveTab = "kartu" | "sesi" | "approval" | "po";

const HEALTH_LABEL: Record<StockHealthStatus, { label: string; bg: string; border: string }> = {
  aman: { label: "Aman", bg: "var(--agf-success-tint)", border: "var(--agf-success)" },
  menipis: { label: "Menipis", bg: "var(--agf-warning-tint)", border: "var(--agf-warning)" },
  selisih: { label: "Ada Adj.", bg: "var(--agf-accent-tint)", border: "var(--agf-accent)" },
  minus: { label: "Minus", bg: "var(--agf-error-tint)", border: "var(--agf-error)" },
};

function formatRp(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

function StokOpnameContent() {
  const searchParams = useSearchParams();
  const { session } = useStaffSession();

  const initialTab = ((): ActiveTab => {
    const t = searchParams.get("tab");
    if (t === "sesi" || t === "approval" || t === "po" || t === "kartu") return t;
    return "kartu";
  })();

  const [tab, setTab] = useState<ActiveTab>(initialTab);
  const [workspace, setWorkspace] = useState<InventoryWorkspaceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [selectedZona, setSelectedZona] = useState<StockZonaKode | "semua">("semua");
  const [search, setSearch] = useState("");
  const [lineSearch, setLineSearch] = useState("");
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);

  // Input hitung per baris (itemId -> string)
  const [draftCounts, setDraftCounts] = useState<Record<number, number>>({});
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});

  // Form pengajuan koreksi (UC-12A)
  const [submitAlasan, setSubmitAlasan] = useState("");
  const [submitBukti, setSubmitBukti] = useState("");

  // Form keputusan Owner (UC-12B)
  const [decisionAlasan, setDecisionAlasan] = useState<Record<number, string>>({});

  // Form sesi baru
  const [newLokasi, setNewLokasi] = useState("");
  const [newSeri, setNewSeri] = useState<"semua" | AgfSeries>("semua");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "sesi" || t === "approval" || t === "po" || t === "kartu") {
      setTab(t);
    }
  }, [searchParams]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(null);
    try {
      const qs = selectedZona !== "semua" ? `?zona=${encodeURIComponent(selectedZona)}` : "";
      const res = await fetch(`/api/v1/staf/inventory${qs}`, { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as
        | InventoryWorkspaceDto
        | { error?: { code?: string; message?: string } }
        | null;

      if (res.status === 403) {
        setForbidden(
          (json && "error" in json ? json.error?.message : null) ??
            "Anda tidak berhak membuka data stok ini.",
        );
        setWorkspace(null);
        return;
      }
      if (!res.ok || !json || "error" in json) {
        setError(
          (json && "error" in json ? json.error?.message : null) ??
            "Gagal memuat data stok dari server.",
        );
        setWorkspace(null);
        return;
      }
      setWorkspace(json as InventoryWorkspaceDto);
    } catch {
      setError("Gagal terhubung ke server untuk memuat data stok.");
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, [selectedZona]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeSession = useMemo(() => {
    if (!workspace) return null;
    if (activeSessionId !== null) {
      return workspace.sessions.find((s) => s.id === activeSessionId) ?? null;
    }
    return workspace.sessions.find((s) => s.status === "draft") ?? workspace.sessions[0] ?? null;
  }, [workspace, activeSessionId]);

  useEffect(() => {
    if (!activeSession) return;
    const nextCounts: Record<number, number> = {};
    const nextNotes: Record<number, string> = {};
    for (const l of activeSession.lines) {
      nextCounts[l.itemId] = l.stokFisik;
      nextNotes[l.itemId] = l.catatan;
    }
    setDraftCounts(nextCounts);
    setDraftNotes(nextNotes);
  }, [activeSession?.id, activeSession?.lines]);

  const filteredItems = useMemo(() => {
    if (!workspace) return [];
    const q = search.trim().toLowerCase();
    return workspace.items.filter((i) => {
      if (!q) return true;
      return (
        i.sku.toLowerCase().includes(q) ||
        i.nama.toLowerCase().includes(q) ||
        i.lokasiRak.toLowerCase().includes(q)
      );
    });
  }, [workspace, search]);

  const filteredSessionLines = useMemo(() => {
    if (!activeSession) return [];
    const q = lineSearch.trim().toLowerCase();
    return activeSession.lines.filter((l) => {
      if (!q) return true;
      return (
        l.sku.toLowerCase().includes(q) ||
        l.nama.toLowerCase().includes(q) ||
        l.lokasiRak.toLowerCase().includes(q) ||
        (l.kodeBatch ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeSession, lineSearch]);

  async function postAction(payload: Record<string, unknown>, successMessage: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/staf/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as {
        workspace?: InventoryWorkspaceDto;
        sessionId?: number;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.workspace) {
        setFeedback({
          ok: false,
          text: json?.error?.message ?? "Tindakan ditolak oleh server.",
        });
        return null;
      }
      setWorkspace(json.workspace);
      setFeedback({ ok: true, text: successMessage });
      return json;
    } catch {
      setFeedback({ ok: false, text: "Koneksi ke server terputus." });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSession() {
    const res = await postAction(
      {
        action: "create_session",
        zonaKode:
          selectedZona !== "semua"
            ? selectedZona
            : workspace?.activeZona ?? workspace?.allowedZones[0] ?? "AGF-JADI",
        lokasi: newLokasi || undefined,
        seriFilter: newSeri,
      },
      "Sesi hitung fisik baru dibuat. Saldo buku tetap sampai pengajuan disetujui Owner.",
    );
    if (res?.sessionId) {
      setActiveSessionId(res.sessionId);
      setTab("sesi");
    }
  }

  async function handleSaveLine(itemId: number, expectedVersi: number) {
    if (!activeSession) return;
    await postAction(
      {
        action: "update_line",
        sessionId: activeSession.id,
        itemId,
        stokFisik: draftCounts[itemId] ?? 0,
        catatan: draftNotes[itemId] ?? "",
        expectedVersi,
      },
      "Hitungan fisik tersimpan. Saldo buku belum berubah.",
    );
  }

  async function handleSubmitSession() {
    if (!activeSession) return;
    const res = await postAction(
      {
        action: "submit_session",
        sessionId: activeSession.id,
        alasanPengajuan: submitAlasan,
        buktiRef: submitBukti,
      },
      `Sesi ${activeSession.kodeSesi} diajukan ke Owner. Saldo buku tetap selama menunggu.`,
    );
    if (res) {
      setSubmitAlasan("");
      setSubmitBukti("");
      setTab("approval");
    }
  }

  async function handleDecide(sessionId: number, decision: "disetujui" | "ditolak") {
    const alasan = decisionAlasan[sessionId] ?? "";
    await postAction(
      { action: "decide_session", sessionId, decision, alasan },
      decision === "disetujui"
        ? "Koreksi disetujui. Tepat satu mutasi penyesuaian dibukukan ke Kartu Stok."
        : "Pengajuan koreksi ditolak. Saldo buku tetap tidak berubah.",
    );
  }

  if (loading) return <StafLoadingState label="Memuat data stok dan opname…" />;
  if (forbidden) return <StafForbiddenState message={forbidden} />;
  if (error || !workspace) {
    return (
      <StafErrorState
        message={error ?? "Data stok tidak tersedia."}
        onRetry={() => void loadData()}
      />
    );
  }

  const pendingSessions = workspace.sessions.filter((s) => s.status === "menunggu_approval");
  const totalUnit = workspace.items.reduce((sum, i) => sum + i.stokSistem, 0);
  const totalNilaiHpp = workspace.canViewHpp
    ? workspace.items.reduce((sum, i) => sum + Math.max(0, i.stokSistem) * (i.hpp ?? 0), 0)
    : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Header Modul */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">Stok &amp; Opname</h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Zona dapat diakses: <strong>{workspace.allowedZones.join(", ")}</strong>
            {!workspace.canViewHpp && " · Data HPP disembunyikan sesuai hak akses"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspace.canCount && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCreateSession()}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Mulai sesi opname
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void postAction(
                { action: "reset_demo" },
                "Data uji stok & opname dikembalikan ke baseline.",
              )
            }
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset uji
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold text-[var(--agf-ink)]",
            feedback.ok
              ? "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
              : "border-[var(--agf-error)] bg-[var(--agf-error-tint)]",
          )}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--agf-success)]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--agf-error)]" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Ringkasan KPI Ringkas */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Total unit</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">{totalUnit}</p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">SKU di zona</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            {workspace.items.length}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Menunggu keputusan</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            {pendingSessions.length}
          </p>
        </div>
        {workspace.canViewHpp && totalNilaiHpp !== null ? (
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">
              Nilai persediaan (HPP · Owner)
            </p>
            <p className="mt-1 text-xl font-semibold text-[var(--agf-ink)]">
              {formatRp(totalNilaiHpp)}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Mutasi tercatat</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
              {workspace.mutations.length}
            </p>
          </div>
        )}
      </section>

      {/* Filter Zona (khusus akun yang berhak >1 zona seperti Owner) & Tab Navigasi */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Tab stok dan opname">
          {(
            [
              ["kartu", "Kartu Stok"],
              ["sesi", "Hitung Fisik"],
              ["approval", `Pengajuan (${pendingSessions.length})`],
              ["po", "PO Masuk"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex h-11 items-center rounded-lg px-4 text-sm font-bold transition-colors",
                tab === id
                  ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                  : "border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {workspace.allowedZones.length > 1 && (
          <label className="flex items-center gap-2 text-xs font-bold text-[var(--agf-ink)]">
            <span>Zona:</span>
            <select
              value={selectedZona}
              onChange={(e) => setSelectedZona(e.target.value as StockZonaKode | "semua")}
              className="h-11 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm font-semibold text-[var(--agf-ink)]"
            >
              <option value="semua">Semua zona</option>
              {workspace.allowedZones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* TAB 1: KARTU STOK */}
      {tab === "kartu" && (
        <section className="flex flex-col gap-4">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--agf-ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari SKU, nama artikel, atau rak…"
              aria-label="Cari kartu stok"
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] pr-4 pl-10 text-base text-[var(--agf-ink)]"
            />
          </div>

          {filteredItems.length === 0 ? (
            <StafEmptyState
              title="Tidak ada item ditemukan"
              description="Coba ubah kata kunci pencarian atau pilih zona lain."
            />
          ) : (
            <>
              {/* Mobile Cards (bebas overflow horizontal di 320px+) */}
              <div className="flex flex-col gap-3 md:hidden">
                {filteredItems.map((item) => {
                  const h = evaluateStockHealth(item);
                  const badge = HEALTH_LABEL[h];
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                            {item.sku} · {item.zonaKode} · {item.lokasiRak}
                          </p>
                          <p className="truncate text-base font-semibold text-[var(--agf-ink)]">
                            {item.nama}
                          </p>
                        </div>
                        <span
                          className="inline-flex h-7 shrink-0 items-center rounded-full border px-2.5 text-xs font-bold text-[var(--agf-ink)]"
                          style={{ backgroundColor: badge.bg, borderColor: badge.border }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <dl className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-[var(--agf-canvas)] p-2.5 text-center text-xs">
                        <div>
                          <dt className="text-[var(--agf-ink-muted)]">Awal</dt>
                          <dd className="font-bold">{item.stokAwal}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--agf-ink-muted)]">Masuk</dt>
                          <dd className="font-bold">{item.masukPo}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--agf-ink-muted)]">Adj.</dt>
                          <dd className="font-bold">{item.adjustment}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--agf-ink-muted)]">Akhir</dt>
                          <dd className="text-sm font-bold text-[var(--agf-ink)]">
                            {item.stokSistem}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] md:block">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-[var(--agf-canvas)] text-xs font-bold uppercase text-[var(--agf-ink-muted)]">
                    <tr>
                      <th className="px-4 py-3">SKU &amp; Artikel</th>
                      <th className="px-4 py-3">Zona / Rak</th>
                      <th className="px-4 py-3 text-right">Awal</th>
                      <th className="px-4 py-3 text-right">Masuk</th>
                      <th className="px-4 py-3 text-right">Keluar</th>
                      <th className="px-4 py-3 text-right">Adj.</th>
                      <th className="px-4 py-3 text-right">Saldo Buku</th>
                      {workspace.canViewHpp && <th className="px-4 py-3 text-right">HPP</th>}
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => {
                      const h = evaluateStockHealth(item);
                      const badge = HEALTH_LABEL[h];
                      return (
                        <tr key={item.id} className="border-t border-[var(--agf-border)]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--agf-ink)]">{item.nama}</p>
                            <p className="font-mono text-xs text-[var(--agf-ink-muted)]">
                              {item.sku}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--agf-ink-muted)]">
                            {item.zonaKode} · {item.lokasiRak}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{item.stokAwal}</td>
                          <td className="px-4 py-3 text-right font-mono">{item.masukPo}</td>
                          <td className="px-4 py-3 text-right font-mono">
                            {computeTotalKeluar(item.keluar)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{item.adjustment}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold">
                            {item.stokSistem}
                          </td>
                          {workspace.canViewHpp && (
                            <td className="px-4 py-3 text-right font-mono text-xs">
                              {formatRp(item.hpp ?? 0)}
                            </td>
                          )}
                          <td className="px-4 py-3">
                            <span
                              className="inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-bold text-[var(--agf-ink)]"
                              style={{ backgroundColor: badge.bg, borderColor: badge.border }}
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
            </>
          )}
        </section>
      )}

      {/* TAB 2: SESI HITUNG FISIK (UC-11 & UC-12A — Ramah HP + Cari Kode Tercetak) */}
      {tab === "sesi" && (
        <section className="flex flex-col gap-4">
          {!activeSession ? (
            <StafEmptyState
              title="Belum ada sesi opname"
              description="Mulai sesi opname baru untuk mencatat hitungan fisik pada zona Anda."
            />
          ) : (
            <>
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                    {activeSession.kodeSesi} · Zona {activeSession.zonaKode} · Status:{" "}
                    {activeSession.status}
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold text-[var(--agf-ink)]">
                    {activeSession.lokasi}
                  </h2>
                  <p className="text-xs text-[var(--agf-ink-muted)]">
                    Hasil hitung disimpan terpisah dari saldo buku hingga disetujui Owner.
                  </p>
                </div>

                <label className="flex min-w-0 flex-col gap-1 text-xs font-bold sm:flex-row sm:items-center sm:gap-2">
                  <span className="shrink-0">Pilih sesi:</span>
                  <select
                    value={activeSession.id}
                    onChange={(e) => setActiveSessionId(Number(e.target.value))}
                    className="h-11 w-full min-w-0 max-w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm sm:w-auto"
                  >
                    {workspace.sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.kodeSesi} ({s.status})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Fallback Pencarian Kode Tercetak / Batch / SKU (NFR-06) */}
              <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
                <label
                  htmlFor="opname-code-search"
                  className="mb-1.5 block text-sm font-bold text-[var(--agf-ink)]"
                >
                  Cari kode tercetak, SKU, rak, atau nomor batch (alternatif kamera HP)
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--agf-ink-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="opname-code-search"
                    type="search"
                    value={lineSearch}
                    onChange={(e) => setLineSearch(e.target.value)}
                    placeholder="Contoh: B-0803-01, CSL-VLC, atau RAK-D1"
                    className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] pr-4 pl-10 text-base text-[var(--agf-ink)]"
                  />
                </div>
              </div>

              {/* Baris Hitung Fisik */}
              <div className="flex flex-col gap-3">
                {filteredSessionLines.map((line) => {
                  const val = draftCounts[line.itemId] ?? line.stokFisik;
                  const diff = val - line.stokSistem;
                  const editable = activeSession.status === "draft" && workspace.canCount;

                  return (
                    <article
                      key={line.itemId}
                      className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                            {line.sku} · {line.lokasiRak}
                            {line.kodeBatch ? ` · Batch ${line.kodeBatch}` : ""}
                          </p>
                          <h3 className="text-base font-semibold text-[var(--agf-ink)]">
                            {line.nama}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <span className="rounded-md bg-[var(--agf-canvas)] px-2.5 py-1 font-semibold">
                            Buku: <strong>{line.stokSistem}</strong>
                          </span>
                          <span
                            className="rounded-md px-2.5 py-1 font-bold text-[var(--agf-ink)]"
                            style={{
                              backgroundColor:
                                diff === 0
                                  ? "var(--agf-success-tint)"
                                  : "var(--agf-warning-tint)",
                            }}
                          >
                            Selisih: {diff > 0 ? `+${diff}` : diff}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[120px_1fr_auto] sm:items-end">
                        <div>
                          <label
                            htmlFor={`fisik-${line.itemId}`}
                            className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                          >
                            Hitungan fisik
                          </label>
                          <input
                            id={`fisik-${line.itemId}`}
                            type="number"
                            min={0}
                            disabled={!editable}
                            value={val}
                            onChange={(e) =>
                              setDraftCounts((prev) => ({
                                ...prev,
                                [line.itemId]: Math.max(0, Number(e.target.value)),
                              }))
                            }
                            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 font-mono text-base font-bold text-[var(--agf-ink)] disabled:bg-[var(--agf-canvas)]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`note-${line.itemId}`}
                            className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                          >
                            Catatan selisih / hitung ulang
                          </label>
                          <input
                            id={`note-${line.itemId}`}
                            type="text"
                            disabled={!editable}
                            value={draftNotes[line.itemId] ?? ""}
                            onChange={(e) =>
                              setDraftNotes((prev) => ({
                                ...prev,
                                [line.itemId]: e.target.value,
                              }))
                            }
                            placeholder="Alasan selisih jika ada"
                            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm text-[var(--agf-ink)] disabled:bg-[var(--agf-canvas)]"
                          />
                        </div>

                        {editable && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSaveLine(line.itemId, line.versi)}
                            className="inline-flex h-12 items-center justify-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                          >
                            Simpan hitung
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Form Ajukan Koreksi ke Owner (UC-12A) */}
              {activeSession.status === "draft" && workspace.canCount && (
                <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
                  <h3 className="text-base font-semibold text-[var(--agf-ink)]">
                    Ajukan koreksi stok ke Owner (UC-12A)
                  </h3>
                  <p className="mt-1 text-xs text-[var(--agf-ink-muted)]">
                    Sertakan alasan dan referensi bukti hitung. Saldo buku tetap tidak berubah
                    sampai Owner dari akun lain menyetujuinya.
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="submit-alasan"
                        className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                      >
                        Alasan pengajuan (wajib)
                      </label>
                      <input
                        id="submit-alasan"
                        type="text"
                        value={submitAlasan}
                        onChange={(e) => setSubmitAlasan(e.target.value)}
                        placeholder="Contoh: Selisih 1 pasang saat cek fisik Rak D"
                        className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="submit-bukti"
                        className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                      >
                        Referensi bukti / foto (wajib)
                      </label>
                      <input
                        id="submit-bukti"
                        type="text"
                        value={submitBukti}
                        onChange={(e) => setSubmitBukti(e.target.value)}
                        placeholder="Contoh: FOTO-OPN-RAKD-01.jpg"
                        className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSubmitSession()}
                    className="mt-4 inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Ajukan ke Owner
                  </button>
                </div>
              )}

              {/* Opsi Buat Sesi Kustom */}
              {workspace.canCount && (
                <details className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 text-sm">
                  <summary className="cursor-pointer font-semibold text-[var(--agf-ink)]">
                    Opsi lokasi &amp; filter seri untuk sesi baru
                  </summary>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={newLokasi}
                      onChange={(e) => setNewLokasi(e.target.value)}
                      placeholder="Nama lokasi / rak"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    />
                    <select
                      value={newSeri}
                      onChange={(e) => setNewSeri(e.target.value as "semua" | AgfSeries)}
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    >
                      <option value="semua">Semua seri</option>
                      <option value="ANKLE SERIES">Ankle Series</option>
                      <option value="CASUAL SERIES">Casual Series</option>
                      <option value="WUDHU SERIES">Wudhu Series</option>
                    </select>
                  </div>
                </details>
              )}
            </>
          )}
        </section>
      )}

      {/* TAB 3: PENGAJUAN & KEPUTUSAN KOREKSI (UC-12B) */}
      {tab === "approval" && (
        <section className="flex flex-col gap-4">
          {workspace.sessions.filter((s) => s.status !== "draft").length === 0 ? (
            <StafEmptyState
              title="Belum ada pengajuan koreksi stok"
              description="Pengajuan dari Staf Gudang akan muncul di sini untuk ditinjau Owner."
            />
          ) : (
            workspace.sessions
              .filter((s) => s.status !== "draft")
              .map((s) => {
                const isSelfSubmitted =
                  session !== null &&
                  s.diajukanOlehAccountId !== null &&
                  session.accountId === s.diajukanOlehAccountId;
                const canDecideThis =
                  workspace.canApprove && s.status === "menunggu_approval" && !isSelfSubmitted;

                return (
                  <article
                    key={s.id}
                    className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                          {s.kodeSesi} · Zona {s.zonaKode} · Diajukan oleh:{" "}
                          {s.diajukanOlehNama ?? s.dibuatOleh}
                        </p>
                        <h2 className="mt-0.5 text-lg font-semibold text-[var(--agf-ink)]">
                          {s.lokasi}
                        </h2>
                        {s.alasanPengajuan && (
                          <p className="mt-1 text-sm text-[var(--agf-ink)]">
                            Alasan pengaju: {s.alasanPengajuan}
                            {s.buktiRef ? ` · Bukti: ${s.buktiRef}` : ""}
                          </p>
                        )}
                      </div>

                      <span
                        className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[var(--agf-ink)]"
                        style={{
                          backgroundColor:
                            s.status === "disetujui"
                              ? "var(--agf-success-tint)"
                              : s.status === "ditolak"
                                ? "var(--agf-error-tint)"
                                : "var(--agf-warning-tint)",
                        }}
                      >
                        {s.status === "disetujui" ? (
                          <CheckCircle2 className="h-4 w-4 text-[var(--agf-success)]" aria-hidden="true" />
                        ) : s.status === "ditolak" ? (
                          <XCircle className="h-4 w-4 text-[var(--agf-error)]" aria-hidden="true" />
                        ) : (
                          <ClipboardCheck className="h-4 w-4 text-[var(--agf-warning)]" aria-hidden="true" />
                        )}
                        {s.status === "menunggu_approval"
                          ? "Menunggu keputusan Owner"
                          : s.status === "disetujui"
                            ? "Disetujui (1 mutasi dibukukan)"
                            : "Ditolak (saldo tetap)"}
                      </span>
                    </div>

                    {/* Rincian baris berselisih */}
                    <div className="mt-3 flex flex-col gap-1.5 rounded-lg bg-[var(--agf-canvas)] p-3 text-xs">
                      {s.lines.map((l) => (
                        <div
                          key={l.itemId}
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--agf-border)]/60 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <span className="font-semibold text-[var(--agf-ink)]">
                            {l.sku} · {l.nama}
                          </span>
                          <span className="font-mono text-[var(--agf-ink)]">
                            Buku {l.stokSistem} → Fisik {l.stokFisik} (
                            <strong>{l.selisih > 0 ? `+${l.selisih}` : l.selisih}</strong>)
                          </span>
                        </div>
                      ))}
                      {workspace.canViewHpp && s.ringkasan.dampakNilaiHpp !== undefined && (
                        <p className="pt-1 font-bold text-[var(--agf-ink)]">
                          Dampak nilai HPP (khusus Owner): {formatRp(s.ringkasan.dampakNilaiHpp)}
                        </p>
                      )}
                    </div>

                    {/* Pemisahan petugas: peringatan bila pengaju membuka sebagai Owner */}
                    {workspace.canApprove && s.status === "menunggu_approval" && isSelfSubmitted && (
                      <div
                        role="alert"
                        className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--agf-error)] bg-[var(--agf-error-tint)] p-3 text-xs font-semibold text-[var(--agf-ink)]"
                      >
                        <ShieldAlert
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--agf-error)]"
                          aria-hidden="true"
                        />
                        <span>
                          Pemisahan petugas: pengajuan ini dibuat oleh akun Anda sendiri. Ganti
                          peran tidak meloloskan persetujuan sendiri — keputusan wajib dilakukan
                          dari akun Owner lain.
                        </span>
                      </div>
                    )}

                    {/* Panel Keputusan Owner */}
                    {canDecideThis && (
                      <div className="mt-4 flex flex-col gap-3 border-t border-[var(--agf-border)] pt-4">
                        <div>
                          <label
                            htmlFor={`alasan-dec-${s.id}`}
                            className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                          >
                            Alasan keputusan Owner (wajib)
                          </label>
                          <input
                            id={`alasan-dec-${s.id}`}
                            type="text"
                            value={decisionAlasan[s.id] ?? ""}
                            onChange={(e) =>
                              setDecisionAlasan((prev) => ({ ...prev, [s.id]: e.target.value }))
                            }
                            placeholder="Catat alasan persetujuan atau penolakan untuk jejak audit"
                            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDecide(s.id, "disetujui")}
                            className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                          >
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            Setujui &amp; bukukan koreksi
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDecide(s.id, "ditolak")}
                            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            Tolak pengajuan
                          </button>
                        </div>
                      </div>
                    )}

                    {s.diputuskanOleh && (
                      <p className="mt-3 text-xs text-[var(--agf-ink-muted)]">
                        Diputuskan oleh <strong>{s.diputuskanOleh}</strong>
                        {s.diputuskanOlehPeran ? ` (${s.diputuskanOlehPeran})` : ""}
                        {s.catatanApproval ? ` — "${s.catatanApproval}"` : ""}
                        {s.mutasiLedgerIds.length > 0
                          ? ` · Ref mutasi: ${s.mutasiLedgerIds.join(", ")}`
                          : ""}
                      </p>
                    )}
                  </article>
                );
              })
          )}

          {/* Riwayat Audit & Mutasi Ledger (NFR-08) */}
          {workspace.audits.length > 0 && (
            <details className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 text-xs">
              <summary className="cursor-pointer font-bold text-[var(--agf-ink)]">
                Log audit koreksi stok ({workspace.audits.length} entri)
              </summary>
              <ol className="mt-3 flex flex-col gap-2">
                {workspace.audits.slice(0, 10).map((a) => (
                  <li
                    key={a.id}
                    className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] p-2.5"
                  >
                    <p className="font-bold text-[var(--agf-ink)]">
                      {a.aksi} · {a.akunNama} ({a.peranAktif}) · Zona {a.zonaKode}
                    </p>
                    <p className="text-[var(--agf-ink-muted)]">
                      Alasan: {a.alasan}
                      {a.buktiRef ? ` · Bukti: ${a.buktiRef}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      )}

      {/* TAB 4: PO MASUK */}
      {tab === "po" && (
        <section className="flex flex-col gap-3">
          {workspace.poRecords.length === 0 ? (
            <StafEmptyState
              title="Belum ada catatan PO masuk pada zona ini"
              description="Penerimaan batch dari Aurora akan otomatis menambah daftar PO masuk di zona AGF-JADI."
            />
          ) : (
            workspace.poRecords.map((po) => (
              <article
                key={po.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                    Batch #{po.noBatch} · {po.tanggal} · {po.vendor}
                  </p>
                  <p className="text-sm font-semibold text-[var(--agf-ink)]">
                    {po.sku} · {po.namaArtikel} ({po.qty} psg)
                  </p>
                  <p className="text-xs text-[var(--agf-ink-muted)]">{po.catatan}</p>
                </div>
                {workspace.canViewHpp && po.total !== undefined && (
                  <p className="font-mono text-sm font-bold text-[var(--agf-ink)]">
                    {formatRp(po.total)}
                  </p>
                )}
              </article>
            ))
          )}
        </section>
      )}
    </div>
  );
}

export default function StokOpnamePage() {
  return (
    <Suspense fallback={<StafLoadingState label="Memuat modul Stok & Opname…" />}>
      <StokOpnameContent />
    </Suspense>
  );
}
