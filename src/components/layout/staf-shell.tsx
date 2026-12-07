"use client";

import {
  AlertTriangle,
  ClipboardList,
  FlaskConical,
  Menu,
  QrCode,
  RotateCcw,
  Settings,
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
      {/* Top bar mobile & desktop */}
      <header className="sticky top-0 z-30 border-b border-[var(--agf-border)] bg-[var(--agf-surface)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--agf-border)] text-[var(--agf-ink)] lg:hidden"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <Link href="/staf/pesanan" className="flex items-center gap-2">
              <span className="inline-flex h-9 items-center rounded-lg bg-[var(--agf-ink)] px-3 text-sm font-bold text-[var(--agf-surface)]">
                AGF
              </span>
              <span className="text-base font-bold text-[var(--agf-ink)]">
                E-Commerce · Pesanan
              </span>
            </Link>
          </div>
          <span className="inline-flex h-9 items-center rounded-full border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-4 text-sm font-bold text-[var(--agf-ink)]">
            Mode simulasi kanal
          </span>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar Desktop */}
        <aside
          aria-label="Navigasi modul E-Commerce"
          className="hidden w-64 shrink-0 border-r border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 lg:block"
        >
          <p className="mb-2 px-3 text-sm font-bold text-[var(--agf-ink)]">
            Pesanan marketplace
          </p>
          <nav className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-base transition-colors",
                    active
                      ? "bg-[var(--agf-cta)] font-bold text-[var(--agf-ink)]"
                      : "text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
                  )}
                >
                  <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Drawer Mobile */}
        {mobileOpen && (
          <div className="fixed inset-x-0 top-16 z-40 border-b border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 shadow-md lg:hidden">
            <nav className="flex flex-col gap-2" aria-label="Menu navigasi seluler">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-base",
                      active
                        ? "bg-[var(--agf-cta)] font-bold text-[var(--agf-ink)]"
                        : "text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]",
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

        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
