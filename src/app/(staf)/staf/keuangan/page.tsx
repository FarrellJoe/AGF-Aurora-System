"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Unlock,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  StafEmptyState,
  StafErrorState,
  StafForbiddenState,
  StafLoadingState,
} from "@/components/staf/staf-states";
import {
  KANAL_KEUANGAN_LABEL,
  STATUS_PENCAIRAN_LABEL,
  computeTotalPotongan,
  isNettBalanced,
  type ExpenseEntry,
  type StatusPencairan,
} from "@/modules/finance/domain/reconciliation";
import type { FinanceWorkspaceDto } from "@/modules/finance/services/demo-finance-service";
import { cn } from "@/shared/utils/cn";

type FinanceTab = "recap" | "rekonsiliasi" | "bank" | "beban" | "periode";

function formatRp(value: number): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(abs);
  return value < 0 ? `(${formatted})` : formatted;
}

function KeuanganContent() {
  const searchParams = useSearchParams();
  const [workspace, setWorkspace] = useState<FinanceWorkspaceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [tab, setTab] = useState<FinanceTab>("rekonsiliasi");
  const [statusFilter, setStatusFilter] = useState<"semua" | StatusPencairan>("semua");

  // Form mutasi bank -> payout
  const [bankPayoutMap, setBankPayoutMap] = useState<Record<number, number | "">>({});

  // Form beban operasional
  const [expKategori, setExpKategori] = useState<ExpenseEntry["kategori"]>("packing");
  const [expDeskripsi, setExpDeskripsi] = useState("");
  const [expNominal, setExpNominal] = useState<number>(50000);
  const [expBukti, setExpBukti] = useState("");

  // Form tutup/buka periode (khusus Owner)
  const [periodReason, setPeriodReason] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(null);
    try {
      const res = await fetch("/api/v1/staf/finance", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as
        | FinanceWorkspaceDto
        | { error?: { message?: string } }
        | null;

      if (res.status === 403) {
        setForbidden(
          (json && "error" in json ? json.error?.message : null) ??
            "Anda tidak berhak membuka modul Keuangan.",
        );
        setWorkspace(null);
        return;
      }
      if (!res.ok || !json || "error" in json) {
        setError(
          (json && "error" in json ? json.error?.message : null) ??
            "Gagal memuat data keuangan dari server.",
        );
        setWorkspace(null);
        return;
      }
      const data = json as FinanceWorkspaceDto;
      setWorkspace(data);

      const paramTab = searchParams.get("tab");
      const paramStatus = searchParams.get("status");
      if (
        paramStatus === "belum_cocok" ||
        paramStatus === "cair_bulan_ini" ||
        paramStatus === "pending_bulan_depan"
      ) {
        setStatusFilter(paramStatus);
      }
      if (
        paramTab === "recap" ||
        paramTab === "rekonsiliasi" ||
        paramTab === "bank" ||
        paramTab === "beban" ||
        paramTab === "periode"
      ) {
        if ((paramTab === "recap" || paramTab === "periode") && !data.canViewOwnerFinancials) {
          setTab("rekonsiliasi");
        } else {
          setTab(paramTab);
        }
      } else {
        setTab(data.canViewOwnerFinancials ? "recap" : "rekonsiliasi");
      }
    } catch {
      setError("Gagal terhubung ke server untuk memuat data keuangan.");
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredPayouts = useMemo(() => {
    if (!workspace) return [];
    return workspace.opsEntries.filter((e) =>
      statusFilter === "semua" ? true : e.statusPencairan === statusFilter,
    );
  }, [workspace, statusFilter]);

  async function postAction(payload: Record<string, unknown>, successText: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/staf/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as {
        workspace?: FinanceWorkspaceDto;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.workspace) {
        setFeedback({
          ok: false,
          text: json?.error?.message ?? "Tindakan keuangan ditolak server.",
        });
        return false;
      }
      setWorkspace(json.workspace);
      setFeedback({ ok: true, text: successText });
      return true;
    } catch {
      setFeedback({ ok: false, text: "Gagal terhubung ke server." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleAddExpense(e: FormEvent) {
    e.preventDefault();
    const ok = await postAction(
      {
        action: "add_expense",
        kategori: expKategori,
        deskripsi: expDeskripsi,
        nominal: Number(expNominal),
        buktiRef: expBukti,
      },
      "Beban operasional berhasil dibukukan.",
    );
    if (ok) {
      setExpDeskripsi("");
      setExpBukti("");
    }
  }

  if (loading) return <StafLoadingState label="Memuat ruang kerja keuangan…" />;
  if (forbidden) return <StafForbiddenState message={forbidden} />;
  if (error || !workspace) {
    return (
      <StafErrorState
        message={error ?? "Data keuangan tidak tersedia."}
        onRetry={() => void loadData()}
      />
    );
  }

  const isOwner = workspace.canViewOwnerFinancials;
  const availableTabs: Array<[FinanceTab, string]> = isOwner
    ? [
        ["recap", "Recap P/L (Owner)"],
        ["rekonsiliasi", `Payout (${workspace.ringkasanOperasional.belumCocokPayoutCount})`],
        ["bank", `Mutasi Bank (${workspace.ringkasanOperasional.belumCocokBankCount})`],
        ["beban", "Beban"],
        ["periode", "Tutup Periode"],
      ]
    : [
        ["rekonsiliasi", `Selisih Payout (${workspace.ringkasanOperasional.belumCocokPayoutCount})`],
        ["bank", `Mutasi Bank (${workspace.ringkasanOperasional.belumCocokBankCount})`],
        ["beban", "Beban Operasional"],
      ];

  const unmatchedPayouts = workspace.opsEntries.filter((p) => p.statusPencairan === "belum_cocok");

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">
            {isOwner ? "Keuangan & Laporan P/L" : "Ruang Kerja Rekonsiliasi Finance"}
          </h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Periode aktif: <strong>{workspace.periodeAktif}</strong> ·{" "}
            {isOwner
              ? "Akses penuh Owner (HPP, margin, dan tutup periode)."
              : "Hanya data transaksi operasional yang ditugaskan (tanpa HPP/margin)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/v1/staf/finance/export"
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {isOwner ? "Unduh CSV P/L" : "Unduh CSV Operasional"}
          </a>
          <Link
            href="/staf/retur?filter=siap_bayar"
            className="inline-flex h-12 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <span>Refund disetujui</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void postAction({ action: "reset_demo" }, "Data uji keuangan dikembalikan ke awal.")
            }
            className="inline-flex h-12 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset uji
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold text-[var(--agf-ink)]",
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

      {/* KPI Ringkas Sesuai Hak Akses */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Payout belum cocok</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            {workspace.ringkasanOperasional.belumCocokPayoutCount} order
          </p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Mutasi bank terbuka</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            {workspace.ringkasanOperasional.belumCocokBankCount} transaksi
          </p>
        </div>
        {isOwner && workspace.ownerCombinedRecap ? (
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">
              Gross Profit Resmi (Owner)
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
              {formatRp(workspace.ownerCombinedRecap.orderBulanIni.grossProfit)}{" "}
              <span className="text-xs font-normal text-[var(--agf-ink-muted)]">
                ({workspace.ownerCombinedRecap.orderBulanIni.marginPersen}%)
              </span>
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Beban tercatat</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
              {formatRp(workspace.ringkasanOperasional.totalBebanPeriode)}
            </p>
          </div>
        )}
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Tab keuangan">
        {availableTabs.map(([id, label]) => (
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

      {/* TAB OWNER: RECAP P/L (HPP & Margin hanya muncul jika server mengirim ownerCombinedRecap) */}
      {tab === "recap" && isOwner && workspace.ownerCombinedRecap && (
        <section className="overflow-x-auto rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)]">
          <div className="border-b border-[var(--agf-border)] px-4 py-3">
            <h2 className="text-base font-semibold text-[var(--agf-ink)]">
              Recap P/L Gabungan (Khusus Owner · Basis Akrual)
            </h2>
            <p className="text-xs text-[var(--agf-ink-muted)]">
              Order Bulan Ini = Dicairkan Bulan Ini + Pending Bulan Depan
            </p>
          </div>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[var(--agf-canvas)] text-xs font-bold uppercase text-[var(--agf-ink-muted)]">
              <tr>
                <th className="px-4 py-2.5">Pos Laporan</th>
                <th className="px-4 py-2.5 text-right">Order Bulan Ini</th>
                <th className="px-4 py-2.5 text-right">Cair Bulan Ini</th>
                <th className="px-4 py-2.5 text-right">Pending</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  [
                    "Gross Sales",
                    workspace.ownerCombinedRecap.orderBulanIni.grossSales,
                    workspace.ownerCombinedRecap.dicairkanBulanIni.grossSales,
                    workspace.ownerCombinedRecap.pendingBulanDepan.grossSales,
                    true,
                  ],
                  [
                    "Total Potongan Marketplace",
                    workspace.ownerCombinedRecap.orderBulanIni.totalPotongan,
                    workspace.ownerCombinedRecap.dicairkanBulanIni.totalPotongan,
                    workspace.ownerCombinedRecap.pendingBulanDepan.totalPotongan,
                    false,
                  ],
                  [
                    "NETT Dana Diterima",
                    workspace.ownerCombinedRecap.orderBulanIni.nettDiterima,
                    workspace.ownerCombinedRecap.dicairkanBulanIni.nettDiterima,
                    workspace.ownerCombinedRecap.pendingBulanDepan.nettDiterima,
                    true,
                  ],
                  [
                    "HPP",
                    workspace.ownerCombinedRecap.orderBulanIni.hpp,
                    workspace.ownerCombinedRecap.dicairkanBulanIni.hpp,
                    workspace.ownerCombinedRecap.pendingBulanDepan.hpp,
                    false,
                  ],
                  [
                    `Gross Profit (Margin ${workspace.ownerCombinedRecap.orderBulanIni.marginPersen}%)`,
                    workspace.ownerCombinedRecap.orderBulanIni.grossProfit,
                    workspace.ownerCombinedRecap.dicairkanBulanIni.grossProfit,
                    workspace.ownerCombinedRecap.pendingBulanDepan.grossProfit,
                    true,
                  ],
                ] as const
              ).map(([label, resmi, cair, pending, bold]) => (
                <tr
                  key={label}
                  className={cn(
                    "border-t border-[var(--agf-border)]",
                    bold && "bg-[var(--agf-canvas)] font-bold",
                  )}
                >
                  <td className="px-4 py-2.5">{label}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatRp(resmi)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatRp(cair)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatRp(pending)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* TAB: REKONSILIASI PAYOUT (Operasional — tanpa HPP/margin untuk Finance) */}
      {tab === "rekonsiliasi" && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["semua", "Semua status"],
                ["belum_cocok", "Belum cocok"],
                ["cair_bulan_ini", "Cair bulan ini"],
                ["pending_bulan_depan", "Pending"],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={cn(
                  "h-10 rounded-full px-3.5 text-xs font-bold",
                  statusFilter === val
                    ? "bg-[var(--agf-cta-tint)] text-[var(--agf-ink)] ring-1 ring-[var(--agf-cta)]"
                    : "border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink-muted)]",
                )}
              >
                {lbl}
              </button>
            ))}
          </div>

          {filteredPayouts.length === 0 ? (
            <StafEmptyState
              title="Tidak ada payout pada filter ini"
              description="Semua payout pada filter yang dipilih sudah tercocokkan."
            />
          ) : (
            <div className="flex flex-col gap-3">
              {filteredPayouts.map((entry) => {
                const balanced = isNettBalanced(entry);
                return (
                  <article
                    key={entry.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--agf-ink)]">
                          {entry.noPesanan}
                        </span>
                        <span className="rounded-full bg-[var(--agf-canvas)] px-2.5 py-0.5 text-xs font-semibold text-[var(--agf-ink-muted)]">
                          {KANAL_KEUANGAN_LABEL[entry.kanal]}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-bold text-[var(--agf-ink)]"
                          style={{
                            backgroundColor:
                              entry.statusPencairan === "belum_cocok"
                                ? "var(--agf-warning-tint)"
                                : "var(--agf-success-tint)",
                          }}
                        >
                          {STATUS_PENCAIRAN_LABEL[entry.statusPencairan]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[var(--agf-ink)]">
                        {entry.ringkasanItem}
                      </p>
                      <p className="mt-1 font-mono text-xs text-[var(--agf-ink-muted)]">
                        Gross {formatRp(entry.grossSales)} · Potongan{" "}
                        {formatRp(computeTotalPotongan(entry.potongan))} · NETT{" "}
                        <strong className="text-[var(--agf-ink)]">
                          {formatRp(entry.nettDiterima)}
                        </strong>{" "}
                        · {balanced ? "Balance cocok" : "Selisih balance"}
                      </p>
                    </div>

                    {entry.statusPencairan === "belum_cocok" && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void postAction(
                              {
                                action: "update_payout",
                                id: entry.id,
                                statusPencairan: "cair_bulan_ini",
                                catatan: "Dicocokkan Finance sebagai cair bulan ini",
                              },
                              `Payout ${entry.noPesanan} ditandai Cair Bulan Ini.`,
                            )
                          }
                          className="inline-flex h-11 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3.5 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                        >
                          Cocokkan Cair
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void postAction(
                              {
                                action: "update_payout",
                                id: entry.id,
                                statusPencairan: "pending_bulan_depan",
                                catatan: "Dijadwalkan cair bulan depan",
                              },
                              `Payout ${entry.noPesanan} ditandai Pending Bulan Depan.`,
                            )
                          }
                          className="inline-flex h-11 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3.5 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                        >
                          Tandai Pending
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: MUTASI BANK (UC-31) */}
      {tab === "bank" && (
        <section className="flex flex-col gap-3">
          {workspace.bankMutations.map((bank) => (
            <article
              key={bank.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                  {bank.tanggal} · {bank.referensiBank} · {bank.rekening}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--agf-ink)]">
                  {bank.deskripsi}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--agf-ink)]">
                  {formatRp(bank.nominal)}
                </p>
              </div>

              {bank.status === "cocok" ? (
                <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--agf-success-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--agf-success)]" aria-hidden="true" />
                  Cocok ({bank.dicocokkanOleh})
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Pilih payout untuk ${bank.referensiBank}`}
                    value={bankPayoutMap[bank.id] ?? ""}
                    onChange={(e) =>
                      setBankPayoutMap((prev) => ({
                        ...prev,
                        [bank.id]: e.target.value ? Number(e.target.value) : "",
                      }))
                    }
                    className="h-11 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs"
                  >
                    <option value="">Tanpa tautan order</option>
                    {unmatchedPayouts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.noPesanan} ({formatRp(p.nettDiterima)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void postAction(
                        {
                          action: "match_bank",
                          bankId: bank.id,
                          payoutEntryId:
                            typeof bankPayoutMap[bank.id] === "number"
                              ? bankPayoutMap[bank.id]
                              : null,
                        },
                        `Mutasi bank ${bank.referensiBank} berhasil dicocokkan.`,
                      )
                    }
                    className="inline-flex h-11 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                  >
                    Cocokkan transaksi
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {/* TAB: BEBAN OPERASIONAL (UC-32B) */}
      {tab === "beban" && (
        <section className="flex flex-col gap-4">
          <form
            onSubmit={handleAddExpense}
            className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <select
              value={expKategori}
              onChange={(e) => setExpKategori(e.target.value as ExpenseEntry["kategori"])}
              aria-label="Kategori beban"
              className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
            >
              <option value="packing">Packing</option>
              <option value="obras_makloon">Obras / Makloon</option>
              <option value="iklan">Iklan</option>
              <option value="operasional">Operasional</option>
              <option value="lainnya">Lainnya</option>
            </select>
            <input
              type="text"
              required
              value={expDeskripsi}
              onChange={(e) => setExpDeskripsi(e.target.value)}
              placeholder="Deskripsi beban"
              className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
            />
            <input
              type="number"
              required
              min={1}
              value={expNominal}
              onChange={(e) => setExpNominal(Number(e.target.value))}
              placeholder="Nominal (Rp)"
              className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={expBukti}
                onChange={(e) => setExpBukti(e.target.value)}
                placeholder="No bukti / nota"
                className="h-12 min-w-0 flex-1 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-12 shrink-0 items-center gap-1 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-xs font-bold hover:bg-[var(--agf-canvas)] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Catat
              </button>
            </div>
          </form>

          <div className="flex flex-col gap-2">
            {workspace.expenses.map((ex) => (
              <article
                key={ex.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4"
              >
                <div>
                  <p className="text-xs font-bold text-[var(--agf-ink-muted)]">
                    {ex.tanggal} · {ex.kategori} · Bukti {ex.buktiRef}
                  </p>
                  <p className="text-sm font-semibold text-[var(--agf-ink)]">{ex.deskripsi}</p>
                  <p className="text-xs text-[var(--agf-ink-muted)]">Dicatat: {ex.dicatatOleh}</p>
                </div>
                <p className="font-mono text-sm font-bold text-[var(--agf-ink)]">
                  {formatRp(ex.nominal)}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB OWNER: TUTUP / BUKA PERIODE (UC-37) */}
      {tab === "periode" && workspace.canManagePeriods && (
        <section className="flex flex-col gap-3">
          {workspace.periods.map((p) => (
            <article
              key={p.periode}
              className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[var(--agf-ink)]">
                    Periode {p.label} ({p.periode})
                  </h2>
                  <p className="text-xs text-[var(--agf-ink-muted)]">
                    Diubah terakhir oleh {p.diubahOleh}
                  </p>
                </div>
                <span
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[var(--agf-ink)]"
                  style={{
                    backgroundColor:
                      p.status === "tertutup"
                        ? "var(--agf-success-tint)"
                        : "var(--agf-warning-tint)",
                  }}
                >
                  {p.status === "tertutup" ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {p.status === "tertutup" ? "Periode Tertutup" : "Periode Terbuka"}
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={periodReason[p.periode] ?? ""}
                  onChange={(e) =>
                    setPeriodReason((prev) => ({ ...prev, [p.periode]: e.target.value }))
                  }
                  placeholder="Alasan tutup atau buka kembali periode (wajib)"
                  className="h-12 flex-1 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void postAction(
                      {
                        action: "toggle_period",
                        periode: p.periode,
                        alasan: periodReason[p.periode] ?? "",
                      },
                      p.status === "terbuka"
                        ? `Periode ${p.periode} berhasil ditutup dan dicatat di log audit.`
                        : `Periode ${p.periode} dibuka kembali dan dicatat di log audit.`,
                    )
                  }
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                >
                  {p.status === "terbuka" ? "Tutup periode" : "Buka kembali periode"}
                </button>
              </div>

              {p.riwayat.length > 0 && (
                <ul className="mt-3 flex flex-col gap-1 border-t border-[var(--agf-border)] pt-3 text-xs text-[var(--agf-ink-muted)]">
                  {p.riwayat.map((r, idx) => (
                    <li key={idx}>
                      <strong>{r.aksi}</strong> oleh {r.akunNama} ({r.peranAktif}) — &ldquo;
                      {r.alasan}&rdquo; ({r.statusSebelum} → {r.statusSesudah})
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

export default function KeuanganPage() {
  return (
    <Suspense fallback={<StafLoadingState label="Memuat modul Keuangan…" />}>
      <KeuanganContent />
    </Suspense>
  );
}
