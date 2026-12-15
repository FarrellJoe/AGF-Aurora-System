"use client";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  LogIn,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";

export function StafLoadingState({ label = "Memuat data…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 text-center"
    >
      <Loader2 className="h-7 w-7 animate-spin text-[var(--agf-cta)]" aria-hidden="true" />
      <p className="text-sm font-semibold text-[var(--agf-ink-muted)]">{label}</p>
    </div>
  );
}

export function StafErrorState({
  title = "Gagal memuat data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-xl border border-[var(--agf-error)] bg-[var(--agf-error-tint)] p-6 text-center"
    >
      <AlertCircle className="h-8 w-8 text-[var(--agf-error)]" aria-hidden="true" />
      <h2 className="text-lg font-semibold text-[var(--agf-ink)]">{title}</h2>
      <p className="text-sm text-[var(--agf-ink)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function StafForbiddenState({
  title = "Akses ditolak",
  message,
  activeRoleLabel,
}: {
  title?: string;
  message: string;
  activeRoleLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 text-center"
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--agf-warning-tint)]">
        <Lock className="h-6 w-6 text-[var(--agf-warning)]" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-semibold text-[var(--agf-ink)]">{title}</h1>
      <p className="text-sm text-[var(--agf-ink-muted)]">{message}</p>
      {activeRoleLabel && (
        <p className="text-xs font-semibold text-[var(--agf-ink)]">
          Peran aktif saat ini: {activeRoleLabel}
        </p>
      )}
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <Link
          href="/staf/portal"
          className="inline-flex h-12 items-center rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
        >
          Kembali ke beranda
        </Link>
        <Link
          href="/staf/login"
          className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
        >
          Masuk akun lain
        </Link>
      </div>
    </div>
  );
}

export function StafUnauthenticatedState() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--agf-cta-tint)]">
        <LogIn className="h-6 w-6 text-[var(--agf-cta)]" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-semibold text-[var(--agf-ink)]">Sesi staf belum aktif</h1>
      <p className="text-sm text-[var(--agf-ink-muted)]">
        Silakan masuk dengan akun staf Anda untuk membuka ruang kerja.
      </p>
      <Link
        href="/staf/login"
        className="mt-2 inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        Masuk ke Portal Staf AGF
      </Link>
    </div>
  );
}

export function StafEmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 text-center">
      <CheckCircle2 className="h-8 w-8 text-[var(--agf-success)]" aria-hidden="true" />
      <h2 className="text-base font-semibold text-[var(--agf-ink)]">{title}</h2>
      <p className="max-w-md text-sm text-[var(--agf-ink-muted)]">{description}</p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-2 inline-flex h-11 items-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
