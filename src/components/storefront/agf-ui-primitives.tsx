"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { StoreCategory } from "@/modules/storefront/domain/catalog";

/**
 * Silky spring-smoothed top scroll progress bar in AGF Pixel Cyan (#0EA5E9).
 */
export function AgfScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-[71px] z-50 h-[2.5px] origin-left bg-[#0EA5E9]"
    />
  );
}

/**
 * Small decorative AGF pixel cluster (8px/12px) kept away from body copy per Style Guide.
 */
export function AgfPixelCluster({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid grid-cols-3 gap-1 ${className}`}
    >
      <span className="h-2 w-2 bg-[#0EA5E9]" />
      <span className="h-2 w-2 bg-[#C026D3]" />
      <span className="h-2 w-2 bg-transparent" />
      <span className="h-2 w-2 bg-transparent" />
      <span className="h-2 w-2 bg-[#33B27C]" />
      <span className="h-2 w-2 bg-[#E9B93F]" />
    </span>
  );
}

const CATEGORY_BADGE_MAP: Record<
  StoreCategory,
  { label: string; pixelColor: string }
> = {
  wudhu: { label: "WUDHU", pixelColor: "#C026D3" },
  polos: { label: "POLOS", pixelColor: "#0EA5E9" },
  bermotif: { label: "BERMOTIF", pixelColor: "#33B27C" },
};

/**
 * Product category badge per Style Guide Specimen 01 (■ WUDHU / ■ POLOS / ■ BERMOTIF).
 * Pixel square is decorative, always paired with readable text label.
 */
export function AgfCategoryBadge({
  category,
  className = "",
}: {
  category: StoreCategory;
  className?: string;
}) {
  const cfg = CATEGORY_BADGE_MAP[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white/95 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#111827] backdrop-blur-xs ${className}`}
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0"
        style={{ backgroundColor: cfg.pixelColor }}
      />
      <span>{cfg.label}</span>
    </span>
  );
}

/**
 * Word-by-word gentle reveal for Poppins Bold headlines.
 */
export function RevealHeading({
  text,
  as = "h2",
  className = "",
}: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const words = text.split(" ");
  const Tag = motion[as];

  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.25 }}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          className="mr-[0.24em] inline-block last:mr-0"
          variants={{
            hidden: { opacity: 0, y: 14 },
            visible: {
              opacity: 1,
              y: 0,
              transition: {
                duration: 0.45,
                delay: Math.min(idx * 0.045, 0.4),
                ease: [0.22, 1, 0.36, 1],
              },
            },
          }}
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
}

/**
 * Split-character roll-up text for navigation items.
 */
export function RollupNavText({ text }: { text: string }) {
  const chars = Array.from(text);
  return (
    <span className="sf-rollup-link">
      <span className="sf-rollup-row" aria-hidden="true">
        {chars.map((ch, idx) => (
          <span
            key={`t-${idx}`}
            className="sf-rollup-char"
            style={{ "--char-i": idx } as CSSProperties}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
      <span className="sf-rollup-row sf-rollup-row-bottom" aria-hidden="true">
        {chars.map((ch, idx) => (
          <span
            key={`b-${idx}`}
            className="sf-rollup-char"
            style={{ "--char-i": idx } as CSSProperties}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

/**
 * AGF Style Guide 48px Pill Button (Primary Deep Black #111827 or Secondary White #FFFFFF).
 * Visible #0EA5E9 cyan outline on keyboard focus.
 */
export function AgfPillButton({
  children,
  variant = "primary",
  type = "button",
  disabled = false,
  onClick,
  className = "",
  ariaLabel,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "cyan";
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  const variantClass =
    variant === "primary"
      ? "bg-[#111827] text-white hover:bg-[#1f2937] active:scale-[0.985]"
      : variant === "cyan"
        ? "bg-[#0EA5E9] text-white hover:bg-[#0284c7] active:scale-[0.985]"
        : "border border-[#E5E7EB] bg-white text-[#111827] hover:border-[#111827] hover:bg-[#F9FAFB] active:scale-[0.985]";

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] disabled:cursor-not-allowed disabled:opacity-45 ${variantClass} ${className}`}
    >
      {children}
    </button>
  );
}

export function AgfPillLink({
  href,
  children,
  variant = "primary",
  onClick,
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "cyan";
  onClick?: () => void;
  className?: string;
}) {
  const variantClass =
    variant === "primary"
      ? "bg-[#111827] text-white hover:bg-[#1f2937]"
      : variant === "cyan"
        ? "bg-[#0EA5E9] text-white hover:bg-[#0284c7]"
        : "border border-[#E5E7EB] bg-white text-[#111827] hover:border-[#111827] hover:bg-[#F9FAFB]";

  return (
    <Link
      href={href}
      onClick={onClick}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${variantClass} ${className}`}
    >
      {children}
    </Link>
  );
}

/**
 * AGF Style Guide Filter Chip: selected state ALWAYS pairs a checkmark with ink/cyan fill.
 */
export function AgfFilterChip({
  label,
  selected,
  onClick,
  accent = "ink",
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  accent?: "ink" | "cyan";
}) {
  const activeStyle =
    accent === "cyan"
      ? "border-[#0EA5E9] bg-[#0EA5E9] text-white"
      : "border-[#111827] bg-[#111827] text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
        selected
          ? activeStyle
          : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#111827] hover:text-[#111827]"
      }`}
    >
      {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </button>
  );
}
