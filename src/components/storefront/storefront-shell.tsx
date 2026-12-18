"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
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
  AgfPillButton,
  AgfPillLink,
  AgfPixelCluster,
  AgfScrollProgressBar,
  RollupNavText,
} from "@/components/storefront/agf-ui-primitives";
import { FitLookGuideModal } from "@/components/storefront/fit-look-guide-modal";
import { AgfPixelLogo } from "@/components/storefront/sock-visual";
import {
  sfGetState,
  sfLogin,
  sfOpenFitGuide,
  sfRemoveCartItem,
  sfSubscribe,
  sfToast,
  sfUpdateCartQty,
  type CartItem,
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
  const [loginEmail, setLoginEmail] = useState("");
  const [loginNama, setLoginNama] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    const sync = () => {
      const state = sfGetState();
      setCart(state.cart);
      setLoginNama(state.email?.split("@")[0] ?? null);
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

  // Transparent navbar over the Hero sky -> crisp solid white once past the Hero sky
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
          // Turn solid white once the foreground pedestal rises in the last ~35% of the desktop hero
          const desktopProgress =
            rect.height > window.innerHeight
              ? Math.max(0, -rect.top) / (rect.height - window.innerHeight)
              : 0;
          if (desktopProgress < 0.62) {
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
    setLoginOpen(false);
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

  return (
    <div className="sf-theme flex min-h-screen flex-col bg-[#F9FAFB] text-[#111827]">
      {/* Scroll-Reactive Navbar: Transparent over Hero sky -> Crisp White once past Hero */}
      {!overHero && <AgfScrollProgressBar />}
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b transition-all duration-300 ${
          overHero
            ? "border-transparent bg-transparent text-white"
            : "border-[#E5E7EB] bg-white/95 text-[#111827] backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8">
          {/* Logo on light flat surface (with clean white pill when over blue Hero sky) */}
          <Link href="/" aria-label="Kembali ke beranda AGF" className="shrink-0 py-1">
            <AgfPixelLogo light={overHero} />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 xl:flex">
            {NAV_LINKS.map((item) => {
              const isActive =
                (item.href === "/grosir" && pathname === "/grosir") ||
                (item.href === "/panduan" && pathname === "/panduan");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-1 text-sm font-medium transition-colors ${
                    overHero
                      ? "text-white/95 hover:text-white"
                      : isActive
                        ? "text-[#111827] after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:bg-[#0EA5E9]"
                        : "text-[#374151] hover:text-[#111827]"
                  }`}
                >
                  <RollupNavText text={item.label} />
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
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                overHero
                  ? "border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white hover:text-[#111827]"
                  : "border-[#E5E7EB] bg-white text-[#111827] hover:border-[#111827] hover:bg-[#F9FAFB]"
              }`}
            >
              {loginNama ? (
                <>
                  <User
                    className={`h-4 w-4 ${overHero ? "text-white" : "text-[#0EA5E9]"}`}
                    aria-hidden="true"
                  />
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
              className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                overHero
                  ? "border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white hover:text-[#111827]"
                  : "border-[#E5E7EB] bg-white text-[#111827] hover:border-[#111827] hover:bg-[#F9FAFB]"
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span
                className={`absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums ${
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
                  ? "border-white/40 bg-white/10 text-white backdrop-blur-sm"
                  : "border-[#E5E7EB] bg-white text-[#111827]"
              }`}
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        <AnimatePresence>
          {mobileMenu && (
            <motion.nav
              aria-label="Menu seluler"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-[#E5E7EB] bg-white xl:hidden"
            >
              <div className="mx-auto flex max-w-[1280px] flex-col divide-y divide-[#E5E7EB] px-4 py-2">
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenu(false)}
                    className="flex min-h-[48px] items-center justify-between text-sm font-medium text-[#111827]"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 text-[#6B7280]" />
                  </Link>
                ))}
                <Link
                  href="/akun"
                  onClick={() => setMobileMenu(false)}
                  className="flex min-h-[48px] items-center justify-between text-sm font-semibold text-[#0EA5E9]"
                >
                  <span>Riwayat Pesanan &amp; Wishlist</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content (subpages clear the fixed 72px navbar; Home Hero starts flush at top=0) */}
      <main className={`flex-1 ${isHome ? "" : "pt-[72px]"}`}>{children}</main>

      {/* Deep Black AGF Footer (Style Guide Specimen Band) */}
      <footer className="border-t border-[#E5E7EB] bg-[#111827] text-white">
        <div className="mx-auto max-w-[1280px] px-4 py-14 md:px-8 md:py-16">
          <div className="grid gap-10 md:grid-cols-12">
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
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0EA5E9]">
                Koleksi
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <Link href="/#unggulan" className="hover:text-white hover:underline">
                    Seri Unggulan
                  </Link>
                </li>
                <li>
                  <Link href="/#koleksi" className="hover:text-white hover:underline">
                    Semua 13 Artikel
                  </Link>
                </li>
                <li>
                  <Link href="/#keunggulan-wudhu" className="hover:text-white hover:underline">
                    Panduan Wudhu
                  </Link>
                </li>
                <li>
                  <Link href="/#inspirasi-ootd" className="hover:text-white hover:underline">
                    Inspirasi OOTD
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 md:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C026D3]">
                Layanan
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => sfOpenFitGuide()}
                    className="hover:text-white hover:underline"
                  >
                    Fit &amp; Look Guide
                  </button>
                </li>
                <li>
                  <Link href="/grosir" className="hover:text-white hover:underline">
                    Grosir &amp; Custom B2B
                  </Link>
                </li>
                <li>
                  <Link href="/akun" className="hover:text-white hover:underline">
                    Lacak Pesanan &amp; Retur
                  </Link>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/agoodfoot/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white hover:underline"
                  >
                    Instagram @agoodfoot
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3 md:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
                Info Rilis &amp; Warna Baru
              </p>
              <p className="text-sm text-white/75">
                Daftar emailmu untuk notifikasi warna baru dan promo bundling AGF.
              </p>
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="nama@email.com"
                  aria-label="Email untuk info koleksi"
                  className="h-12 flex-1 rounded-full border border-white/20 bg-white/5 px-4 text-sm text-white placeholder:text-white/40 focus:border-[#0EA5E9] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[#0EA5E9] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0284c7]"
                >
                  Daftar
                </button>
              </form>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/55">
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
            className="fixed inset-0 z-50 flex justify-end bg-[#111827]/55 backdrop-blur-xs"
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
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full w-full max-w-[480px] flex-col bg-white text-[#111827] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                    Keranjang Belanja
                  </p>
                  <h2 className="mt-0.5 text-2xl font-bold">
                    {totalCount} Pilihan Kaos Kaki
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Tutup keranjang"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E7EB] hover:border-[#111827]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 divide-y divide-[#E5E7EB] overflow-y-auto px-6">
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
                        <p className="text-xs font-medium text-[#6B7280]">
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

              <div className="border-t border-[#E5E7EB] bg-[#F9FAFB] p-6">
                <p className="text-xs text-[#6B7280]">Harga referensi untuk simulasi</p>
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
                  <ArrowRight className="h-4 w-4" />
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/55 p-4 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLogin();
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Masuk akun pelanggan AGF"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[#111827] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0EA5E9]">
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
                  <p className="text-sm text-[#4B5563]">
                    Anda sedang masuk sebagai{" "}
                    <strong className="text-[#111827]">{loginNama}</strong>. Lihat produk favorit,
                    lacak pesanan, beri rating atau ajukan retur.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <AgfPillLink
                      href="/akun"
                      variant="primary"
                      onClick={closeLogin}
                      className="flex-1"
                    >
                      Riwayat &amp; Wishlist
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
                <form onSubmit={handleCustomerLogin} className="mt-5 space-y-4">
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
                  <p className="text-center text-xs text-[#6B7280]">
                    Mode simulasi storefront — masuk untuk menyimpan wishlist &amp; memantau
                    pesanan.
                  </p>
                </form>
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
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111827] px-5 py-3 text-sm font-medium text-white shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
