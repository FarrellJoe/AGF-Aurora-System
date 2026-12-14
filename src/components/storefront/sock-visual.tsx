import type { StoreProduct } from "@/modules/storefront/domain/catalog";

/**
 * Ilustrasi vektor kaos kaki editorial bergaya AGF Studio Collection
 * (sebagai visual bersih untuk setiap artikel A01–A13, lengkap dengan fallback bergaris
 * untuk artikel yang fotonya belum tersedia seperti di Figma Make).
 */
export function SockVisual({
  product,
  compact = false,
}: {
  product: StoreProduct;
  compact?: boolean;
}) {
  if (!product.hasVisual) {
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
    <div className="flex h-full w-full items-center justify-center bg-[#f6f3ed] p-4">
      <svg
        viewBox="0 0 180 220"
        className={compact ? "h-full max-h-[86%] w-auto" : "h-[78%] w-auto drop-shadow-sm"}
        role="img"
        aria-label={`Ilustrasi kaos kaki ${product.nama}`}
      >
        {/* Cuff / Rib atas */}
        <path
          d="M66 18 H122 V48 H66 Z"
          fill={product.swatchPrimary}
          stroke="#111111"
          strokeWidth="2"
        />
        {/* Badan kaos kaki */}
        <path
          d="M66 48 H122 V132 C122 156 106 172 82 184 L52 198 C34 206 18 194 24 176 C28 164 42 154 58 144 L66 136 Z"
          fill={product.swatchPrimary}
          stroke="#111111"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Pola sesuai artikel */}
        {product.pattern === "rib" && (
          <g stroke={product.swatchSecondary} strokeWidth="2" opacity="0.65">
            <line x1="76" y1="22" x2="76" y2="132" />
            <line x1="88" y1="22" x2="88" y2="138" />
            <line x1="100" y1="22" x2="100" y2="144" />
            <line x1="112" y1="22" x2="112" y2="136" />
          </g>
        )}
        {product.pattern === "stripe" && (
          <g fill={product.swatchSecondary}>
            <rect x="67" y="60" width="54" height="10" />
            <rect x="67" y="84" width="54" height="10" />
            <rect x="67" y="108" width="54" height="10" />
            <rect x="67" y="130" width="52" height="10" />
          </g>
        )}
        {product.pattern === "dots" && (
          <g fill={product.swatchSecondary}>
            <circle cx="80" cy="70" r="6" />
            <circle cx="106" cy="78" r="5" />
            <circle cx="88" cy="100" r="7" />
            <circle cx="110" cy="114" r="5" />
            <circle cx="78" cy="128" r="6" />
            <circle cx="96" cy="148" r="6" />
            <circle cx="56" cy="172" r="6" />
          </g>
        )}
        {product.pattern === "geo" && (
          <g fill={product.swatchSecondary}>
            <polygon points="94,58 110,74 94,90 78,74" />
            <polygon points="94,96 110,112 94,128 78,112" />
            <polygon points="82,138 96,152 82,166 68,152" />
          </g>
        )}
        {product.pattern === "wudhu" && (
          <path
            d="M34 168 Q52 178 44 196"
            fill="none"
            stroke={product.swatchSecondary}
            strokeWidth="4"
            strokeDasharray="5 3"
          />
        )}
        {/* Tumit & ujung jari kontras */}
        <path
          d="M122 122 C108 124 102 138 112 152 C119 144 122 134 122 122 Z"
          fill={product.swatchSecondary}
          opacity="0.9"
        />
        <path
          d="M38 160 C26 168 20 182 28 194 C36 202 48 200 56 196 L44 156 Z"
          fill={product.swatchSecondary}
          opacity="0.85"
        />
      </svg>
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
