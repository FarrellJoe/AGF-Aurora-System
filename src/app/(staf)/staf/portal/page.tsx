"use client";

import {
  ArrowRight,
  ClipboardCheck,
  Factory,
  FlaskConical,
  Lock,
  ShoppingBag,
  UserCheck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getActiveStaffProfile,
  type ActiveStaffProfile,
} from "@/shared/auth/role-session";

export default function StafPortalPage() {
  const [profile, setProfile] = useState<ActiveStaffProfile | null>(null);

  useEffect(() => {
    setProfile(getActiveStaffProfile());
    const onChange = () => setProfile(getActiveStaffProfile());
    window.addEventListener("agf-profile-changed", onChange);
    return () => window.removeEventListener("agf-profile-changed", onChange);
  }, []);

  const roles = profile?.peran ?? ["owner"];
  const canOpenSimulator = roles.includes("owner") || roles.includes("demo_tester");
  const canApproveOpname = roles.includes("owner");
  const canConductOpname = roles.includes("owner") || roles.includes("warehouse");
  const canRunProduction = roles.includes("owner") || roles.includes("produksi");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {/* Header Portal */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[var(--agf-ink-muted)]">Portal Sistem Internal AGF</p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            Selamat datang, {profile?.nama ?? "Tim AGF"}
          </h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Peran aktif:{" "}
            <strong className="text-[var(--agf-ink)]">
              {profile?.jabatanLabel ?? "Owner"}
            </strong>{" "}
            — pilih sistem internal yang ingin Anda buka.
          </p>
        </div>

        <Link
          href="/staf/login"
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-border)]/60"
        >
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          <span>Ganti peran</span>
        </Link>
      </div>

      {/* Modul Aktif */}
      <section aria-label="Sistem internal aktif" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Modul 1: Omnichannel Pesanan */}
        <article className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--agf-cta)] text-[var(--agf-ink)]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="inline-flex h-7 items-center rounded-full bg-[var(--agf-success-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
                Aktif · 3 Kanal
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[var(--agf-ink)]">
              Omnichannel Pesanan
            </h2>
            <p className="mt-1.5 text-sm text-[var(--agf-ink-muted)]">
              Kelola pesanan Shopee, TikTok Shop, dan Tokopedia dalam satu daftar terpadu,
              pemetaan SKU, atur pengiriman, scan QR resi, hingga lacak paket.
            </p>
          </div>
          <Link
            href="/staf/pesanan"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <span>Buka Omnichannel Pesanan</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </article>

        {/* Modul 2: Stok Opname & Gudang */}
        <article className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--agf-success)] text-[var(--agf-ink)]">
                <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="inline-flex h-7 items-center rounded-full bg-[var(--agf-cta-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
                {canApproveOpname
                  ? "Akses Hitung & Approval"
                  : canConductOpname
                    ? "Akses Hitung Fisik"
                    : "Mode Baca Stok"}
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[var(--agf-ink)]">
              Stok Opname &amp; Gudang
            </h2>
            <p className="mt-1.5 text-sm text-[var(--agf-ink-muted)]">
              Pantau stok aman/menipis/selisih per SKU, jalankan sesi hitung fisik gudang,
              deteksi selisih otomatis, dan ajukan persetujuan penyesuaian ke Owner.
            </p>
          </div>
          <Link
            href="/staf/stok-opname"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <span>Buka Stok Opname</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </article>

        {/* Modul 3: Produksi & Tracker QR Batch */}
        <article className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--agf-accent)] text-white">
                <Factory className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="inline-flex h-7 items-center rounded-full bg-[var(--agf-accent-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
                {canRunProduction
                  ? "Akses Produksi & QC"
                  : canConductOpname
                    ? "Konfirmasi Terima Gudang"
                    : "Mode Telusuri"}
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[var(--agf-ink)]">
              Produksi &amp; Batch QR
            </h2>
            <p className="mt-1.5 text-sm text-[var(--agf-ink-muted)]">
              Lacak batch rajut Aurora, serah obras/makloon, terbitkan QR batch sebelum oven,
              catat QC, dan konfirmasi terima ke Kartu Stok AGF.
            </p>
          </div>
          <Link
            href="/staf/produksi"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <span>Buka Produksi &amp; QR</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </article>

        {/* Modul 4: Keuangan & Rekonsiliasi (Khusus Owner) */}
        <article className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--agf-warning)] text-[var(--agf-ink)]">
                <Wallet className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--agf-warning-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
                {!canApproveOpname && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                {canApproveOpname ? "Akses Owner Aktif" : "Khusus Owner"}
              </span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[var(--agf-ink)]">
              Keuangan &amp; Rekonsiliasi
            </h2>
            <p className="mt-1.5 text-sm text-[var(--agf-ink-muted)]">
              Recap P/L basis akrual, pencocokan Dana Cair bulan ini vs pending bulan depan,
              potongan marketplace, HPP, dan ekspor CSV.
            </p>
          </div>
          <Link
            href="/staf/keuangan"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <span>Buka Keuangan &amp; P/L</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </article>
      </section>

      {/* Modul Pendukung */}
      <section aria-label="Modul pendukung" className="grid grid-cols-1 gap-4">
        <article className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div>
            <div className="flex items-center justify-between">
              <FlaskConical className="h-5 w-5 text-[var(--agf-accent)]" aria-hidden="true" />
              <span className="text-xs font-bold text-[var(--agf-ink-muted)]">
                {canOpenSimulator ? "Tersedia" : "Khusus Owner / Tester"}
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold text-[var(--agf-ink)]">
              Simulator Kanal
            </h3>
            <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
              Jalankan 7 skenario uji marketplace dengan seed deterministik.
            </p>
          </div>
          <Link
            href="/staf/simulator"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--agf-border)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            Buka Simulator
          </Link>
        </article>
      </section>
    </div>
  );
}
