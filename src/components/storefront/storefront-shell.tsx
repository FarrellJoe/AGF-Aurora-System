"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  LogIn,
  Menu,
  Minus,
  Plus,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AGF_LUXURY_EASE,
  AgfPillButton,
  AgfPillLink,
  AgfPixelCluster,
  AgfScrollProgressBar,
  RollupNavText,
} from "@/components/storefront/agf-ui-primitives";
import { FitLookGuideModal } from "@/components/storefront/fit-look-guide-modal";
import { AgfPixelLogo } from "@/components/storefront/sock-visual";
import {
  GOOGLE_DEMO_ACCOUNTS,
  sfGetState,
  sfLogin,
  sfLoginWithGoogle,
  sfOpenFitGuide,
  sfRemoveCartItem,
  sfSubscribe,
  sfToast,
  sfUpdateCartQty,
  type CartItem,
  type CustomerProfile,
} from "@/shared/demo/storefront-store";

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

const NAV_LINKS = [
  { href: "/#unggulan", label: "Seri Unggulan" },
  { href: "/#koleksi", label: "Koleksi" },
  { href: "/#inspirasi-ootd", label: "Inspirasi OOTD" },
  { href: "/#keunggulan-wudhu", label: "Panduan Wudhu" },
  { href: "/panduan", label: "Fit & Look Guide" },
  { href: "/grosir", label: "Grosir & Perusahaan" },
] as const;

export function StorefrontShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [overHero, setOverHero] = useState(isHome);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [googlePickerOpen, setGooglePickerOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginNama, setLoginNama] = useState<string | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    const sync = () => {
      const state = sfGetState();
      setCart(state.cart);
      setProfile(state.profile);
      setLoginNama(state.profile?.nama?.split(" ")[0] ?? state.email?.split("@")[0] ?? null);
    };
    const promptLogin = () => setLoginOpen(true);
    window.addEventListener("agf-login", promptLogin);
    sync();
    const unsub = sfSubscribe(sync);

    const onOpenCart = () => setCartOpen(true);
    const onToast = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      setToast(msg);
      window.setTimeout(() => setToast(null), 3200);
    };
    window.addEventListener("agf-sf-open-cart", onOpenCart);
    window.addEventListener("agf-sf-toast", onToast);
    return () => {
      window.removeEventListener("agf-login", promptLogin);
      unsub();
      window.removeEventListener("agf-sf-open-cart", onOpenCart);
      window.removeEventListener("agf-sf-toast", onToast);
    };
  }, []);

  // Transparent atmospheric veil navbar over Hero sky -> crisp frosted white once past Hero sky
  useEffect(() => {
    if (!isHome) {
      setOverHero(false);
      return;
    }

    const checkHero = () => {
      const stages = document.querySelectorAll<HTMLElement>("[data-hero-stage='true']");
      let inSky = false;
      stages.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom > 110) {
          const desktopProgress =
            rect.height > window.innerHeight
              ? Math.max(0, -rect.top) / (rect.height - window.innerHeight)
              : 0;
          if (desktopProgress < 0.52) {
            inSky = true;
          }
        }
      });
      setOverHero(inSky);
    };

    checkHero();
    window.addEventListener("scroll", checkHero, { passive: true });
    window.addEventListener("resize", checkHero);
    return () => {
      window.removeEventListener("scroll", checkHero);
      window.removeEventListener("resize", checkHero);
    };
  }, [isHome]);

  const totalCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const subtotal = cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);

  function closeLogin() {
    sessionStorage.removeItem("agf-pending");
    setGooglePickerOpen(false);
    setLoginOpen(false);
  }

  function handleGoogleSelect(account: CustomerProfile) {
    sfLoginWithGoogle(account);
    closeLogin();
    sfToast(`Masuk dengan Google sebagai ${account.nama}.`);
  }

  function handleCustomerLogin(e: FormEvent) {
    e.preventDefault();
    const cleaned = loginEmail.trim();
    if (!cleaned) return;
    const displayName = cleaned.includes("@") ? cleaned.split("@")[0]! : cleaned;
    sfLogin(cleaned);
    closeLogin();
    sfToast(`Selamat datang, ${displayName}!`);
  }

  function handleNewsletterSubmit(e: FormEvent) {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    sfToast("Berhasil mendaftar info rilis koleksi AGF terbaru.");
    setNewsletterEmail("");
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="sf-theme flex min-h-screen flex-col bg-[#F9FAFB] text-[#111827]">
      {/* Scroll-Reactive Navbar: Atmospheric Sky Veil -> Frosted Editorial White */}
      {!overHero && <AgfScrollProgressBar />}
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b transition-all duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
          overHero
            ? "sf-header-veil-sky border-transparent bg-transparent text-white"
            : "sf-header-veil-light border-[#111827]/10 bg-white/88 text-[#111827] backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8">
          {/* Brand Lockup: Official AGF Logo + subtle Aurora mono tag on desktop */}
          <Link href="/" aria-label="Kembali ke beranda AGF" className="flex shrink-0 items-center gap-3 py-1">
            <AgfPixelLogo light={overHero} />
            <span
              className={`sf-mono hidden border-l pl-3 text-[9px] font-medium uppercase leading-tight sm:inline-block ${
                overHero
                  ? "border-white/30 text-white/85"
                  : "border-[#111827]/15 text-[#6B7280]"
              }`}
            >
              STUDIO
              <br />
              AURORA
            </span>
          </Link>

          {/* Desktop Navigation with Pixel Cyan Active Square Dot */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 xl:flex">
            {NAV_LINKS.map((item) => {
              const isActive =
                (item.href === "/grosir" && pathname === "/grosir") ||
                (item.href === "/panduan" && pathname === "/panduan");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-1.5 text-sm font-medium transition-colors duration-300 ${
                    overHero
                      ? "text-white/95 hover:text-white"
                      : isActive
                        ? "text-[#111827]"
                        : "text-[#374151] hover:text-[#111827]"
                  }`}
                >
                  <RollupNavText text={item.label} />
                  {isActive && !overHero && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 bg-[#0EA5E9]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              aria-label={loginNama ? `Akun ${loginNama}` : "Masuk akun pelanggan"}
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                overHero
                  ? "border-white/40 bg-white/12 text-white backdrop-blur-md hover:-translate-y-0.5 hover:bg-white hover:text-[#111827]"
                  : "border-[#E5E7EB] bg-white text-[#111827] hover:-translate-y-0.5 hover:border-[#111827] hover:bg-[#F9FAFB]"
              }`}
            >
              {loginNama ? (
                <>
                  {profile?.avatarUrl ? (
                    <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-[#E5E7EB]">
                      <Image
                        src={profile.avatarUrl}
                        alt={profile.nama}
                        fill
                        loading="eager"
                        sizes="24px"
                        className="object-cover"
                      />
                    </span>
                  ) : (
                    <User
                      className={`h-4 w-4 ${overHero ? "text-white" : "text-[#0EA5E9]"}`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden max-w-[100px] truncate sm:inline">{loginNama}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Masuk</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Keranjang, ${totalCount} barang`}
              className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] ${
                overHero
                  ? "border-white/40 bg-white/12 text-white backdrop-blur-md hover:-translate-y-0.5 hover:bg-white hover:text-[#111827]"
                  : "border-[#E5E7EB] bg-white text-[#111827] hover:-translate-y-0.5 hover:border-[#111827] hover:bg-[#F9FAFB]"
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span
                className={`absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums transition-transform ${
                  totalCount > 0
                    ? "bg-[#0EA5E9] text-white"
                    : overHero
                      ? "bg-white text-[#111827]"
                      : "border border-[#E5E7EB] bg-[#F3F4F6] text-[#6B7280]"
                }`}
              >
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label={mobileMenu ? "Tutup menu" : "Buka menu"}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors xl:hidden ${
                overHero
                  ? "border-white/40 bg-white/12 text-white backdrop-blur-md"
                  : "border-[#E5E7EB] bg-white text-[#111827]"
              }`}
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Numbered Editorial Mobile Menu Drawer */}
        <AnimatePresence>
          {mobileMenu && (
            <motion.nav
              aria-label="Menu seluler"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: AGF_LUXURY_EASE }}
              className="sf-atelier-grain overflow-hidden border-t border-[#111827]/12 bg-white/98 text-[#111827] backdrop-blur-xl xl:hidden"
            >
              <div className="mx-auto flex max-w-[1280px] flex-col divide-y divide-[#111827]/10 px-5 py-3">
                {NAV_LINKS.map((item, idx) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenu(false)}
                    className="flex min-h-[52px] items-center justify-between text-base font-semibold text-[#111827] transition-colors hover:text-[#0EA5E9]"
                  >
                    <span className="flex items-center gap-3.5">
                      <span className="sf-mono text-[10px] font-medium text-[#6B7280]">
                        0{idx + 1}
                      </span>
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#6B7280]" />
                  </Link>
                ))}
                <Link
                  href="/akun"
                  onClick={() => setMobileMenu(false)}
                  className="flex min-h-[52px] items-center justify-between text-base font-semibold text-[#0EA5E9]"
                >
                  <span className="flex items-center gap-3.5">
                    <span className="sf-mono text-[10px] font-medium text-[#0EA5E9]">07</span>
                    <span>Riwayat Pesanan &amp; Wishlist</span>
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content (subpages clear the fixed 72px navbar; Home Hero starts flush at top=0) */}
      <main className={`flex-1 ${isHome ? "" : "pt-[72px]"}`}>{children}</main>

      {/* Deep Black AGF Grand Editorial Footer */}
      <footer className="sf-atelier-dark border-t border-white/10 text-white">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-8 md:py-20">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-4">
              <div className="flex items-center gap-3">
                <AgfPixelLogo light />
                <AgfPixelCluster />
              </div>
              <p className="text-sm leading-relaxed text-white/75">
                Kaos kaki street-casual &amp; wudhu ramah aktivitas harian. Diproduksi langsung
                oleh unit rajut Aurora di Cimahi, Bandung.
              </p>
              <p className="text-xs leading-relaxed text-white/55">
                Lantai 2, Jl. Pd. Mas Raya No. 24, Leuwigajah, Kec. Cimahi Sel., Kota Cimahi,
                Jawa Barat 40532.
              </p>
            </div>

            <div className="space-y-3 md:col-span-2">
              <p className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                Koleksi
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <Link href="/#unggulan" className="sf-hover-underline hover:text-white">
                    Seri Unggulan
                  </Link>
                </li>
                <li>
                  <Link href="/#koleksi" className="sf-hover-underline hover:text-white">
                    Semua 13 Artikel
                  </Link>
                </li>
                <li>
                  <Link href="/#keunggulan-wudhu" className="sf-hover-underline hover:text-white">
                    Panduan Wudhu
                  </Link>
                </li>
                <li>
                  <Link href="/#inspirasi-ootd" className="sf-hover-underline hover:text-white">
                    Inspirasi OOTD
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 md:col-span-2">
              <p className="sf-mono text-[10px] font-semibold uppercase text-[#C026D3]">
                Layanan
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => sfOpenFitGuide()}
                    className="sf-hover-underline hover:text-white"
                  >
                    Fit &amp; Look Guide
                  </button>
                </li>
                <li>
                  <Link href="/grosir" className="sf-hover-underline hover:text-white">
                    Grosir &amp; Custom B2B
                  </Link>
                </li>
                <li>
                  <Link href="/akun" className="sf-hover-underline hover:text-white">
                    Lacak Pesanan &amp; Retur
                  </Link>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/agoodfoot/"
                    target="_blank"
                    rel="noreferrer"
                    className="sf-hover-underline hover:text-white"
                  >
                    Instagram @agoodfoot
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3 md:col-span-4">
              <p className="sf-mono text-[10px] font-semibold uppercase text-white/65">
                Info Rilis &amp; Warna Baru
              </p>
              <p className="text-sm text-white/75">
                Daftar emailmu untuk notifikasi warna baru dan promo bundling AGF.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-2 lg:flex-row [&_input]:min-w-0">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="nama@email.com"
                  aria-label="Email untuk info koleksi"
                  className="h-12 flex-1 rounded-full border border-white/20 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 transition-colors focus:border-[#0EA5E9] focus:bg-white/10 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[#0EA5E9] px-5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0369A1]"
                >
                  Daftar
                </button>
              </form>
            </div>
          </div>

          {/* Monumental Architectural Signature Wordmark Band */}
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-white/14 pt-10">
            <div className="flex items-center gap-4">
              {/* Gentle rotating geometric 4-point AGF Atelier star */}
              <svg
                aria-hidden="true"
                width="28"
                height="28"
                viewBox="0 0 28 28"
                fill="none"
                className="sf-slow-spin shrink-0"
              >
                <path
                  d="M14 1L16.8 11.2L27 14L16.8 16.8L14 27L11.2 16.8L1 14L11.2 11.2L14 1Z"
                  stroke="#0EA5E9"
                  strokeWidth="1.25"
                />
                <rect x="12" y="12" width="4" height="4" fill="#C026D3" />
              </svg>
              <p className="select-none font-[var(--font-sf-display)] text-2xl font-extrabold uppercase tracking-[0.22em] text-white/90 sm:text-4xl">
                A GOOD FOOT
              </p>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              className="sf-mono inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-5 text-[10px] font-semibold uppercase text-white/85 transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] hover:-translate-y-0.5 hover:border-[#0EA5E9] hover:bg-[#0EA5E9] hover:text-white"
            >
              <span>Kembali ke atas</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="sf-mono mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-6 text-[10px] uppercase text-white/50">
            <span>A GOOD FOOT / PRODUCED BY AURORA · CIMAHI, BANDUNG</span>
            <span>Preview konsep storefront · Harga referensi untuk simulasi</span>
          </div>
        </div>
      </footer>

      {/* Animated Slide-Over Cart Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-[#111827]/60 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCartOpen(false);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Keranjang belanja"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.42, ease: AGF_LUXURY_EASE }}
              className="flex h-full w-full max-w-[480px] flex-col bg-white text-[#111827] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#111827]/12 px-6 py-5">
                <div>
                  <p className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                    Keranjang Belanja
                  </p>
                  <h2 className="mt-1 text-2xl font-bold">
                    {totalCount} Pilihan Kaos Kaki
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Tutup keranjang"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] transition-colors hover:border-[#111827]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 divide-y divide-[#111827]/10 overflow-y-auto px-6">
                {cart.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="text-base font-semibold text-[#111827]">
                      Keranjang masih kosong.
                    </p>
                    <p className="mt-1.5 text-sm text-[#6B7280]">
                      Pilih kaos kaki favoritmu dari Koleksi AGF atau Seri Unggulan.
                    </p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.key} className="flex gap-4 py-5">
                      <div
                        className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F3F4F6]"
                        style={!item.imageSrc ? { backgroundColor: item.swatchPrimary } : undefined}
                      >
                        {item.imageSrc ? (
                          <Image
                            src={item.imageSrc}
                            alt={item.nama}
                            fill
                            loading="eager"
                            sizes="64px"
                            className="object-contain p-1"
                          />
                        ) : (
                          <span
                            className="h-5 w-5 rounded-xs"
                            style={{ backgroundColor: item.swatchSecondary }}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="sf-mono text-[10px] font-medium uppercase text-[#6B7280]">
                          {item.id} · {item.sku}
                        </p>
                        <p className="mt-0.5 font-semibold text-[#111827]">{item.nama}</p>
                        <p className="text-xs text-[#6B7280]">{item.subjudul}</p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-full border border-[#E5E7EB]">
                            <button
                              type="button"
                              onClick={() => sfUpdateCartQty(item.key, -1)}
                              aria-label={`Kurangi ${item.nama}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-l-full hover:bg-[#F3F4F6]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => sfUpdateCartQty(item.key, 1)}
                              aria-label={`Tambah ${item.nama}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-r-full hover:bg-[#F3F4F6]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold tabular-nums text-[#111827]">
                              {formatRp(item.hargaSatuan * item.qty)}
                            </p>
                            <button
                              type="button"
                              onClick={() => sfRemoveCartItem(item.key)}
                              className="text-xs text-[#6B7280] underline hover:text-[#B62A22]"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-[#111827]/12 bg-[#F9FAFB] p-6">
                <p className="sf-mono text-[10px] uppercase text-[#6B7280]">
                  Harga referensi untuk simulasi
                </p>
                <div className="mt-1.5 flex items-center justify-between text-lg font-bold">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRp(subtotal)}</span>
                </div>
                <AgfPillLink
                  href="/checkout"
                  variant="primary"
                  onClick={() => setCartOpen(false)}
                  className="mt-4 w-full"
                >
                  <span>Lanjut Checkout</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
                </AgfPillLink>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Customer Login Modal */}
      <AnimatePresence>
        {loginOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/60 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLogin();
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Masuk akun pelanggan AGF"
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.38, ease: AGF_LUXURY_EASE }}
              className="sf-frame w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-7 text-[#111827] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#111827]/10 pb-4">
                <div>
                  <p className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                    Akun Pelanggan AGF
                  </p>
                  <h2 className="mt-1 text-2xl font-bold">
                    {loginNama ? `Halo, ${loginNama}` : "Masuk ke Akunmu"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeLogin}
                  aria-label="Tutup modal masuk"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] hover:border-[#111827]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {loginNama ? (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center gap-3.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                    {profile?.avatarUrl ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#E5E7EB]">
                        <Image
                          src={profile.avatarUrl}
                          alt={profile.nama}
                          fill
                          loading="eager"
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: profile?.avatarBg ?? "#0EA5E9" }}
                      >
                        {loginNama.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#111827]">
                        {profile?.nama ?? loginNama}
                      </p>
                      <p className="truncate text-xs text-[#6B7280]">{profile?.email}</p>
                      {profile?.provider === "google" && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#374151] border border-[#E5E7EB]">
                          Terhubung dengan Google
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <AgfPillLink
                      href="/akun"
                      variant="primary"
                      onClick={closeLogin}
                      className="flex-1"
                    >
                      Profil, Pesanan &amp; Wishlist
                    </AgfPillLink>
                    <AgfPillButton
                      variant="secondary"
                      onClick={() => {
                        sfLogin(null);
                        setLoginEmail("");
                        closeLogin();
                        sfToast("Anda telah keluar dari akun.");
                      }}
                    >
                      Keluar
                    </AgfPillButton>
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {/* Google Customer Sign-In */}
                  <button
                    type="button"
                    onClick={() => setGooglePickerOpen((v) => !v)}
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#E5E7EB] bg-white px-5 text-sm font-semibold text-[#111827] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111827] hover:bg-[#F9FAFB]"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <span>Lanjutkan dengan Google</span>
                  </button>

                  {googlePickerOpen && (
                    <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                        Pilih Akun Google (Simulasi)
                      </p>
                      {GOOGLE_DEMO_ACCOUNTS.map((acc) => (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => handleGoogleSelect(acc)}
                          className="flex w-full items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white p-2.5 text-left transition-colors hover:border-[#0EA5E9] hover:bg-[#0EA5E9]/5"
                        >
                          <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#E5E7EB]">
                            {acc.avatarUrl ? (
                              <Image
                                src={acc.avatarUrl}
                                alt={acc.nama}
                                fill
                                loading="eager"
                                sizes="40px"
                                className="object-cover"
                              />
                            ) : (
                              <span
                                className="flex h-full w-full items-center justify-center text-xs font-bold text-white"
                                style={{ backgroundColor: acc.avatarBg }}
                              >
                                {acc.nama.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[#111827]">
                              {acc.nama}
                            </span>
                            <span className="block truncate text-xs text-[#6B7280]">
                              {acc.email} · {acc.kota}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="relative flex items-center py-1">
                    <div className="flex-1 border-t border-[#E5E7EB]" />
                    <span className="px-3 text-xs text-[#6B7280]">atau pakai email / WhatsApp</span>
                    <div className="flex-1 border-t border-[#E5E7EB]" />
                  </div>

                  <form onSubmit={handleCustomerLogin} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="sf-login-email"
                        className="block text-xs font-semibold text-[#374151]"
                      >
                        Email atau Nomor WhatsApp
                      </label>
                      <input
                        id="sf-login-email"
                        type="text"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="contoh: nadia@email.com atau 0812..."
                        className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <AgfPillButton type="submit" variant="primary" className="w-full">
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Masuk</span>
                    </AgfPillButton>
                  </form>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fit & Look Guide Modal */}
      <FitLookGuideModal />

      {/* Bottom Centered Pill Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.35, ease: AGF_LUXURY_EASE }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#111827] px-5 py-3 text-sm font-medium text-white shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
