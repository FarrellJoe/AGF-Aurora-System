"use client";

import { Database, Lock, Settings, ShieldCheck } from "lucide-react";
import { useStaffSession } from "@/shared/auth/role-session";

export default function PengaturanStafPage() {
  const { session, profile } = useStaffSession();
  const isOwner = profile?.activePeran === "owner";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">
          Pengaturan sistem &amp; keamanan
        </h1>
        <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
          Konfigurasi SLA operasional, keamanan sesi, pemisahan lingkungan demo/live, dan status
          kesiapan modul.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-[var(--agf-ink)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--agf-ink)]">
              SLA batas kirim default
            </h2>
          </div>
          <dl className="mt-4 flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between gap-2 border-b border-[var(--agf-border)] pb-2">
              <dt className="text-[var(--agf-ink-muted)]">Ekspedisi reguler</dt>
              <dd className="font-bold text-[var(--agf-ink)]">2 hari kerja</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--agf-border)] pb-2">
              <dt className="text-[var(--agf-ink-muted)]">Instant &amp; Sameday</dt>
              <dd className="font-bold text-[var(--agf-ink)]">1 hari kerja</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--agf-ink-muted)]">Peringatan mendekati batas</dt>
              <dd className="font-bold text-[var(--agf-ink)]">&lt; 4 jam</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[var(--agf-ink)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--agf-ink)]">
              Keamanan &amp; isolasi sesi
            </h2>
          </div>
          <dl className="mt-4 flex flex-col gap-2.5 text-sm">
            <div className="flex justify-between gap-2 border-b border-[var(--agf-border)] pb-2">
              <dt className="text-[var(--agf-ink-muted)]">Mode sesi aktif</dt>
              <dd className="font-bold text-[var(--agf-ink)]">
                {session?.mode === "demo" ? "Demo (data sintetis terisolasi)" : "Live (server DB)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--agf-border)] pb-2">
              <dt className="text-[var(--agf-ink-muted)]">Enkripsi PII penerima</dt>
              <dd className="font-bold text-[var(--agf-ink)]">AES-256-GCM</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--agf-ink-muted)]">Sesi &amp; pemisahan tugas</dt>
              <dd className="font-bold text-[var(--agf-ink)]">HttpOnly JWT · Anti self-approval</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5 md:col-span-2">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[var(--agf-ink)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--agf-ink)]">
              Target pemulihan &amp; tata kelola akses (§7.3 &amp; §12.7)
            </h2>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-lg bg-[var(--agf-canvas)] p-3">
              <dt className="text-xs font-semibold text-[var(--agf-ink-muted)]">Target RPO / RTO</dt>
              <dd className="mt-1 font-bold text-[var(--agf-ink)]">24 jam / 4 jam</dd>
            </div>
            <div className="rounded-lg bg-[var(--agf-canvas)] p-3">
              <dt className="text-xs font-semibold text-[var(--agf-ink-muted)]">
                Otorisasi hak akses
              </dt>
              <dd className="mt-1 font-bold text-[var(--agf-ink)]">
                {isOwner ? "Wewenang Owner aktif" : "Hanya Owner yang mengotorisasi"}
              </dd>
            </div>
            <div className="rounded-lg bg-[var(--agf-canvas)] p-3">
              <dt className="text-xs font-semibold text-[var(--agf-ink-muted)]">
                Uji pemulihan cadangan
              </dt>
              <dd className="mt-1 font-bold text-[var(--agf-ink)]">
                Jadwal harian (menunggu infrastruktur live)
              </dd>
            </div>
          </dl>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--agf-ink-muted)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--agf-success)]" aria-hidden="true" />
            <span>
              Peran teknis (System Admin) tidak memberikan akses otomatis ke data bisnis seperti
              HPP, margin, atau transaksi keuangan.
            </span>
          </p>
        </section>
      </div>
    </div>
  );
}
