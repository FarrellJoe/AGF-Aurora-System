"use client";

import {
  AlertTriangle,
  ClipboardList,
  FlaskConical,
  LogIn,
  Menu,
  QrCode,
  RotateCcw,
  Settings,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "@/shared/utils/cn";

const NAV_ITEMS = [
  { href: "/staf/pesanan", label: "Pesanan", icon: ClipboardList },
  { href: "/staf/tinjauan", label: "Antrean tinjauan", icon: AlertTriangle },
  { href: "/staf/scan", label: "Scan resi", icon: QrCode },
  { href: "/staf/lacak", label: "Lacak paket", icon: Truck },
  { href: "/staf/retur", label: "Retur", icon: RotateCcw },
  { href: "/staf/simulator", label: "Simulator kanal", icon: FlaskConical },
  { href: "/staf/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

export function StafShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--agf-canvas)] text-[var(--agf-ink)]">
      {/* Top Navigation Bar — Ink anchor tipis + Surface bersih sesuai 50/30/20 */}
      <header className="sticky top-0 z-30 border-b border-[var(--agf-border)] bg-[var(--agf-surface)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-canvas)] lg:hidden"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>

            <Link href="/staf/pesanan" className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--agf-ink)] text-sm font-bold tracking-wider text-[var(--agf-surface)]">
                AGF
              </span>
              <div className="hidden sm:block">
                <p className="text-sm font-bold leading-tight text-[var(--agf-ink)]">
                  A Good Foot
                </p>
                <p className="text-sm leading-tight text-[var(--agf-ink-muted)]">
                  Omnichannel pesanan
                </p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden h-9 items-center gap-2 rounded-full bg-[var(--agf-success-tint)] px-4 text-sm font-bold text-[var(--agf-ink)] sm:inline-flex">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--agf-success)]"
                aria-hidden="true"
              />
              <span>Mode simulasi aktif</span>
            </span>
            <Link
              href="/staf/login"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-canvas)]"
            >
              <LogIn className="h-5 w-5" aria-hidden="true" />
              <span>Akun staf</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar Desktop */}
        <aside
          aria-label="Navigasi modul E-Commerce"
          className="hidden w-64 shrink-0 border-r border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 lg:flex lg:min-h-[calc(100vh-64px)] lg:flex-col lg:gap-6"
        >
          {/* Kartu konteks modul (mengikuti screenshot E-Commerce) */}
          <div className="flex items-center gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-canvas)] p-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--agf-cta-tint)] text-[var(--agf-ink)]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--agf-ink)]">E-Commerce</p>
              <p className="text-sm text-[var(--agf-ink-muted)]">7 menu aktif</p>
            </div>
          </div>

          <div>
            <p className="mb-2 px-3 text-sm font-bold text-[var(--agf-ink-muted)]">
              Pesanan marketplace
            </p>
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-lg border-l-4 px-3 py-2 text-base transition-colors",
                      active
                        ? "border-[var(--agf-cta)] bg-[var(--agf-cta-tint)] font-bold text-[var(--agf-ink)]"
                        : "border-transparent text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                    )}
                  >
                    <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Drawer Mobile */}
        {mobileOpen && (
          <div className="fixed inset-x-0 top-16 z-40 border-b border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 shadow-lg lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Menu navigasi seluler">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-lg border-l-4 px-3 py-2 text-base",
                      active
                        ? "border-[var(--agf-cta)] bg-[var(--agf-cta-tint)] font-bold text-[var(--agf-ink)]"
                        : "border-transparent text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                    )}
                  >
                    <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
