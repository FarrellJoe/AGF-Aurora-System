import { NextResponse, type NextRequest } from "next/server";

/**
 * Pemisahan Link Website Eksternal (Storefront B2C) dan Sistem Internal (Staf AGF & Aurora).
 *
 * Dikendalikan lewat env `NEXT_PUBLIC_APP_SURFACE`:
 * - "storefront": Hanya menampilkan Website Eksternal B2C (/, /panduan, /grosir, /checkout).
 *                 Seluruh rute /staf/* mengembalikan 404 agar terpisah penuh dari pelanggan.
 * - "internal":   Hanya menampilkan Sistem Internal Staf (/staf/*).
 *                 Root "/" dan rute storefront otomatis diarahkan ke /staf/login.
 * - "all" (default): Kedua area aktif bersamaan untuk pengujian gabungan.
 */
const STOREFRONT_ONLY_PATHS = ["/panduan", "/grosir", "/checkout", "/akun"];

export function middleware(request: NextRequest) {
  const surface = (process.env.NEXT_PUBLIC_APP_SURFACE ?? "all").toLowerCase();
  const { pathname } = request.nextUrl;

  if (surface === "storefront") {
    if (pathname === "/staf" || pathname.startsWith("/staf/")) {
      return NextResponse.rewrite(new URL("/not-found", request.url));
    }
  }

  if (surface === "internal") {
    if (
      pathname === "/" ||
      STOREFRONT_ONLY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
    ) {
      return NextResponse.redirect(new URL("/staf/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/staf/:path*", "/panduan/:path*", "/grosir/:path*", "/checkout/:path*", "/akun/:path*"],
};
