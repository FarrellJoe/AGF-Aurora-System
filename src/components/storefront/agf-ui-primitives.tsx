"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { StoreCategory } from "@/modules/storefront/domain/catalog";

export const AGF_LUXURY_EASE = [0.22, 0.8, 0.2, 1] as const;

/**
 * Silky spring-smoothed top scroll progress bar in AGF Pixel Cyan (#0EA5E9).
 */
export function AgfScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-[71px] z-50 h-[2px] origin-left bg-gradient-to-r from-[#0EA5E9] via-[#0EA5E9] to-[#C026D3]"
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
      className={`sf-mono inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase text-[#111827] backdrop-blur-xs ${className}`}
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
 * Masked upward word-by-word reveal for Poppins display headlines (luxury decelerated settle).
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
      viewport={{ once: true, amount: 0.2 }}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="mr-[0.24em] inline-block overflow-hidden align-bottom last:mr-0"
        >
          <motion.span
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: "105%" },
              visible: {
                opacity: 1,
                y: "0%",
                transition: {
                  duration: 0.72,
                  delay: Math.min(idx * 0.045, 0.36),
                  ease: AGF_LUXURY_EASE,
                },
              },
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/**
 * Asymmetrical 2-column architectural section header (Display headline left, editorial lead right).
 */
export function AgfEditorialHeader({
  indexCode,
  title,
  lead,
  accentColor = "#0EA5E9",
  dark = false,
  action,
}: {
  indexCode: string;
  title: string;
  lead?: string;
  accentColor?: string;
  dark?: boolean;
  action?: ReactNode;
}) {
  return (
    <div
      className={`grid items-end gap-6 border-b pb-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-12 ${
        dark ? "border-white/14" : "border-[#111827]/12"
      }`}
    >
      <div>
        <div className="flex items-center gap-2.5">
          <span
            className="h-2.5 w-2.5 shrink-0"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
          <p
            className={`sf-mono text-[11px] font-medium uppercase ${
              dark ? "text-white/65" : "text-[#6B7280]"
            }`}
          >
            {indexCode}
          </p>
        </div>
        <RevealHeading
          as="h2"
          text={title}
          className={`mt-2.5 text-3xl font-bold sm:text-4xl md:text-[44px] md:leading-[1.08] ${
            dark ? "text-white" : "text-[#111827]"
          }`}
        />
      </div>

      <div className="flex flex-col items-start justify-between gap-4 lg:items-end">
        {lead && (
          <p
            className={`max-w-md text-sm leading-relaxed lg:text-right ${
              dark ? "text-white/72" : "text-[#4B5563]"
            }`}
          >
            {lead}
          </p>
        )}
        {action && <div className="flex flex-wrap items-center gap-3">{action}</div>}
      </div>
    </div>
  );
}

/**
 * Concentric SVG Atelier Orbital Measurement Ring placed behind 3D sock stages.
 * Rotates smoothly with decelerated luxury easing when hovered or when active index changes.
 */
export function AgfOrbitalDial({
  activeStep = 0,
  size = 320,
  tone = "light",
  className = "",
}: {
  activeStep?: number;
  size?: number;
  tone?: "light" | "dark";
  className?: string;
}) {
  const strokeMain = tone === "dark" ? "rgba(255,255,255,0.16)" : "rgba(17,24,39,0.11)";
  const strokeDash = tone === "dark" ? "rgba(14,165,233,0.38)" : "rgba(14,165,233,0.32)";

  return (
    <motion.svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 320 320"
      fill="none"
      animate={{ rotate: activeStep * 28 }}
      transition={{ duration: 0.95, ease: AGF_LUXURY_EASE }}
      className={`sf-orbital-ring pointer-events-none select-none ${className}`}
    >
      {/* Outer solid hairline */}
      <circle cx="160" cy="160" r="148" stroke={strokeMain} strokeWidth="1" />
      {/* Mid dashed orbital track */}
      <circle
        cx="160"
        cy="160"
        r="128"
        stroke={strokeDash}
        strokeWidth="1"
        strokeDasharray="3 7"
      />
      {/* Inner calibration ring */}
      <circle cx="160" cy="160" r="96" stroke={strokeMain} strokeWidth="0.75" />
      {/* Cardinal precision ticks */}
      <line x1="160" y1="6" x2="160" y2="20" stroke="#0EA5E9" strokeWidth="1.5" />
      <line x1="160" y1="300" x2="160" y2="314" stroke="#0EA5E9" strokeWidth="1.5" />
      <line x1="6" y1="160" x2="20" y2="160" stroke="#C026D3" strokeWidth="1.5" />
      <line x1="300" y1="160" x2="314" y2="160" stroke="#C026D3" strokeWidth="1.5" />
      {/* Micro pixel nodes */}
      <rect x="262" y="54" width="4" height="4" fill="#0EA5E9" />
      <rect x="54" y="262" width="4" height="4" fill="#C026D3" />
    </motion.svg>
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
 * Visible #0EA5E9 cyan outline on keyboard focus + subtle luxury tactile lift on hover.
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
  variant?: "primary" | "secondary" | "cyan" | "ghost-dark";
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  const variantClass =
    variant === "primary"
      ? "bg-[#111827] text-white hover:-translate-y-0.5 hover:bg-[#1f2937] hover:shadow-[0_12px_24px_-12px_rgba(17,24,39,0.55)] active:translate-y-0 active:scale-[0.985]"
      : variant === "cyan"
        ? "bg-[#0EA5E9] text-white hover:-translate-y-0.5 hover:bg-[#0369A1] hover:shadow-[0_12px_24px_-12px_rgba(14,165,233,0.55)] active:translate-y-0 active:scale-[0.985]"
        : variant === "ghost-dark"
          ? "border border-white/25 bg-white/5 text-white hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/12 active:translate-y-0 active:scale-[0.985]"
          : "border border-[#E5E7EB] bg-white text-[#111827] hover:-translate-y-0.5 hover:border-[#111827] hover:bg-[#F9FAFB] hover:shadow-[0_10px_22px_-14px_rgba(17,24,39,0.28)] active:translate-y-0 active:scale-[0.985]";

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`group/btn inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 ${variantClass} ${className}`}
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
  variant?: "primary" | "secondary" | "cyan" | "ghost-dark";
  onClick?: () => void;
  className?: string;
}) {
  const variantClass =
    variant === "primary"
      ? "bg-[#111827] text-white hover:-translate-y-0.5 hover:bg-[#1f2937] hover:shadow-[0_12px_24px_-12px_rgba(17,24,39,0.55)]"
      : variant === "cyan"
        ? "bg-[#0EA5E9] text-white hover:-translate-y-0.5 hover:bg-[#0369A1] hover:shadow-[0_12px_24px_-12px_rgba(14,165,233,0.55)]"
        : variant === "ghost-dark"
          ? "border border-white/25 bg-white/5 text-white hover:-translate-y-0.5 hover:border-white/60 hover:bg-white/12"
          : "border border-[#E5E7EB] bg-white text-[#111827] hover:-translate-y-0.5 hover:border-[#111827] hover:bg-[#F9FAFB] hover:shadow-[0_10px_22px_-14px_rgba(17,24,39,0.28)]";

  return (
    <Link
      href={href}
      onClick={onClick}
      className={`group/btn inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${variantClass} ${className}`}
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
      ? "border-[#0EA5E9] bg-[#0EA5E9] text-white shadow-[0_6px_16px_-8px_rgba(14,165,233,0.6)]"
      : "border-[#111827] bg-[#111827] text-white shadow-[0_6px_16px_-8px_rgba(17,24,39,0.5)]";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0EA5E9] ${
        selected
          ? activeStyle
          : "border-[#E5E7EB] bg-white text-[#374151] hover:-translate-y-0.5 hover:border-[#111827] hover:text-[#111827]"
      }`}
    >
      {selected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </button>
  );
}
