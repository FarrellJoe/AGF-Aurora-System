"use client";

import { AlertCircle, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function StafLoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [sandi, setSandi] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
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
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.access_token) {
        setErrorMsg(json?.error?.message ?? "Login gagal. Periksa akun dan kata sandi.");
        return;
      }

      window.sessionStorage.setItem("agf_access_token", json.access_token);
      router.push("/staf/pesanan");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">Masuk staf AGF</h1>
        <p className="mt-1 text-base text-[var(--agf-ink)]">
          Gunakan akun staf pribadi Anda untuk mengakses ruang kerja pesanan omnichannel.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6"
      >
        <div>
          <label
            htmlFor="login-email"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Email atau login staf
          </label>
          <input
            id="login-email"
            type="text"
            required
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="ilham@agf.id"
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

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[var(--agf-error)] p-3 text-sm text-[var(--agf-ink)]"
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
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
        >
          <LogIn className="h-6 w-6" aria-hidden="true" />
          <span>{loading ? "Memverifikasi…" : "Masuk"}</span>
        </button>
      </form>
    </div>
  );
}
