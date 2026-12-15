"use client";

import { AlertCircle, CheckCircle2, LogIn, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  DEMO_ACCOUNTS,
  isDemoAccountEmail,
} from "@/modules/auth-access/domain/portal-rbac";
import type { StaffSession } from "@/modules/auth-access/domain/types";
import {
  getSavedAssignmentIdForAccount,
  notifyStaffSessionChanged,
  saveAssignmentIdForAccount,
} from "@/shared/auth/role-session";

export default function StafLoginPage() {
  const router = useRouter();
  const demoModeEnabled =
    (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true").toLowerCase() !== "false";

  const [selectedDemoId, setSelectedDemoId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Untuk login live dengan beberapa penugasan aktif tanpa riwayat pilihan terakhir
  const [pendingSession, setPendingSession] = useState<StaffSession | null>(null);
  const [choosingAssignment, setChoosingAssignment] = useState(false);

  function handleDemoAutofillChange(accountId: string) {
    setSelectedDemoId(accountId);
    setErrorMsg(null);
    if (!accountId) {
      setEmail("");
      setPassword("");
      return;
    }
    const found = DEMO_ACCOUNTS.find((a) => a.id === accountId);
    if (found) {
      // Dropdown hanya mengisi form; TIDAK membuat sesi dan TIDAK langsung masuk
      setEmail(found.email);
      setPassword(found.password);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      // Jalur DEMO terisolasi (hanya saat mode prototipe aktif & email demo sintetis)
      if (demoModeEnabled && isDemoAccountEmail(normalizedEmail)) {
        const res = await fetch("/api/v1/auth/demo-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail, password }),
        });
        const json = (await res.json().catch(() => null)) as {
          session?: StaffSession;
          error?: { message?: string };
        } | null;

        if (!res.ok || !json?.session) {
          setErrorMsg(
            json?.error?.message ?? "Email atau kata sandi akun demo tidak valid.",
          );
          return;
        }

        saveAssignmentIdForAccount(json.session.login, json.session.activeAssignmentId);
        notifyStaffSessionChanged();
        router.push("/staf/portal");
        return;
      }

      // Jalur LIVE autentikasi server PostgreSQL
      const savedAssignmentId = getSavedAssignmentIdForAccount(normalizedEmail);
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: normalizedEmail,
          sandi: password,
          ...(savedAssignmentId ? { preferred_assignment_id: savedAssignmentId } : {}),
        }),
      });

      const json = (await res.json().catch(() => null)) as {
        access_token?: string;
        session?: StaffSession;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.access_token || !json.session) {
        setErrorMsg(
          json?.error?.message ?? "Email atau kata sandi salah. Periksa kembali akun Anda.",
        );
        return;
      }

      window.sessionStorage.setItem("agf_access_token", json.access_token);
      const activeAssignments = json.session.assignments.filter((a) => a.aktif);
      const hasValidSaved =
        savedAssignmentId && activeAssignments.some((a) => a.id === savedAssignmentId);

      // Jika akun live punya beberapa penugasan aktif dan belum ada pilihan terakhir yang aktif,
      // tampilkan pemilih ringkas pasca-login (identitas akun tetap sama).
      if (activeAssignments.length > 1 && !hasValidSaved) {
        setPendingSession(json.session);
        notifyStaffSessionChanged();
        return;
      }

      saveAssignmentIdForAccount(json.session.login, json.session.activeAssignmentId);
      notifyStaffSessionChanged();
      router.push("/staf/portal");
    } catch {
      setErrorMsg("Gagal menghubungi layanan autentikasi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectLiveAssignment(assignmentId: string) {
    if (!pendingSession) return;
    setChoosingAssignment(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/auth/switch-assignment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId }),
      });
      const json = (await res.json().catch(() => null)) as {
        session?: StaffSession;
        error?: { message?: string };
      } | null;
      if (!res.ok || !json?.session) {
        setErrorMsg(json?.error?.message ?? "Gagal memilih penugasan.");
        return;
      }
      saveAssignmentIdForAccount(json.session.login, json.session.activeAssignmentId);
      notifyStaffSessionChanged();
      router.push("/staf/portal");
    } finally {
      setChoosingAssignment(false);
    }
  }

  if (pendingSession) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center py-8">
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--agf-ink-muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--agf-success)]" aria-hidden="true" />
            <span>Akun terautentikasi · {pendingSession.nama}</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--agf-ink)]">
            Pilih penugasan kerja
          </h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Akun Anda memiliki beberapa penugasan aktif. Pilih penugasan yang akan digunakan
            pada sesi ini.
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            {pendingSession.assignments
              .filter((a) => a.aktif)
              .map((asg, index) => (
                <button
                  key={asg.id}
                  type="button"
                  disabled={choosingAssignment}
                  onClick={() => void handleSelectLiveAssignment(asg.id)}
                  className={
                    index === 0
                      ? "flex h-12 w-full items-center justify-between rounded-lg bg-[var(--agf-cta)] px-4 text-left text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                      : "flex h-12 w-full items-center justify-between rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-left text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                  }
                >
                  <span>{asg.labelPeran}</span>
                  <span className="text-xs font-normal opacity-80">
                    {asg.zonaLabel ?? "Semua zona"}
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center py-6">
      <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 items-center rounded-md bg-[var(--agf-ink)] px-2.5 text-xs font-bold tracking-wider text-[var(--agf-surface)]">
              AGF
            </span>
            <span className="text-sm font-bold text-[var(--agf-ink-muted)]">
              Aurora System
            </span>
          </div>

          {demoModeEnabled && (
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--agf-warning)] bg-[var(--agf-warning-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
              Mode demo • data uji
            </span>
          )}
        </div>

        <h1 className="mt-5 text-2xl font-semibold text-[var(--agf-ink)]">
          Masuk ke Portal Staf AGF
        </h1>
        <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
          Gunakan akun staf pribadi Anda. Hak akses dan zona kerja ditentukan otomatis dari
          penugasan aktif.
        </p>

        {/* Pengisian otomatis khusus prototipe — TIDAK membuat sesi dan TIDAK langsung masuk */}
        {demoModeEnabled && (
          <div className="mt-5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] p-3.5">
            <label
              htmlFor="demo-account-select"
              className="mb-1.5 block text-xs font-bold text-[var(--agf-ink)]"
            >
              Isi otomatis akun demo
            </label>
            <select
              id="demo-account-select"
              value={selectedDemoId}
              onChange={(e) => handleDemoAutofillChange(e.target.value)}
              className="h-12 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm text-[var(--agf-ink)]"
            >
              <option value="">Pilih akun demo… (kosongkan untuk reset)</option>
              {DEMO_ACCOUNTS.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.optionLabel}
                </option>
              ))}
            </select>
            {selectedDemoId && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--agf-ink-muted)]">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-[var(--agf-success)]"
                  aria-hidden="true"
                />
                <span>Form terisi kredensial uji sintetis. Tekan Masuk untuk memulai sesi.</span>
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@domain-internal"
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="login-sandi"
              className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
            >
              Kata sandi
            </label>
            <input
              id="login-sandi"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[var(--agf-error)] bg-[var(--agf-error-tint)] p-3 text-sm text-[var(--agf-ink)]"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--agf-error)]"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            <span>{loading ? "Memverifikasi…" : "Masuk"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
