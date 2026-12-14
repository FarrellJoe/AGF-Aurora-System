import Image from "next/image";
import type { StoreProduct } from "@/modules/storefront/domain/catalog";

/**
 * Komponen gambar produk bersama untuk kartu Koleksi, Inspirasi OOTD, dan Detail/Modal produk.
 * Menggunakan foto studio fisik teroptimasi (.webp lokal bebas EXIF) melalui `next/image`
 * dengan `object-contain` agar motif, bagian atas manset, dan bukaan jari wudhu tidak terpotong.
 */
export function SockVisual({
  product,
  imageIndex = 0,
  priority = false,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
}: {
  product: StoreProduct;
  compact?: boolean;
  imageIndex?: number;
  priority?: boolean;
  sizes?: string;
}) {
  const photo = product.images[imageIndex] ?? product.images[0];

  if (!photo || !product.hasVisual) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center p-4 text-center"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, #e8e2d6, #e8e2d6 12px, #ded7cb 12px 24px)",
        }}
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
          {product.id} · {product.nama}
        </span>
        <span className="mt-1 text-xs text-[#66635d]">Foto belum tersedia</span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#eef0ec]">
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-contain object-center"
      />
    </div>
  );
}

/** Logo AGF wordmark dengan blok mosaik piksel seperti di Figma Make */
export function AgfPixelLogo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="grid grid-cols-3 gap-[2px] p-1"
        style={{ backgroundColor: light ? "#ffffff" : "#111111" }}
        aria-hidden="true"
      >
        <span className="h-2 w-2 bg-[#bd3628]" />
        <span className="h-2 w-2 bg-[#f0b62b]" />
        <span className="h-2 w-2 bg-[#1d9567]" />
        <span className="h-2 w-2 bg-[#0ea5e9]" />
        <span className="h-2 w-2 bg-[#bd3628]" />
        <span className="h-2 w-2 bg-[#f0b62b]" />
      </span>
      <span
        className="text-2xl font-bold leading-none tracking-[-0.04em]"
        style={{
          fontFamily: "var(--font-sf-display)",
          color: light ? "#ffffff" : "#111111",
        }}
      >
        AGF
      </span>
    </span>
  );
}
