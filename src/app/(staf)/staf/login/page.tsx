"use client";

import {
  AlertCircle,
  ArrowRight,
  Factory,
  FlaskConical,
  LogIn,
  Package,
  ShieldCheck,
  ShoppingBag,
  UserCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  DEMO_ROLE_PROFILES,
  setActiveStaffProfile,
  type ActiveStaffProfile,
} from "@/shared/auth/role-session";
import { cn } from "@/shared/utils/cn";

const ROLE_ICON: Record<string, typeof ShieldCheck> = {
  owner: ShieldCheck,
  sales_admin: ShoppingBag,
  warehouse: Package,
  demo_tester: FlaskConical,
  produksi: Factory,
};

export default function StafLoginPage() {
  const router = useRouter();
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0);
  const [login, setLogin] = useState("");
  const [sandi, setSandi] = useState("");
  const [showManualForm, setShowManualForm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleEnterAsRole(profile: ActiveStaffProfile) {
    setActiveStaffProfile(profile);
    router.push("/staf/portal");
  }

  async function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, sandi }),
      });
      const json = (await res.json().catch(() => null)) as {
        access_token?: string;
        pengguna?: { id: number; login: string; nama: string; peran: ActiveStaffProfile["peran"] };
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.access_token || !json.pengguna) {
        setErrorMsg(json?.error?.message ?? "Login gagal. Periksa akun dan kata sandi.");
        return;
      }

      window.sessionStorage.setItem("agf_access_token", json.access_token);
      setActiveStaffProfile({
        id: json.pengguna.id,
        login: json.pengguna.login,
        nama: json.pengguna.nama,
        jabatanLabel: json.pengguna.peran.join(", "),
        peran: json.pengguna.peran,
        deskripsiAkses: "Akun terautentikasi server.",
        mode: "live",
      });
      router.push("/staf/portal");
    } finally {
      setLoading(false);
    }
  }

  const chosenProfile = DEMO_ROLE_PROFILES[selectedRoleIdx] ?? DEMO_ROLE_PROFILES[0]!;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 py-4">
      <div>
        <p className="text-sm font-bold text-[var(--agf-ink-muted)]">
          A Good Foot (AGF) · Sistem Internal
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[var(--agf-ink)]">
          Masuk &amp; pilih peran kerja
        </h1>
        <p className="mt-1 text-base text-[var(--agf-ink-muted)]">
          Pilih peran Anda untuk membuka Portal Sistem Internal (Omnichannel Pesanan, Stok
          Opname &amp; Gudang, dan modul lainnya) sesuai hak akses masing-masing.
        </p>
      </div>

      {/* Pemilih Peran Cepat */}
      <section
        aria-label="Pilih peran akses"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {DEMO_ROLE_PROFILES.map((profile, idx) => {
          const active = selectedRoleIdx === idx;
          const primaryRole = profile.peran[0] ?? "owner";
          const Icon = ROLE_ICON[primaryRole] ?? UserCheck;
          return (
            <button
              key={profile.login}
              type="button"
              onClick={() => setSelectedRoleIdx(idx)}
              className={cn(
                "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors",
                active
                  ? "border-[var(--agf-cta)] bg-[var(--agf-cta-tint)] ring-2 ring-[var(--agf-cta)]"
                  : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--agf-ink)] text-[var(--agf-surface)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="inline-flex h-7 items-center rounded-full bg-[var(--agf-surface)] px-3 text-xs font-bold text-[var(--agf-ink)] border border-[var(--agf-border)]">
                  {profile.jabatanLabel}
                </span>
              </div>
              <p className="mt-1 text-base font-bold text-[var(--agf-ink)]">{profile.nama}</p>
              <p className="text-sm text-[var(--agf-ink-muted)]">{profile.deskripsiAkses}</p>
            </button>
          );
        })}
      </section>

      {/* CTA Utama Masuk sebagai Peran Terpilih */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-[var(--agf-ink-muted)]">Masuk sebagai:</p>
          <p className="text-base font-bold text-[var(--agf-ink)]">
            {chosenProfile.nama} · {chosenProfile.jabatanLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleEnterAsRole(chosenProfile)}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
        >
          <span>Masuk ke Portal AGF</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Opsi Login Kredensial Server (untuk mode PostgreSQL live) */}
      <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
        <button
          type="button"
          onClick={() => setShowManualForm((v) => !v)}
          className="text-sm font-bold text-[var(--agf-ink-muted)] underline hover:text-[var(--agf-ink)]"
        >
          {showManualForm
            ? "Sembunyikan login email & kata sandi server"
            : "Atau masuk dengan email & kata sandi server (PostgreSQL live)"}
        </button>

        {showManualForm && (
          <form onSubmit={handleManualSubmit} className="mt-4 flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
                >
                  Email staf
                </label>
                <input
                  id="login-email"
                  type="text"
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="wimar@agf.id"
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
                  type="password"
                  required
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
                />
              </div>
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
              className="inline-flex h-12 w-fit items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-border)]/60 disabled:opacity-50"
            >
              <LogIn className="h-5 w-5" aria-hidden="true" />
              <span>{loading ? "Memverifikasi…" : "Masuk ke server"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
