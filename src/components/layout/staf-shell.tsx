"use client";

import {
  AlertTriangle,
  ClipboardCheck,
  ClipboardList,
  Factory,
  FlaskConical,
  Home,
  LogOut,
  Menu,
  QrCode,
  RotateCcw,
  ScanLine,
  Settings,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  StafForbiddenState,
  StafLoadingState,
  StafUnauthenticatedState,
} from "@/components/staf/staf-states";
import {
  canAccessStafRoute,
  getActiveAssignment,
  getNavigationForSession,
  type NavIconKey,
} from "@/modules/auth-access/domain/portal-rbac";
import { useStaffSession } from "@/shared/auth/role-session";
import { cn } from "@/shared/utils/cn";

const ICON_MAP: Record<NavIconKey, typeof Home> = {
  home: Home,
  orders: ClipboardList,
  review: AlertTriangle,
  scan: QrCode,
  track: Truck,
  returns: RotateCcw,
  inventory: ClipboardCheck,
  production: Factory,
  batch_qr: ScanLine,
  finance: Wallet,
  simulator: FlaskConical,
  settings: Settings,
};

export function StafShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const { session, loading, switchAssignment, logout } = useStaffSession();
  const isLoginPage = pathname === "/staf/login";

  if (isLoginPage) {
    return (
      <div className="min-h-screen bg-[var(--agf-canvas)] px-4 text-[var(--agf-ink)]">
        <main className="mx-auto max-w-[1440px]">{children}</main>
      </div>
    );
  }

  const activeAssignment = getActiveAssignment(session);
  const navItems = getNavigationForSession(session);
  const mobileBottomItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);
  const activeAssignments = session?.assignments.filter((a) => a.aktif) ?? [];
  const hasMultipleAssignments = activeAssignments.length > 1;
  const routeAllowed = canAccessStafRoute(session, pathname);

  async function handleSwitchAssignment(nextAssignmentId: string) {
    if (!nextAssignmentId || nextAssignmentId === session?.activeAssignmentId) return;
    setSwitching(true);
    try {
      const res = await switchAssignment(nextAssignmentId);
      if (res.ok) {
        router.push("/staf/portal");
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/staf/login");
  }

  function isNavActive(href: string): boolean {
    if (href === "/staf/portal") return pathname === "/staf/portal";
    if (href === "/staf/produksi") return pathname === "/staf/produksi";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--agf-canvas)] text-[var(--agf-ink)]">
      {/* Sidebar Desktop Tunggal */}
      <aside
        aria-label="Navigasi utama staf"
        className="hidden w-60 shrink-0 flex-col border-r border-[var(--agf-border)] bg-[var(--agf-ink)] text-[var(--agf-surface)] lg:flex"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <Link href="/staf/portal" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 items-center rounded-md bg-[var(--agf-cta)] px-2.5 text-xs font-bold tracking-wider text-[var(--agf-ink)]">
              AGF
            </span>
            <span className="text-base font-semibold tracking-tight text-[var(--agf-surface)]">
              Aurora
            </span>
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Menu ruang kerja">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[var(--agf-cta)] text-[var(--agf-ink)]"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {session && activeAssignment && (
          <div className="border-t border-white/10 p-4 text-xs text-white/75">
            <p className="truncate font-semibold text-white">{session.nama}</p>
            <p className="mt-0.5 truncate">
              {activeAssignment.labelPeran}
              {activeAssignment.zonaKode ? ` · ${activeAssignment.zonaKode}` : ""}
            </p>
          </div>
        )}
      </aside>

      {/* Kolom Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header Atas Tunggal (Akun, Peran Aktif, Zona, Badge Demo) */}
        <header className="sticky top-0 z-30 border-b border-[var(--agf-border)] bg-[var(--agf-surface)]">
          <div className="mx-auto flex min-h-[60px] max-w-[1280px] items-center justify-between gap-2 px-4 py-2 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
              {navItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--agf-border)] text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] lg:hidden"
                >
                  {mobileMenuOpen ? (
                    <X className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              )}

              <div className="min-w-0 lg:hidden">
                <p className="truncate text-sm font-semibold text-[var(--agf-ink)]">
                  {activeAssignment?.labelPeran ?? "Portal Staf AGF"}
                </p>
                {activeAssignment?.zonaKode && (
                  <p className="truncate text-xs text-[var(--agf-ink-muted)]">
                    Zona {activeAssignment.zonaKode}
                  </p>
                )}
              </div>

              {activeAssignment && (
                <div className="hidden min-w-0 items-center gap-2 lg:flex">
                  <span className="truncate text-sm font-semibold text-[var(--agf-ink)]">
                    {activeAssignment.labelPeran}
                  </span>
                  {activeAssignment.zonaKode && (
                    <span className="inline-flex h-7 items-center rounded-full border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-2.5 text-xs font-semibold text-[var(--agf-ink-muted)]">
                      Zona {activeAssignment.zonaKode}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Area Akun Tunggal */}
            <div className="flex shrink-0 items-center gap-2">
              {session?.mode === "demo" && (
                <span className="inline-flex h-8 items-center rounded-full border border-[var(--agf-warning)] bg-[var(--agf-warning-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
                  Demo
                </span>
              )}

              {session && hasMultipleAssignments && (
                <label className="flex items-center gap-1.5">
                  <span className="sr-only">Pilih penugasan aktif</span>
                  <select
                    aria-label="Penugasan aktif"
                    disabled={switching}
                    value={session.activeAssignmentId}
                    onChange={(e) => void handleSwitchAssignment(e.target.value)}
                    className="h-10 max-w-[175px] rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-2.5 text-xs font-bold text-[var(--agf-ink)]"
                  >
                    {activeAssignments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.labelPeran}
                        {a.zonaKode ? ` (${a.zonaKode})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {session ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              ) : (
                <Link
                  href="/staf/login"
                  className="inline-flex h-11 items-center rounded-lg bg-[var(--agf-cta)] px-4 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
                >
                  Masuk
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Drawer Menu Tambahan Mobile */}
        {mobileMenuOpen && session && (
          <div className="fixed inset-x-0 top-[60px] z-40 border-b border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 shadow-lg lg:hidden">
            <div className="mb-3 rounded-lg bg-[var(--agf-canvas)] px-3 py-2 text-xs">
              <p className="font-bold text-[var(--agf-ink)]">{session.nama}</p>
              <p className="text-[var(--agf-ink-muted)]">
                {activeAssignment?.labelPeran}
                {activeAssignment?.zonaLabel ? ` · ${activeAssignment.zonaLabel}` : ""}
              </p>
            </div>
            <nav className="flex flex-col gap-1" aria-label="Menu navigasi seluler">
              {navItems.map((item) => {
                const Icon = ICON_MAP[item.icon];
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-semibold",
                      active
                        ? "bg-[var(--agf-cta-tint)] text-[var(--agf-ink)]"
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
        )}

        {/* Area Konten Halaman */}
        <main className="mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-4 py-5 pb-24 md:px-6 lg:pb-8">
          {loading ? (
            <StafLoadingState label="Memeriksa sesi dan hak akses…" />
          ) : !session ? (
            <StafUnauthenticatedState />
          ) : !routeAllowed ? (
            <StafForbiddenState
              title="Akses halaman ditolak"
              message="Penugasan aktif Anda tidak memiliki kewenangan untuk membuka halaman ini."
              activeRoleLabel={
                activeAssignment
                  ? `${activeAssignment.labelPeran}${activeAssignment.zonaKode ? ` (${activeAssignment.zonaKode})` : ""}`
                  : undefined
              }
            />
          ) : (
            children
          )}
        </main>

        {/* Bottom Navigation Mobile Ringkas */}
        {session && mobileBottomItems.length > 0 && (
          <nav
            aria-label="Navigasi cepat seluler"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--agf-border)] bg-[var(--agf-surface)] lg:hidden"
          >
            <div className="grid auto-cols-fr grid-flow-col">
              {mobileBottomItems.map((item) => {
                const Icon = ICON_MAP[item.icon];
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold",
                      active
                        ? "text-[var(--agf-ink)]"
                        : "text-[var(--agf-ink-muted)]",
                    )}
                  >
                    {active && (
                      <span
                        className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-[var(--agf-cta)]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span className="truncate">{item.mobileLabel}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
