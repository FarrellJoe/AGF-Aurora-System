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
    <div className="relative h-full w-full overflow-hidden bg-[#F3F4F6]">
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority={priority}
        loading={priority ? undefined : "eager"}
        sizes={sizes}
        className="object-contain object-center p-2"
      />
    </div>
  );
}

/** Logo resmi A Good Foot (AGF) */
export function AgfPixelLogo({ light = false }: { light?: boolean }) {
  return (
    <span
      className={
        light
          ? "inline-flex items-center rounded-md bg-white px-2 py-1"
          : "inline-flex items-center"
      }
    >
      <Image
        src="/images/brand/agf-logo.webp"
        alt="A Good Foot (AGF)"
        width={108}
        height={56}
        priority
        className="h-9 w-auto object-contain md:h-11"
      />
    </span>
  );
}
