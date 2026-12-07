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
      {/* Top bar ringkas (h-12) */}
      <header className="sticky top-0 z-30 border-b border-[var(--agf-border)] bg-[var(--agf-ink)] text-[var(--agf-surface)]">
        <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--agf-surface)] hover:bg-white/10 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href="/staf/pesanan" className="flex items-center gap-2.5">
              <span className="inline-flex h-7 items-center rounded bg-[var(--agf-cta)] px-2 text-xs font-bold tracking-wider text-[var(--agf-ink)]">
                AGF
              </span>
              <span className="text-sm font-bold text-[var(--agf-surface)]">
                E-Commerce
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-sm text-[var(--agf-surface)]/80 sm:inline-flex">
              <span
                className="h-2 w-2 rounded-full bg-[var(--agf-success)]"
                aria-hidden="true"
              />
              <span>Mode simulasi</span>
            </span>
            <Link
              href="/staf/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-white/10 px-3 text-sm font-bold text-[var(--agf-surface)] hover:bg-white/20"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Staf</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar Desktop ramping (w-56) seperti screenshot */}
        <aside
          aria-label="Navigasi modul E-Commerce"
          className="hidden w-56 shrink-0 border-r border-[var(--agf-border)] bg-[var(--agf-surface)] p-3 lg:flex lg:min-h-[calc(100vh-48px)] lg:flex-col lg:gap-4"
        >
          <div className="flex items-center gap-2.5 rounded-lg bg-[var(--agf-canvas)] px-3 py-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--agf-cta)] text-[var(--agf-ink)]">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[var(--agf-ink)]">E-Commerce</p>
              <p className="truncate text-xs text-[var(--agf-ink-muted)]">7 menu aktif</p>
            </div>
          </div>

          <div>
            <p className="mb-1.5 px-2.5 text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
              Pesanan marketplace
            </p>
            <nav className="flex flex-col gap-0.5">
              {NAV_ITEMS.map((item) => {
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

        {/* Drawer Mobile */}
        {mobileOpen && (
          <div className="fixed inset-x-0 top-12 z-40 border-b border-[var(--agf-border)] bg-[var(--agf-surface)] p-3 shadow-lg lg:hidden">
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
