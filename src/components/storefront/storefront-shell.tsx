"use client";

import { ArrowRight, LogIn, Menu, Minus, Plus, ShoppingBag, User, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { FitLookGuideModal } from "@/components/storefront/fit-look-guide-modal";
import { AgfPixelLogo } from "@/components/storefront/sock-visual";
import {
  sfGetState,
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
  { href: "/#koleksi", label: "Koleksi" },
  { href: "/#inspirasi-ootd", label: "Inspirasi OOTD" },
  { href: "/#keunggulan-wudhu", label: "Keunggulan Wudhu" },
  { href: "/panduan", label: "Fit & Look Guide" },
  { href: "/grosir", label: "Grosir & Perusahaan" },
] as const;

export function StorefrontShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginNama, setLoginNama] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setCart(sfGetState().cart);
    sync();
    const unsub = sfSubscribe(sync);

    const onOpenCart = () => setCartOpen(true);
    const onToast = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      setToast(msg);
      setTimeout(() => setToast(null), 3200);
    };
    window.addEventListener("agf-sf-open-cart", onOpenCart);
    window.addEventListener("agf-sf-toast", onToast);
    return () => {
      unsub();
      window.removeEventListener("agf-sf-open-cart", onOpenCart);
      window.removeEventListener("agf-sf-toast", onToast);
    };
  }, []);

  const totalCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const subtotal = cart.reduce((acc, c) => acc + c.hargaSatuan * c.qty, 0);

  function handleCustomerLogin(e: FormEvent) {
    e.preventDefault();
    const cleaned = loginEmail.trim();
    if (!cleaned) return;
    const displayName = cleaned.includes("@") ? cleaned.split("@")[0]! : cleaned;
    setLoginNama(displayName);
    setLoginOpen(false);
    sfToast(`Selamat datang, ${displayName}!`);
  }

  return (
    <div className="sf-theme min-h-screen flex flex-col bg-[#ffffff] text-[#111111]">
      {/* Sticky Header (76px desktop, 66px mobile) */}
      <header className="sticky top-0 z-30 border-b border-[#e4e4e4] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[66px] max-w-[1440px] items-center justify-between gap-4 px-4 md:h-[76px] md:px-8">
          <Link href="/" aria-label="Kembali ke beranda" className="shrink-0">
            <AgfPixelLogo />
          </Link>

          {/* Desktop Nav (5 items) */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 lg:flex">
            {NAV_LINKS.map((item) => {
              if (item.href === "/panduan") {
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => sfOpenFitGuide()}
                    className="border-b-2 border-transparent py-1 text-[13px] font-bold tracking-[0.01em] text-[#111111] transition-colors hover:text-[#bd3628]"
                  >
                    {item.label}
                  </button>
                );
              }
              const active = item.href === "/grosir" ? pathname === "/grosir" : false;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="border-b-2 py-1 text-[13px] font-bold tracking-[0.01em] transition-colors hover:text-[#bd3628]"
                  style={{
                    borderColor: active ? "#bd3628" : "transparent",
                    color: "#111111",
                  }}
                >
                  {item.label}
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
              className="inline-flex h-11 items-center gap-2 border border-[#111111] px-3.5 text-xs font-bold uppercase tracking-[0.06em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
            >
              {loginNama ? (
                <>
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden max-w-[110px] truncate sm:inline">{loginNama}</span>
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
              className="relative inline-flex h-11 w-11 items-center justify-center text-[#111111] hover:bg-[#f6f3ed]"
            >
              <ShoppingBag className="h-5 w-5" />
              {totalCount > 0 && (
                <span className="absolute right-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#bd3628] px-1 text-[11px] font-bold text-white">
                  {totalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label={mobileMenu ? "Tutup menu" : "Buka menu"}
              className="inline-flex h-11 w-11 items-center justify-center text-[#111111] hover:bg-[#f6f3ed] lg:hidden"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <nav
            aria-label="Menu seluler"
            className="border-t border-[#e4e4e4] bg-white px-4 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenu(false)}
                  className="flex min-h-[44px] items-center border-b border-[#e4e4e4] text-sm font-bold text-[#111111]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/checkout"
                onClick={() => setMobileMenu(false)}
                className="flex min-h-[44px] items-center text-sm font-bold text-[#bd3628]"
              >
                Checkout &amp; Lacak / Retur
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer (#111111 dark) — 100% publik, tanpa link internal /staf */}
      <footer className="bg-[#111111] text-white">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 md:grid-cols-3 md:px-8">
          <div className="space-y-3">
            <AgfPixelLogo light />
            <p className="text-sm text-white/80">Kaos kaki untuk setiap langkah.</p>
            <p className="text-xs text-white/65">
              Instagram:{" "}
              <a
                href="https://www.instagram.com/agoodfoot/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-white"
              >
                @agoodfoot
              </a>
            </p>
            <p className="text-xs leading-relaxed text-white/65">
              Alamat: Lantai 2, Jl. Pd. Mas Raya No. 24, Leuwigajah, Kec. Cimahi Sel., Kota
              Cimahi, Jawa Barat 40532.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-white/60">
              Navigasi
            </p>
            <ul className="flex flex-col gap-2 text-sm">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-white/85 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/checkout" className="text-white/85 hover:underline">
                  Checkout &amp; Retur Mandiri
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-white/60">
              Layanan Pelanggan
            </p>
            <p className="text-sm text-white/80">
              Satu ukuran All Size elastis untuk pria &amp; wanita, pembayaran QRIS / Virtual
              Account (simulasi), dan retur mandiri transparan.
            </p>
          </div>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-white/55 md:px-8">
            <span>© A Good Foot (AGF) · Studio Collection Storefront</span>
            <span>Preview konsep · Harga referensi untuk simulasi</span>
          </div>
        </div>
      </footer>

      {/* Cart Slide-Over Drawer (520px wide, sharp 0px corners) */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keranjang belanja"
            className="flex h-full w-full max-w-[520px] flex-col bg-white text-[#111111]"
          >
            <div className="flex items-center justify-between border-b border-[#e4e4e4] px-6 py-5">
              <div>
                <h2 className="text-3xl font-bold uppercase leading-none tracking-[-0.03em]">
                  KERANJANG
                </h2>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                  {totalCount} PILIHAN
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Tutup keranjang"
                className="inline-flex h-11 w-11 items-center justify-center border border-[#111111] hover:bg-[#111111] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#e4e4e4] px-6">
              {cart.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-base font-bold">Keranjang masih kosong.</p>
                  <p className="mt-1 text-sm text-[#66635d]">
                    Pilih kaos kaki favoritmu dari Koleksi AGF atau seri Kaos Kaki Wudhu.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.key} className="flex gap-4 py-5">
                    <div
                      className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden border border-[#e4e4e4] bg-[#eef0ec]"
                      style={!item.imageSrc ? { backgroundColor: item.swatchPrimary } : undefined}
                    >
                      {item.imageSrc ? (
                        <Image
                          src={item.imageSrc}
                          alt={item.nama}
                          fill
                          sizes="64px"
                          className="object-contain p-0.5"
                        />
                      ) : (
                        <span
                          className="h-5 w-5"
                          style={{ backgroundColor: item.swatchSecondary }}
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                        {item.id} · {item.sku}
                      </p>
                      <p className="mt-0.5 text-base font-bold text-[#111111]">{item.nama}</p>
                      <p className="text-xs text-[#66635d]">{item.subjudul}</p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#111111]">
                          <button
                            type="button"
                            onClick={() => sfUpdateCartQty(item.key, -1)}
                            aria-label={`Kurangi ${item.nama}`}
                            className="inline-flex h-9 w-9 items-center justify-center hover:bg-[#f6f3ed]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-sm font-bold">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => sfUpdateCartQty(item.key, 1)}
                            aria-label={`Tambah ${item.nama}`}
                            className="inline-flex h-9 w-9 items-center justify-center hover:bg-[#f6f3ed]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold">{formatRp(item.hargaSatuan * item.qty)}</p>
                          <button
                            type="button"
                            onClick={() => sfRemoveCartItem(item.key)}
                            className="text-xs text-[#66635d] underline hover:text-[#bd3628]"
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

            <div className="border-t border-[#e4e4e4] p-6">
              <p className="text-xs text-[#66635d]">Harga referensi untuk simulasi</p>
              <div className="mt-2 flex items-center justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>{formatRp(subtotal)}</span>
              </div>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="mt-4 inline-flex h-[50px] w-full items-center justify-center gap-2 bg-[#bd3628] px-5 text-sm font-bold uppercase tracking-[0.04em] text-white transition-opacity hover:opacity-90"
              >
                <span>Lanjut checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Customer Login Modal */}
      {loginOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLoginOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Masuk akun pelanggan AGF"
            className="w-full max-w-md bg-white p-6 text-[#111111] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#e4e4e4] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                  AKUN PELANGGAN AGF
                </p>
                <h2 className="mt-1 text-2xl font-bold uppercase tracking-[-0.02em]">
                  {loginNama ? `Halo, ${loginNama}` : "Masuk ke Akunmu"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                aria-label="Tutup modal masuk"
                className="inline-flex h-11 w-11 items-center justify-center border border-[#111111] hover:bg-[#111111] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loginNama ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm text-[#66635d]">
                  Anda sedang masuk sebagai <strong className="text-[#111111]">{loginNama}</strong>.
                  Lacak pesanan atau ajukan retur mandiri langsung dari halaman Checkout.
                </p>
                <div className="flex gap-3">
                  <Link
                    href="/checkout"
                    onClick={() => setLoginOpen(false)}
                    className="inline-flex h-12 flex-1 items-center justify-center bg-[#111111] px-4 text-xs font-bold uppercase tracking-[0.06em] text-white"
                  >
                    Riwayat &amp; Lacak Pesanan
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginNama(null);
                      setLoginEmail("");
                      setLoginOpen(false);
                      sfToast("Anda telah keluar dari akun.");
                    }}
                    className="inline-flex h-12 items-center justify-center border border-[#111111] px-4 text-xs font-bold uppercase tracking-[0.06em] text-[#111111]"
                  >
                    Keluar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCustomerLogin} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="sf-login-email"
                    className="block text-xs font-bold uppercase tracking-[0.08em] text-[#111111]"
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
                    className="mt-1.5 h-12 w-full border border-[#111111] bg-white px-3.5 text-sm text-[#111111]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 bg-[#bd3628] px-5 text-sm font-bold uppercase tracking-[0.05em] text-white transition-opacity hover:opacity-90"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Masuk</span>
                </button>
                <p className="text-center text-xs text-[#66635d]">
                  Mode simulasi storefront — masuk untuk menyimpan wishlist &amp; memantau pesanan.
                </p>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Fit & Look Guide Modal / Bottom Sheet */}
      <FitLookGuideModal />

      {/* Bottom Centered Black Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 bg-[#111111] px-5 py-3 text-sm font-bold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
