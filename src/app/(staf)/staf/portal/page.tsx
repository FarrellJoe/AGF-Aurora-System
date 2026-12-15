"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Info,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  StafEmptyState,
  StafErrorState,
  StafLoadingState,
} from "@/components/staf/staf-states";
import type { PortalWorkspaceSummary } from "@/modules/auth-access/services/portal-summary-service";
import { cn } from "@/shared/utils/cn";

export default function StafPortalPage() {
  const [summary, setSummary] = useState<PortalWorkspaceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/staf/workspace", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as {
        summary?: PortalWorkspaceSummary;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.summary) {
        setError(json?.error?.message ?? "Gagal memuat ringkasan tugas dari server.");
        setSummary(null);
        return;
      }
      setSummary(json.summary);
    } catch {
      setError("Tidak dapat terhubung ke server untuk memuat antrean tugas.");
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
    const onSessionChange = () => {
      void loadWorkspace();
    };
    window.addEventListener("agf-session-changed", onSessionChange);
    return () => window.removeEventListener("agf-session-changed", onSessionChange);
  }, [loadWorkspace]);

  if (loading) {
    return <StafLoadingState label="Memuat antrean kerja sesuai peran…" />;
  }

  if (error || !summary) {
    return (
      <StafErrorState
        title="Gagal memuat beranda"
        message={error ?? "Data beranda tidak tersedia."}
        onRetry={() => void loadWorkspace()}
      />
    );
  }

  // Hitung item mana yang mendapatkan satu-satunya tombol primer di layar ini
  const actionableTasks = summary.tasks.filter((t) => t.jumlah === null || t.jumlah > 0);
  const primaryTaskId = actionableTasks[0]?.id ?? summary.tasks[0]?.id ?? null;
  const allZeroConfirmed =
    summary.dataTersedia &&
    summary.tasks.length > 0 &&
    summary.tasks.every((t) => t.jumlah === 0);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      {/* Header Beranda Ringkas */}
      <header className="flex flex-col gap-1.5 border-b border-[var(--agf-border)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-full bg-[var(--agf-success-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
            {summary.labelPeran}
          </span>
          {summary.zonaKode && (
            <span className="inline-flex h-7 items-center rounded-full border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs font-semibold text-[var(--agf-ink-muted)]">
              Zona {summary.zonaKode}
            </span>
          )}
          {summary.mode === "demo" && (
            <span className="text-xs font-semibold text-[var(--agf-ink-muted)]">
              Data sintetis • bukan data live
            </span>
          )}
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)] md:text-3xl">
          {summary.headingBeranda}
        </h1>
      </header>

      {/* Pemberitahuan jujur jika mode LIVE belum punya backend untuk modul terkait */}
      {!summary.dataTersedia ? (
        <section
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5"
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--agf-cta)]" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--agf-ink)]">
              Data antrean live belum terhubung
            </h2>
            <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
              {summary.pesanData ??
                "Antrean kerja akan tampil otomatis setelah modul dihubungkan ke database live."}
            </p>
          </div>
        </section>
      ) : summary.tasks.length === 0 || allZeroConfirmed ? (
        <StafEmptyState
          title="Tidak ada tugas yang menunggu saat ini"
          description="Semua antrean pada cakupan penugasan aktif Anda sudah ditangani."
        />
      ) : (
        /* Daftar Tugas Terurut Berdasarkan Urgensi & Kewenangan */
        <section aria-label={summary.headingBeranda} className="flex flex-col gap-3">
          {summary.tasks.map((task) => {
            const isPrimary = task.id === primaryTaskId;
            const hasPendingCount = task.jumlah !== null && task.jumlah > 0;
            const isDoneZero = task.jumlah === 0;

            return (
              <article
                key={task.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span
                    className={cn(
                      "mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                      isDoneZero
                        ? "bg-[var(--agf-success-tint)] text-[var(--agf-success)]"
                        : task.urgensi === "tinggi"
                          ? "bg-[var(--agf-warning-tint)] text-[var(--agf-warning)]"
                          : "bg-[var(--agf-cta-tint)] text-[var(--agf-cta)]",
                    )}
                  >
                    {isDoneZero ? (
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    ) : task.urgensi === "tinggi" ? (
                      <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[var(--agf-ink)]">
                        {task.judul}
                      </h2>
                      {task.jumlah !== null && (
                        <span
                          className={cn(
                            "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold text-[var(--agf-ink)]",
                            hasPendingCount
                              ? "bg-[var(--agf-warning-tint)]"
                              : "bg-[var(--agf-success-tint)]",
                          )}
                        >
                          {task.jumlah} {task.satuan}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">{task.masalah}</p>
                  </div>
                </div>

                {/* Satu tindakan primer di layar; sisanya sekunder */}
                <Link
                  href={task.href}
                  className={cn(
                    "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold transition-colors sm:min-w-[180px]",
                    isPrimary
                      ? "bg-[var(--agf-cta)] text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
                      : "border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                  )}
                >
                  <span>{task.tindakanLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </section>
      )}

      {/* Catatan Cakupan Peran */}
      <footer className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 py-3 text-xs font-medium text-[var(--agf-ink-muted)]">
        {summary.catatanCakupan}
      </footer>
    </div>
  );
}
