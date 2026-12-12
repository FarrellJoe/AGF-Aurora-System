"use client";

import {
  AlertTriangle,
  ClipboardCheck,
  ClipboardList,
  Factory,
  FlaskConical,
  LayoutGrid,
  Lock,
  LogIn,
  Menu,
  Package,
  QrCode,
  RotateCcw,
  ScanLine,
  Settings,
  ShoppingBag,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  getActiveStaffProfile,
  type ActiveStaffProfile,
} from "@/shared/auth/role-session";
import { cn } from "@/shared/utils/cn";

const OMNICHANNEL_NAV = [
  { href: "/staf/pesanan", label: "Pesanan", icon: ClipboardList },
  { href: "/staf/tinjauan", label: "Antrean tinjauan", icon: AlertTriangle },
  { href: "/staf/scan", label: "Scan resi", icon: QrCode },
  { href: "/staf/lacak", label: "Lacak paket", icon: Truck },
  { href: "/staf/retur", label: "Retur", icon: RotateCcw },
  { href: "/staf/simulator", label: "Simulator kanal", icon: FlaskConical },
  { href: "/staf/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

const OPNAME_NAV = [
  { href: "/staf/stok-opname", label: "Stok & Opname", icon: ClipboardCheck },
  { href: "/staf/produksi", label: "Produksi & Batch QR", icon: Factory },
  { href: "/staf/pesanan", label: "Lihat Pesanan", icon: ClipboardList },
  { href: "/staf/portal", label: "Kembali ke Portal", icon: LayoutGrid },
] as const;

const PRODUKSI_NAV = [
  { href: "/staf/produksi", label: "Daftar Batch", icon: Factory },
  { href: "/staf/produksi/telusuri", label: "Telusuri QR Batch", icon: ScanLine },
  { href: "/staf/stok-opname", label: "Kartu Stok & Opname", icon: ClipboardCheck },
  { href: "/staf/portal", label: "Kembali ke Portal", icon: LayoutGrid },
] as const;

const KEUANGAN_NAV = [
  { href: "/staf/keuangan", label: "Recap P/L & Payout", icon: Wallet },
  { href: "/staf/pesanan", label: "Omnichannel Pesanan", icon: ClipboardList },
  { href: "/staf/stok-opname", label: "Kartu Stok & HPP", icon: ClipboardCheck },
  { href: "/staf/portal", label: "Kembali ke Portal", icon: LayoutGrid },
] as const;

export function StafShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState<ActiveStaffProfile | null>(null);

  useEffect(() => {
    setProfile(getActiveStaffProfile());
    const onChange = () => setProfile(getActiveStaffProfile());
    window.addEventListener("agf-profile-changed", onChange);
    return () => window.removeEventListener("agf-profile-changed", onChange);
  }, []);

  const isAuthOrPortal =
    pathname === "/staf/login" || pathname === "/staf/portal";
  const isOwner = profile ? profile.peran.includes("owner") : false;
  const isOpnameArea = pathname.startsWith("/staf/stok-opname");
  const isProduksiArea = pathname.startsWith("/staf/produksi");
  const isKeuanganArea = pathname.startsWith("/staf/keuangan");
  const navItems = isKeuanganArea
    ? KEUANGAN_NAV
    : isProduksiArea
      ? PRODUKSI_NAV
      : isOpnameArea
        ? OPNAME_NAV
        : OMNICHANNEL_NAV;

  return (
    <div className="min-h-screen bg-[var(--agf-canvas)] text-[var(--agf-ink)]">
      {/* Top bar multi-sistem internal */}
      <header className="sticky top-0 z-30 border-b border-[var(--agf-border)] bg-[var(--agf-ink)] text-[var(--agf-surface)]">
        <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            {!isAuthOrPortal && (
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--agf-surface)] hover:bg-white/10 lg:hidden"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}

            <Link href="/staf/portal" className="flex items-center gap-2">
              <span className="inline-flex h-7 items-center rounded bg-[var(--agf-cta)] px-2 text-xs font-bold tracking-wider text-[var(--agf-ink)]">
                AGF
              </span>
              <span className="hidden text-sm font-bold text-[var(--agf-surface)] sm:inline">
                Aurora System
              </span>
            </Link>

            {/* Module Switcher horizontal di top bar */}
            <nav aria-label="Pindah sistem internal" className="ml-2 hidden items-center gap-1 md:flex">
              <Link
                href="/staf/portal"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors",
                  pathname === "/staf/portal"
                    ? "bg-white/20 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Portal</span>
              </Link>
              <Link
                href="/staf/pesanan"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors",
                  !isAuthOrPortal && !isOpnameArea && !isProduksiArea && !isKeuanganArea
                    ? "bg-white/20 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Omnichannel</span>
              </Link>
              <Link
                href="/staf/stok-opname"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors",
                  isOpnameArea
                    ? "bg-white/20 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stok Opname</span>
              </Link>
              <Link
                href="/staf/produksi"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors",
                  isProduksiArea
                    ? "bg-white/20 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <Factory className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Produksi</span>
              </Link>
              <Link
                href="/staf/keuangan"
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-bold transition-colors",
                  isKeuanganArea
                    ? "bg-white/20 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keuangan</span>
                {!isOwner && <Lock className="h-3 w-3 opacity-75" aria-hidden="true" />}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {profile && (
              <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white sm:inline-flex">
                <span className="h-2 w-2 rounded-full bg-[var(--agf-success)]" aria-hidden="true" />
                <span>
                  {profile.nama} ({profile.jabatanLabel})
                </span>
              </span>
            )}
            <Link
              href="/staf/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--agf-cta)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ganti peran</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar Desktop — tersembunyi di halaman Login & Portal agar lapang */}
        {!isAuthOrPortal && (
          <aside
            aria-label="Navigasi modul aktif"
            className="hidden w-56 shrink-0 border-r border-[var(--agf-border)] bg-[var(--agf-surface)] p-3 lg:flex lg:min-h-[calc(100vh-48px)] lg:flex-col lg:gap-4"
          >
            <div className="flex items-center gap-2.5 rounded-lg bg-[var(--agf-canvas)] px-3 py-2.5">
              <span
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                  isKeuanganArea
                    ? "bg-[var(--agf-warning)] text-[var(--agf-ink)]"
                    : isProduksiArea
                      ? "bg-[var(--agf-accent)] text-white"
                      : isOpnameArea
                        ? "bg-[var(--agf-success)] text-[var(--agf-ink)]"
                        : "bg-[var(--agf-cta)] text-[var(--agf-ink)]",
                )}
              >
                {isKeuanganArea ? (
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                ) : isProduksiArea ? (
                  <Factory className="h-4 w-4" aria-hidden="true" />
                ) : isOpnameArea ? (
                  <Package className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--agf-ink)]">
                  {isKeuanganArea
                    ? "Keuangan"
                    : isProduksiArea
                      ? "Produksi Aurora"
                      : isOpnameArea
                        ? "Stok Opname"
                        : "E-Commerce"}
                </p>
                <p className="truncate text-xs text-[var(--agf-ink-muted)]">
                  {isKeuanganArea
                    ? "Khusus Owner"
                    : isProduksiArea
                      ? "Batch QR & QC"
                      : isOpnameArea
                        ? "Gudang & Inventaris"
                        : "7 menu aktif"}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1.5 px-2.5 text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
                {isKeuanganArea
                  ? "Laporan & payout"
                  : isProduksiArea
                    ? "Alur produksi"
                    : isOpnameArea
                      ? "Menu gudang"
                      : "Pesanan marketplace"}
              </p>
              <nav className="flex flex-col gap-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex min-h-[40px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                        active
                          ? "bg-[var(--agf-cta-tint)] font-bold text-[var(--agf-ink)]"
                          : "text-[var(--agf-ink-muted)] hover:bg-[var(--agf-canvas)] hover:text-[var(--agf-ink)]",
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>
        )}

        {/* Drawer Mobile */}
        {mobileOpen && !isAuthOrPortal && (
          <div className="fixed inset-x-0 top-12 z-40 border-b border-[var(--agf-border)] bg-[var(--agf-surface)] p-3 shadow-lg lg:hidden">
            <div className="mb-2 flex gap-2 border-b border-[var(--agf-border)] pb-2">
              <Link
                href="/staf/portal"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-md bg-[var(--agf-canvas)] py-2 text-center text-xs font-bold text-[var(--agf-ink)]"
              >
                Portal
              </Link>
              <Link
                href="/staf/pesanan"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-md bg-[var(--agf-canvas)] py-2 text-center text-xs font-bold text-[var(--agf-ink)]"
              >
                Omnichannel
              </Link>
              <Link
                href="/staf/stok-opname"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-md bg-[var(--agf-canvas)] py-2 text-center text-xs font-bold text-[var(--agf-ink)]"
              >
                Stok
              </Link>
              <Link
                href="/staf/produksi"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-md bg-[var(--agf-canvas)] py-2 text-center text-xs font-bold text-[var(--agf-ink)]"
              >
                Produksi
              </Link>
              <Link
                href="/staf/keuangan"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-md bg-[var(--agf-canvas)] py-2 text-center text-xs font-bold text-[var(--agf-ink)]"
              >
                Keuangan
              </Link>
            </div>
            <nav className="flex flex-col gap-1" aria-label="Menu navigasi seluler">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
                      active
                        ? "bg-[var(--agf-cta-tint)] font-bold text-[var(--agf-ink)]"
                        : "text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 py-4 md:px-6 md:py-5">{children}</main>
      </div>
    </div>
  );
}
