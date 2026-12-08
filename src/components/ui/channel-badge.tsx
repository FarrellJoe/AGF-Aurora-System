"use client";

import { cn } from "@/shared/utils/cn";

export type ChannelKey = "shopee" | "tiktok" | "tokopedia" | string;

interface ChannelMeta {
  label: string;
  bgClass: string;
  iconBgClass: string;
}

function getChannelMeta(kanal: ChannelKey): ChannelMeta {
  const key = kanal.toLowerCase();
  if (key === "shopee") {
    return {
      label: "SHOPEE",
      bgClass: "bg-[var(--channel-shopee)] text-white",
      iconBgClass: "bg-[var(--channel-shopee)] text-white",
    };
  }
  if (key === "tokopedia") {
    return {
      label: "TOKOPEDIA",
      bgClass: "bg-[var(--channel-tokopedia)] text-white",
      iconBgClass: "bg-[var(--channel-tokopedia)] text-white",
    };
  }
  return {
    label: key === "tiktok" ? "TIKTOK" : kanal.toUpperCase(),
    bgClass: "bg-[var(--channel-tiktok)] text-white",
    iconBgClass: "bg-[var(--channel-tiktok)] text-white",
  };
}

function ChannelSvg({ kanal, className }: { kanal: ChannelKey; className?: string }) {
  const key = kanal.toLowerCase();
  if (key === "shopee") {
    // Ikon tas belanja Shopee dengan huruf S
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={cn("h-3.5 w-3.5 shrink-0", className)}
      >
        <path
          d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="4"
          y="8"
          width="16"
          height="13"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M14.2 12.2c0-.9-.9-1.4-2.1-1.4-1.2 0-2 .6-2 1.4 0 1 1 1.3 2.1 1.6 1.2.3 2.1.7 2.1 1.7 0 1-.9 1.7-2.3 1.7-1.3 0-2.2-.6-2.3-1.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (key === "tiktok") {
    // Ikon notasi musik khas TikTok
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={cn("h-3.5 w-3.5 shrink-0", className)}
      >
        <path d="M16.6 5.8A4.8 4.8 0 0 1 15.2 3h-2.9v11.7a2.4 2.4 0 1 1-1.7-2.3V9.4a5.3 5.3 0 1 0 4.6 5.3V8.7a7.6 7.6 0 0 0 4.4 1.4V7.2a4.8 4.8 0 0 1-3-1.4Z" />
      </svg>
    );
  }

  // Tokopedia: ikon tas belanja dengan senyum/daun khas Tokopedia
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("h-3.5 w-3.5 shrink-0", className)}
    >
      <path
        d="M9 7.5C9 5.5 10.3 4 12 4s3 1.5 3 3.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="4"
        y="7.5"
        width="16"
        height="13"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="9.5" cy="13" r="1.4" fill="currentColor" />
      <circle cx="14.5" cy="13" r="1.4" fill="currentColor" />
      <path
        d="M10 16.5c.6.6 1.3.9 2 .9s1.4-.3 2-.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Kotak ikon mini berwarna khas kanal untuk chip filter Marketplace.
 */
export function ChannelIcon({ kanal }: { kanal: ChannelKey }) {
  const meta = getChannelMeta(kanal);
  return (
    <span
      className={cn(
        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded",
        meta.iconBgClass,
      )}
    >
      <ChannelSvg kanal={kanal} className="h-3.5 w-3.5" />
    </span>
  );
}

/**
 * Lencana kanal lengkap (warna khas + logo + label teks) untuk header kartu pesanan & halaman terkait.
 */
export function ChannelBadge({
  kanal,
  size = "sm",
}: {
  kanal: ChannelKey;
  size?: "sm" | "md";
}) {
  const meta = getChannelMeta(kanal);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded font-bold tracking-wide",
        size === "sm" ? "h-6 px-2 text-xs" : "h-8 rounded-full px-3.5 text-sm",
        meta.bgClass,
      )}
    >
      <ChannelSvg kanal={kanal} className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      <span>{meta.label}</span>
    </span>
  );
}
