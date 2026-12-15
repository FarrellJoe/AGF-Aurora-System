/**
 * Domain Storefront B2C & Grosir (AGF Studio Collection).
 *
 * Acuan:
 * - Desain Figma Make: https://path-waffle-95357942.figma.site
 * - Laporan Analisis AGF Bab 10 (Website B2C: katalog bebas lihat, checkout QRIS/VA simulasi, retur mandiri).
 * - Foto fisik produk: turunan WebP teroptimasi dari master studio Foto 2026 (lihat docs/product-photo-manifest.md).
 *
 * File ini 100% murni: tanpa ORM, Next.js, React, atau SDK eksternal.
 */

export type StoreCategory = "polos" | "bermotif" | "wudhu";

export interface ProductPhoto {
  src: string;
  alt: string;
  sudut: string;
}

export interface StoreProduct {
  id: string; // A01..A13
  sku: string; // Terhubung ke katalog AS-IS AGF
  nama: string;
  subjudul: string;
  kategori: StoreCategory;
  warna: string;
  harga: number;
  deskripsi: string;
  hasVisual: boolean;
  /** Foto studio lokal (utama di indeks 0, diikuti sudut detail berbeda) */
  images: readonly ProductPhoto[];
  /** Foto cut-out transparan (tanpa background) khusus tampilan 3D di Hero Selector */
  heroCutoutSrc?: string;
  /** Palet swatch visual cadangan */
  swatchPrimary: string;
  swatchSecondary: string;
  pattern: "rib" | "stripe" | "solid" | "geo" | "dots" | "wudhu";
}

export interface BundleTier {
  id: "A14" | "A15";
  sku: string;
  nama: string;
  jumlahPasang: 3 | 5;
  hargaPaket: number;
}

export interface OotdMood {
  id: "kantor" | "kampus" | "kreatif" | "akhir-pekan";
  tabLabel: string;
  headline: string;
  subcopy: string;
  bgTone: string;
  accentTone: string;
  /** Foto lookbook editorial opsional (WebP lokal) */
  lookbookSrc?: string;
  lookbookAlt?: string;
  rekomendasi: Array<{ productId: string; alasan: string }>;
}

export interface WholesaleTier {
  minQty: number;
  maxQty: number | null;
  label: string;
  diskonPersen: number;
}

export const STORE_PRODUCTS: readonly StoreProduct[] = [
  {
    id: "A01",
    sku: "PRB-NVY",
    nama: "Plain Rib",
    subjudul: "Polos bertekstur rib",
    kategori: "polos",
    warna: "Navy",
    harga: 13477,
    deskripsi: "Rajutan rib vertikal yang rapi di mata kaki. Cocok untuk loafer, derby, maupun sneakers harian.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/prb-nvy.webp",
    images: [
      {
        src: "/images/products/prb-nvy/navy-samping.webp",
        alt: "Kaos kaki Plain Rib Navy, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/prb-nvy/navy-belakang.webp",
        alt: "Kaos kaki Plain Rib Navy, tampak belakang dengan logo AGF",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#233044",
    swatchSecondary: "#e6dfd3",
    pattern: "rib",
  },
  {
    id: "A02",
    sku: "CSL-NBS",
    nama: "Navy Brown Stripes",
    subjudul: "Bermotif garis",
    kategori: "bermotif",
    warna: "Navy, cokelat hangat",
    harga: 19332,
    deskripsi: "Garis horizontal kontras navy dan cokelat tanah yang menyambungkan celana chino dengan sepatu cokelat.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/csl-nbs.webp",
    images: [
      {
        src: "/images/products/csl-nbs/utama-samping.webp",
        alt: "Kaos kaki Navy Brown Stripes, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/csl-nbs/utama-belakang.webp",
        alt: "Kaos kaki Navy Brown Stripes, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#1d2b44",
    swatchSecondary: "#8a5a3b",
    pattern: "stripe",
  },
  {
    id: "A03",
    sku: "WDH-HTM",
    nama: "Wudhu Polos Bukaan Jari",
    subjudul: "Polos, model wudhu",
    kategori: "wudhu",
    warna: "Hitam",
    harga: 11777,
    deskripsi: "Bukaan khusus di bagian ujung jari yang rapat saat dipakai dan praktis ditarik ketika berwudhu.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/wdh-htm.webp",
    images: [
      {
        src: "/images/products/wdh-htm/hitam-samping.webp",
        alt: "Kaos kaki Wudhu Polos Bukaan Jari hitam, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/wdh-htm/hitam-bukaan-jari.webp",
        alt: "Kaos kaki Wudhu Polos Bukaan Jari hitam, detail bukaan ujung jari untuk wudhu",
        sudut: "Bukaan jari",
      },
      {
        src: "/images/products/wdh-htm/hitam-belakang.webp",
        alt: "Kaos kaki Wudhu Polos Bukaan Jari hitam, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#262626",
    swatchSecondary: "#d8cfc2",
    pattern: "wudhu",
  },
  {
    id: "A04",
    sku: "CSL-ZBS",
    nama: "Zebra Stripes",
    subjudul: "Bermotif garis",
    kategori: "bermotif",
    warna: "Hitam, putih, aksen marun",
    harga: 19332,
    deskripsi: "Pola garis monokrom berirama dengan aksen tumit marun untuk gaya kasual tegas.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/csl-zbs.webp",
    images: [
      {
        src: "/images/products/csl-zbs/utama-samping.webp",
        alt: "Kaos kaki Zebra Stripes, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/csl-zbs/utama-belakang.webp",
        alt: "Kaos kaki Zebra Stripes, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#161616",
    swatchSecondary: "#f4f1ea",
    pattern: "stripe",
  },
  {
    id: "A05",
    sku: "1159-AGFWHT",
    nama: "True White",
    subjudul: "Polos",
    kategori: "polos",
    warna: "Putih bersih",
    harga: 11777,
    deskripsi: "Seri AGF True putih bersih dengan rajutan rapat, tulisan A GOOD FOOT di belakang, dan nyaman dipakai seharian.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/1159-agfwht.webp",
    images: [
      {
        src: "/images/products/1159-agfwht/putih-samping.webp",
        alt: "Kaos kaki AGF True White, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/1159-agfwht/putih-belakang.webp",
        alt: "Kaos kaki AGF True White, tampak belakang dengan tulisan A GOOD FOOT",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#f7f6f2",
    swatchSecondary: "#d6d3cb",
    pattern: "solid",
  },
  {
    id: "A06",
    sku: "MNC-PST",
    nama: "Positiv",
    subjudul: "Bermotif",
    kategori: "bermotif",
    warna: "Hitam & putih",
    harga: 19332,
    deskripsi: "Motif grafis monokrom khas Monochrome Series AGF untuk acara kreatif dan pameran.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/mnc-pst.webp",
    images: [
      {
        src: "/images/products/mnc-pst/utama-samping.webp",
        alt: "Kaos kaki Positiv Monochrome, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/mnc-pst/utama-belakang.webp",
        alt: "Kaos kaki Positiv Monochrome, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#1a1a1a",
    swatchSecondary: "#bd3628",
    pattern: "dots",
  },
  {
    id: "A07",
    sku: "CSL-JWN",
    nama: "Jewel Navy",
    subjudul: "Bermotif geometris",
    kategori: "bermotif",
    warna: "Navy & aksen geometris",
    harga: 19332,
    deskripsi: "Pola geometris berlian di atas dasar navy gelap, pas untuk denim dan sneakers kanvas.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/csl-jwn.webp",
    images: [
      {
        src: "/images/products/csl-jwn/utama-samping.webp",
        alt: "Kaos kaki Jewel Navy, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/csl-jwn/utama-belakang.webp",
        alt: "Kaos kaki Jewel Navy, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#1c2d4a",
    swatchSecondary: "#6aa2c8",
    pattern: "geo",
  },
  {
    id: "A08",
    sku: "123-NP",
    nama: "Navy Playground",
    subjudul: "Bermotif dengan aksen merah",
    kategori: "bermotif",
    warna: "Navy, merah bata, kuning",
    harga: 19332,
    deskripsi: "Artikel favorit AGF dengan titik warna merah dan kuning ceria di atas dasar navy.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/123-np.webp",
    images: [
      {
        src: "/images/products/123-np/utama-samping.webp",
        alt: "Kaos kaki Navy Playground, tampak samping kanan",
        sudut: "Samping kanan",
      },
      {
        src: "/images/products/123-np/utama-samping-kiri.webp",
        alt: "Kaos kaki Navy Playground, tampak samping kiri",
        sudut: "Samping kiri",
      },
      {
        src: "/images/products/123-np/utama-belakang.webp",
        alt: "Kaos kaki Navy Playground, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#1b2842",
    swatchSecondary: "#bd3628",
    pattern: "dots",
  },
  {
    id: "A09",
    sku: "CPL-MLK",
    nama: "Plain Milk",
    subjudul: "Polos",
    kategori: "polos",
    warna: "Putih susu (off-white)",
    harga: 13477,
    deskripsi: "Nuansa putih susu hangat yang lebih lembut daripada putih terang untuk tampilan santai akhir pekan.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/cpl-mlk.webp",
    images: [
      {
        src: "/images/products/cpl-mlk/utama-samping.webp",
        alt: "Kaos kaki Plain Milk putih susu, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/cpl-mlk/utama-belakang.webp",
        alt: "Kaos kaki Plain Milk putih susu, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#ede7db",
    swatchSecondary: "#cfc5b4",
    pattern: "solid",
  },
  {
    id: "A10",
    sku: "CPL-BLK",
    nama: "Plain Black",
    subjudul: "Polos",
    kategori: "polos",
    warna: "Hitam pekat",
    harga: 13479,
    deskripsi: "Kaos kaki polos hitam pekat serbaguna untuk kantor maupun harian.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/cpl-blk.webp",
    images: [
      {
        src: "/images/products/cpl-blk/utama-samping.webp",
        alt: "Kaos kaki Plain Black hitam polos, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/cpl-blk/utama-belakang.webp",
        alt: "Kaos kaki Plain Black hitam polos, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#141414",
    swatchSecondary: "#333333",
    pattern: "solid",
  },
  {
    id: "A11",
    sku: "CSL-EMR",
    nama: "Emored",
    subjudul: "Bermotif",
    kategori: "bermotif",
    warna: "Merah & hitam bergaris",
    harga: 18199,
    deskripsi: "Sentuhan garis merah ekspresif yang menjadi titik fokus outfit monokrom.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/csl-emr.webp",
    images: [
      {
        src: "/images/products/csl-emr/utama-samping.webp",
        alt: "Kaos kaki Emored garis merah hitam, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/csl-emr/utama-belakang.webp",
        alt: "Kaos kaki Emored garis merah hitam, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#9f2b22",
    swatchSecondary: "#1c1c1c",
    pattern: "geo",
  },
  {
    id: "A12",
    sku: "CSL-GRN",
    nama: "Green Nuances",
    subjudul: "Bermotif",
    kategori: "bermotif",
    warna: "Hijau gradasi & navy",
    harga: 18199,
    deskripsi: "Kombinasi garis hijau natural untuk gaya earth-tone dan cargo pants.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/csl-grn.webp",
    images: [
      {
        src: "/images/products/csl-grn/utama-samping.webp",
        alt: "Kaos kaki Green Nuances garis hijau, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/csl-grn/utama-belakang.webp",
        alt: "Kaos kaki Green Nuances garis hijau, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#355342",
    swatchSecondary: "#dcd4c3",
    pattern: "stripe",
  },
  {
    id: "A13",
    sku: "CSL-CTC",
    nama: "Cotton Candy",
    subjudul: "Bermotif",
    kategori: "bermotif",
    warna: "Pastel kuning, pink, biru & navy",
    harga: 18199,
    deskripsi: "Palet garis warna pastel ceria dari seri Casual Motif produksi Aurora.",
    hasVisual: true,
    heroCutoutSrc: "/images/hero-cutouts/csl-ctc.webp",
    images: [
      {
        src: "/images/products/csl-ctc/utama-samping.webp",
        alt: "Kaos kaki Cotton Candy garis warna pastel, tampak samping",
        sudut: "Tampak samping",
      },
      {
        src: "/images/products/csl-ctc/utama-belakang.webp",
        alt: "Kaos kaki Cotton Candy garis warna pastel, tampak belakang",
        sudut: "Tampak belakang",
      },
    ],
    swatchPrimary: "#d89aa8",
    swatchSecondary: "#8eb8d9",
    pattern: "dots",
  },
];

export const BUNDLE_TIERS: readonly BundleTier[] = [
  { id: "A14", sku: "BNDL3-Casual", nama: "Paket 3 Casual", jumlahPasang: 3, hargaPaket: 53755 },
  { id: "A15", sku: "BNDL5-Casual", nama: "Paket 5 Casual", jumlahPasang: 5, hargaPaket: 82644 },
];

export const OOTD_MOODS: readonly OotdMood[] = [
  {
    id: "kantor",
    tabLabel: "Ke kantor",
    headline: "Meeting pagi, loafer cokelat.",
    subcopy: "Dua cara menyambungkan celana navy dengan loafer cokelat.",
    bgTone: "#232c3b",
    accentTone: "#8a5a3b",
    lookbookSrc: "/images/editorial/ootd-kantor.webp",
    lookbookAlt: "Referensi styling ke kantor: celana navy, loafer cokelat, dan kaos kaki garis navy cokelat",
    rekomendasi: [
      { productId: "A01", alasan: "Untuk tampilan senada" },
      { productId: "A02", alasan: "Untuk sedikit motif" },
    ],
  },
  {
    id: "kampus",
    tabLabel: "Ke kampus",
    headline: "Denim dan sneakers buat seharian.",
    subcopy: "Ringan dipakai dari kelas pagi sampai nongkrong sore.",
    bgTone: "#26374a",
    accentTone: "#6aa2c8",
    lookbookSrc: "/images/editorial/ootd-kampus.webp",
    lookbookAlt: "Referensi styling ke kampus: denim, sneakers putih, dan kaos kaki motif navy",
    rekomendasi: [
      { productId: "A07", alasan: "Untuk aksen denim" },
      { productId: "A05", alasan: "Untuk tampilan bersih" },
    ],
  },
  {
    id: "kreatif",
    tabLabel: "Acara kreatif",
    headline: "Monokrom buat datang ke pameran.",
    subcopy: "Pola grafis hitam-putih yang mencuri perhatian tanpa berlebihan.",
    bgTone: "#1c1c1c",
    accentTone: "#bd3628",
    lookbookSrc: "/images/editorial/ootd-kreatif.webp",
    lookbookAlt: "Referensi styling acara kreatif: celana hitam, sepatu derby, dan kaos kaki motif monokrom",
    rekomendasi: [
      { productId: "A06", alasan: "Untuk titik fokus grafis" },
      { productId: "A04", alasan: "Untuk garis monokrom" },
    ],
  },
  {
    id: "akhir-pekan",
    tabLabel: "Akhir pekan",
    headline: "Santai sore dengan sentuhan merah.",
    subcopy: "Pilih titik warna yang tegas atau versi putih susu yang lebih lembut.",
    bgTone: "#3b2421",
    accentTone: "#bd3628",
    lookbookSrc: "/images/editorial/ootd-akhir-pekan.webp",
    lookbookAlt: "Referensi styling akhir pekan: celana khaki, sneakers putih, dan kaos kaki navy motif kecil",
    rekomendasi: [
      { productId: "A08", alasan: "Untuk satu titik warna" },
      { productId: "A09", alasan: "Untuk tampilan lembut" },
    ],
  },
];

export const WHOLESALE_TIERS: readonly WholesaleTier[] = [
  { minQty: 24, maxQty: 48, label: "24–48 pasang", diskonPersen: 0 },
  { minQty: 60, maxQty: 108, label: "60–108 pasang", diskonPersen: 5 },
  { minQty: 120, maxQty: 228, label: "120–228 pasang", diskonPersen: 10 },
  { minQty: 240, maxQty: null, label: "240+ pasang", diskonPersen: 15 },
];

export const WHOLESALE_MOQ = 24;
export const WHOLESALE_STEP = 12;

export function filterProducts(
  products: readonly StoreProduct[],
  kategori: "semua" | StoreCategory,
  query: string,
): StoreProduct[] {
  const q = query.trim().toLowerCase();
  return products.filter((p) => {
    if (kategori !== "semua" && p.kategori !== kategori) return false;
    if (!q) return true;
    return (
      p.nama.toLowerCase().includes(q) ||
      p.subjudul.toLowerCase().includes(q) ||
      p.warna.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  });
}

export function computeBundleComparison(
  tier: BundleTier,
  selectedProductIds: readonly string[],
): {
  jumlahSatuan: number;
  hargaPaket: number;
  hemat: number;
  lengkap: boolean;
  sisaSlot: number;
} {
  let jumlahSatuan = 0;
  for (const pid of selectedProductIds) {
    const prod = STORE_PRODUCTS.find((p) => p.id === pid);
    if (prod) jumlahSatuan += prod.harga;
  }
  const sisaSlot = Math.max(0, tier.jumlahPasang - selectedProductIds.length);
  return {
    jumlahSatuan,
    hargaPaket: tier.hargaPaket,
    hemat: Math.max(0, jumlahSatuan - tier.hargaPaket),
    lengkap: sisaSlot === 0,
    sisaSlot,
  };
}

export function getWholesaleDiscount(qty: number): number {
  if (qty < WHOLESALE_MOQ) return 0;
  for (let i = WHOLESALE_TIERS.length - 1; i >= 0; i -= 1) {
    if (qty >= WHOLESALE_TIERS[i]!.minQty) {
      return WHOLESALE_TIERS[i]!.diskonPersen;
    }
  }
  return 0;
}

export function validateWholesaleQty(qty: number): { ok: boolean; message?: string } {
  if (!Number.isInteger(qty) || qty < WHOLESALE_MOQ) {
    return { ok: false, message: `Minimal pemesanan grosir ${WHOLESALE_MOQ} pasang (2 lusin).` };
  }
  if (qty % WHOLESALE_STEP !== 0) {
    return { ok: false, message: `Jumlah grosir harus kelipatan ${WHOLESALE_STEP} pasang (1 lusin).` };
  }
  return { ok: true };
}

export function computeCustomQuoteEstimate(input: {
  jenis: "polos" | "motif";
  qty: number;
  kemasan: "bulk" | "individual";
}): {
  hargaPerPasang: number;
  biayaKemasanPerPasang: number;
  totalEstimasi: number;
  dp30Persen: number;
} {
  const safeQty = Math.max(24, Math.round(input.qty));
  const base = input.jenis === "motif" ? 23250 : 17500;
  const diskon = getWholesaleDiscount(safeQty);
  const hargaPerPasang = Math.round(base * (1 - diskon / 100));
  const biayaKemasanPerPasang = input.kemasan === "individual" ? 1500 : 0;
  const totalEstimasi = (hargaPerPasang + biayaKemasanPerPasang) * safeQty;
  return {
    hargaPerPasang,
    biayaKemasanPerPasang,
    totalEstimasi,
    dp30Persen: Math.round(totalEstimasi * 0.3),
  };
}
