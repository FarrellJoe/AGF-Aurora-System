"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  canApproveOpname,
  canConductOpname,
  computeOpnameSummary,
  evaluateStockHealth,
  type OpnameSession,
  type StockProductItem,
} from "@/modules/inventory/domain/stock-opname";
import {
  getActiveStaffProfile,
  type ActiveStaffProfile,
} from "@/shared/auth/role-session";
import {
  opnameCreateSession,
  opnameDecideApproval,
  opnameGetSnapshot,
  opnameSubmitForApproval,
  opnameUpdateLineCount,
} from "@/shared/demo/opname-store";
import { cn } from "@/shared/utils/cn";

type ActiveTab = "stok" | "opname" | "approval";

export default function StokOpnamePage() {
  const [profile, setProfile] = useState<ActiveStaffProfile | null>(null);
  const [tab, setTab] = useState<ActiveTab>("stok");
  const [items, setItems] = useState<StockProductItem[]>([]);
  const [sessions, setSessions] = useState<OpnameSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [healthFilter, setHealthFilter] = useState<"" | "stok_aman" | "stok_menipis" | "selisih">(
    "",
  );
  const [approvalNotes, setApprovalNotes] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function reloadData() {
    const snap = opnameGetSnapshot();
    setItems(snap.items);
    setSessions(snap.sessions);
    const running = snap.sessions.find((s) => s.status === "berjalan");
    if (running) setActiveSessionId(running.id);
  }

  useEffect(() => {
    setProfile(getActiveStaffProfile());
    reloadData();
    const onChange = () => setProfile(getActiveStaffProfile());
    window.addEventListener("agf-profile-changed", onChange);
    return () => window.removeEventListener("agf-profile-changed", onChange);
  }, []);

  const roles = profile?.peran ?? ["owner"];
  const bolehHitung = canConductOpname(roles);
  const bolehApprove = canApproveOpname(roles);

  const stockMetrics = useMemo(() => {
    let aman = 0;
    let perluPerhatian = 0;
    for (const it of items) {
      const h = evaluateStockHealth(it);
      if (h.status === "stok_aman") aman += 1;
      else perluPerhatian += 1;
    }
    return { total: items.length, aman, perluPerhatian };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const h = evaluateStockHealth(it);
      if (healthFilter && h.status !== healthFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          it.sku.toLowerCase().includes(q) ||
          it.nama.toLowerCase().includes(q) ||
          it.lokasiRak.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, healthFilter, searchQuery]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId && s.status === "berjalan") ?? null,
    [sessions, activeSessionId],
  );

  const pendingApprovals = useMemo(
    () => sessions.filter((s) => s.status === "menunggu_approval"),
    [sessions],
  );

  function handleStartSession() {
    if (!bolehHitung) {
      setFeedback({
        ok: false,
        text: "Hanya peran Warehouse Staff atau Owner yang dapat memulai sesi stok opname.",
      });
      return;
    }
    const created = opnameCreateSession("Gudang Utama AGF", profile?.nama ?? "Tim Gudang");
    reloadData();
    setActiveSessionId(created.id);
    setTab("opname");
    setFeedback({
      ok: true,
      text: `Sesi ${created.kodeSesi} dimulai. Masukkan jumlah stok fisik tiap SKU.`,
    });
  }

  function handleCountChange(itemId: number, rawValue: string, catatan: string) {
    if (!activeSession) return;
    const parsed = rawValue === "" ? null : Math.max(0, Number(rawValue));
    opnameUpdateLineCount(
      activeSession.id,
      itemId,
      parsed !== null && Number.isNaN(parsed) ? null : parsed,
      catatan,
    );
    reloadData();
  }

  function handleSubmitApproval() {
    if (!activeSession) return;
    const res = opnameSubmitForApproval(activeSession.id);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      reloadData();
      setTab("approval");
    }
  }

  function handleDecide(sessionId: number, decision: "disetujui" | "ditolak") {
    if (!bolehApprove) {
      setFeedback({
        ok: false,
        text: "Hanya peran Owner yang dapat menyetujui atau menolak penyesuaian stok opname.",
      });
      return;
    }
    const res = opnameDecideApproval({
      sessionId,
      decision,
      approverName: profile?.nama ?? "Owner",
      catatan: approvalNotes[sessionId] ?? "",
    });
    setFeedback({ ok: res.ok, text: res.message });
    reloadData();
  }

  const activeSummary = activeSession ? computeOpnameSummary(activeSession.baris) : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Header ala AGF Style Guide Bagian 11 */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            Gudang &amp; Inventaris /{" "}
            <span className="font-bold text-[var(--agf-ink)]">Stok Opname</span>
          </p>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">
            Stok produk &amp; opname
          </h1>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            Pantau setiap pasangan kaos kaki AGF, hitung stok fisik gudang, dan kelola
            persetujuan selisih.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartSession}
          disabled={!bolehHitung || Boolean(activeSession)}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>{activeSession ? `Sesi ${activeSession.kodeSesi} berjalan` : "Mulai sesi opname"}</span>
        </button>
      </div>

      {/* 3 Kartu Ringkasan persis AGF Style Guide Bagian 11 */}
      <section aria-label="Ringkasan stok gudang" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-sm font-bold text-[var(--agf-ink-muted)]">Total SKU</p>
          <p className="mt-1 font-[var(--font-heading)] text-3xl font-semibold text-[var(--agf-ink)]">
            {stockMetrics.total}
          </p>
          <p className="text-xs text-[var(--agf-ink-muted)]">Aktif di Gudang Utama AGF</p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-sm font-bold text-[var(--agf-ink-muted)]">Stok aman</p>
          <p className="mt-1 font-[var(--font-heading)] text-3xl font-semibold text-[var(--agf-success)]">
            {stockMetrics.aman}
          </p>
          <p className="text-xs text-[var(--agf-ink-muted)]">Di atas batas minimum</p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-sm font-bold text-[var(--agf-ink-muted)]">Perlu perhatian</p>
          <p className="mt-1 font-[var(--font-heading)] text-3xl font-semibold text-[var(--agf-error)]">
            {stockMetrics.perluPerhatian}
          </p>
          <p className="text-xs text-[var(--agf-ink-muted)]">
            Stok menipis atau ada selisih · {pendingApprovals.length} tunggu approval
          </p>
        </div>
      </section>

      {/* Tab Navigasi 3 Bagian */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--agf-border)] pb-2">
        <button
          type="button"
          onClick={() => setTab("stok")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors",
            tab === "stok"
              ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
              : "bg-[var(--agf-surface)] text-[var(--agf-ink)] border border-[var(--agf-border)]",
          )}
        >
          <span>Daftar stok ({items.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("opname")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors",
            tab === "opname"
              ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
              : "bg-[var(--agf-surface)] text-[var(--agf-ink)] border border-[var(--agf-border)]",
          )}
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          <span>Sesi hitung fisik {activeSession ? "(Aktif)" : ""}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("approval")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors",
            tab === "approval"
              ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
              : "bg-[var(--agf-surface)] text-[var(--agf-ink)] border border-[var(--agf-border)]",
          )}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Approval &amp; riwayat ({pendingApprovals.length} menunggu)</span>
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-bold text-[var(--agf-ink)]",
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

      {/* TAB 1: Daftar Stok Produk */}
      {tab === "stok" && (
        <section className="overflow-hidden rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)]">
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--agf-border)] p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { value: "", label: "Semua" },
                  { value: "stok_aman", label: "Stok Aman" },
                  { value: "stok_menipis", label: "Stok Menipis" },
                  { value: "selisih", label: "Selisih" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value || "all"}
                  type="button"
                  onClick={() => setHealthFilter(opt.value)}
                  className={cn(
                    "h-8 rounded-md px-3 text-sm font-bold transition-colors",
                    healthFilter === opt.value
                      ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                      : "bg-[var(--agf-canvas)] text-[var(--agf-ink)]",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--agf-ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari SKU, nama produk, atau rak"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari SKU, produk, atau rak"
                className="h-10 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] pl-9 pr-3 text-sm text-[var(--agf-ink)]"
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--agf-border)]">
            {filteredItems.map((it) => {
              const health = evaluateStockHealth(it);
              return (
                <div
                  key={it.id}
                  className="grid grid-cols-1 gap-2 px-4 py-3.5 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-5">
                    <p className="text-base font-bold text-[var(--agf-ink)]">{it.nama}</p>
                    <p className="font-mono text-xs text-[var(--agf-ink-muted)]">
                      {it.sku} · {it.kategori}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="inline-flex rounded bg-[var(--agf-canvas)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--agf-ink)]">
                      {it.lokasiRak}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-base font-bold text-[var(--agf-ink)]">
                      {it.stokSistem} psg
                    </p>
                    <p className="text-xs text-[var(--agf-ink-muted)]">
                      Min. {it.stokMinimum} psg
                    </p>
                  </div>
                  <div className="sm:col-span-3 sm:text-right">
                    <span
                      className={cn(
                        "inline-flex h-8 items-center rounded-full px-3.5 text-xs font-bold text-[var(--agf-ink)]",
                        health.status === "stok_aman"
                          ? "bg-[var(--agf-success)]"
                          : health.status === "stok_menipis"
                            ? "bg-[var(--agf-warning)]"
                            : "bg-[var(--agf-error)]",
                      )}
                    >
                      {health.label}
                      {it.selisihTerakhir !== 0 ? ` (${it.selisihTerakhir})` : ""}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: Sesi Hitung Fisik */}
      {tab === "opname" && (
        <section className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          {!activeSession ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <ClipboardCheck className="h-10 w-10 text-[var(--agf-ink-muted)]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[var(--agf-ink)]">
                Belum ada sesi opname yang sedang berjalan
              </h2>
              <p className="max-w-md text-sm text-[var(--agf-ink-muted)]">
                Klik tombol &ldquo;Mulai sesi opname&rdquo; untuk menghitung stok fisik rak
                gudang dan mendeteksi selisih secara otomatis.
              </p>
              {!bolehHitung && (
                <Link
                  href="/staf/login"
                  className="text-sm font-bold text-[var(--agf-cta-hover)] underline"
                >
                  Ganti peran ke Tim Gudang atau Owner untuk memulai opname
                </Link>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--agf-border)] pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-[var(--agf-ink)]">
                    {activeSession.kodeSesi} · {activeSession.lokasi}
                  </h2>
                  <p className="text-sm text-[var(--agf-ink-muted)]">
                    Progress: <strong>{activeSummary?.sudahDihitung}</strong> /{" "}
                    {activeSummary?.totalSku} SKU terhitung · Selisih total:{" "}
                    <strong>{activeSummary?.totalSelisihUnit ?? 0}</strong> unit
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSubmitApproval}
                  disabled={!activeSummary?.semuaTerhitung}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-45"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Ajukan approval ke Owner</span>
                </button>
              </div>

              <div className="divide-y divide-[var(--agf-border)]">
                {activeSession.baris.map((line) => (
                  <div
                    key={line.itemId}
                    className="grid grid-cols-1 gap-3 py-3.5 md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-4">
                      <p className="text-sm font-bold text-[var(--agf-ink)]">{line.nama}</p>
                      <p className="font-mono text-xs text-[var(--agf-ink-muted)]">
                        {line.sku} · {line.lokasiRak}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-xs text-[var(--agf-ink-muted)]">Stok sistem</p>
                      <p className="text-base font-bold text-[var(--agf-ink)]">
                        {line.stokSistem}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <label
                        htmlFor={`fisik-${line.itemId}`}
                        className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                      >
                        Stok fisik
                      </label>
                      <input
                        id={`fisik-${line.itemId}`}
                        type="number"
                        min={0}
                        value={line.stokFisik === null ? "" : line.stokFisik}
                        onChange={(e) =>
                          handleCountChange(line.itemId, e.target.value, line.catatan)
                        }
                        placeholder="Isi angka"
                        className="h-11 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm font-bold text-[var(--agf-ink)]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-xs text-[var(--agf-ink-muted)]">Selisih</p>
                      {line.selisih === null ? (
                        <span className="text-xs text-[var(--agf-ink-muted)]">Belum dihitung</span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex h-7 items-center rounded-full px-3 text-xs font-bold text-[var(--agf-ink)]",
                            line.selisih === 0
                              ? "bg-[var(--agf-success)]"
                              : line.selisih > 0
                                ? "bg-[var(--agf-warning)]"
                                : "bg-[var(--agf-error)]",
                          )}
                        >
                          {line.selisih > 0 ? `+${line.selisih}` : line.selisih}
                        </span>
                      )}
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCountChange(line.itemId, String(line.stokSistem), "Cocok")
                        }
                        className="inline-flex h-9 w-full items-center justify-center rounded-md border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-2 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-border)]/60"
                      >
                        Sama sistem
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Approval Owner & Riwayat */}
      {tab === "approval" && (
        <div className="flex flex-col gap-4">
          {sessions.map((sesi) => {
            const sum = computeOpnameSummary(sesi.baris);
            return (
              <article
                key={sesi.id}
                className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--agf-border)] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[var(--agf-ink)]">
                      {sesi.kodeSesi} · {sesi.lokasi}
                    </h2>
                    <p className="text-xs text-[var(--agf-ink-muted)]">
                      Dihitung oleh {sesi.dibuatOleh} · Cocok: {sum.cocok} · Selisih lebih:{" "}
                      {sum.selisihLebih} · Selisih kurang: {sum.selisihKurang}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-bold text-[var(--agf-ink)]",
                      sesi.status === "disetujui"
                        ? "bg-[var(--agf-success)]"
                        : sesi.status === "ditolak"
                          ? "bg-[var(--agf-error)]"
                          : sesi.status === "menunggu_approval"
                            ? "bg-[var(--agf-warning)]"
                            : "bg-[var(--agf-cta-tint)]",
                    )}
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{sesi.status.replace(/_/g, " ")}</span>
                  </span>
                </div>

                {/* Daftar baris yang memiliki selisih */}
                <div className="mt-3 flex flex-col gap-1.5 text-sm">
                  {sesi.baris.map((b) => (
                    <div
                      key={b.itemId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-[var(--agf-canvas)] px-3 py-2"
                    >
                      <span>
                        <strong>{b.sku}</strong> — {b.nama}
                      </span>
                      <span className="font-mono text-xs">
                        Sistem: {b.stokSistem} → Fisik: {b.stokFisik ?? "—"} (Selisih:{" "}
                        <strong>
                          {b.selisih === null ? "—" : b.selisih > 0 ? `+${b.selisih}` : b.selisih}
                        </strong>
                        )
                      </span>
                    </div>
                  ))}
                </div>

                {sesi.status === "menunggu_approval" && (
                  <div className="mt-4 border-t border-[var(--agf-border)] pt-4">
                    {bolehApprove ? (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <div className="flex-1">
                          <label
                            htmlFor={`note-${sesi.id}`}
                            className="mb-1 block text-xs font-bold text-[var(--agf-ink)]"
                          >
                            Catatan persetujuan Owner
                          </label>
                          <input
                            id={`note-${sesi.id}`}
                            type="text"
                            value={approvalNotes[sesi.id] ?? ""}
                            onChange={(e) =>
                              setApprovalNotes((prev) => ({
                                ...prev,
                                [sesi.id]: e.target.value,
                              }))
                            }
                            placeholder="Mis. Disetujui, 3 pasang cacat masuk retur produksi"
                            className="h-11 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm text-[var(--agf-ink)]"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleDecide(sesi.id, "ditolak")}
                            className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[var(--agf-error)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-error-tint)]"
                          >
                            <XCircle className="h-4 w-4 text-[var(--agf-error)]" aria-hidden="true" />
                            <span>Tolak</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecide(sesi.id, "disetujui")}
                            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-[var(--agf-success)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:opacity-90"
                          >
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Setujui &amp; sesuaikan stok</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--agf-warning-tint)] px-4 py-2.5 text-sm text-[var(--agf-ink)]">
                        <span>
                          Menunggu persetujuan <strong>Owner</strong> (pemisahan wewenang).
                        </span>
                        <Link
                          href="/staf/login"
                          className="font-bold underline hover:text-[var(--agf-cta-hover)]"
                        >
                          Ganti peran ke Owner →
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
