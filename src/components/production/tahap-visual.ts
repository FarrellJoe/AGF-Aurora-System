import {
  Factory,
  Flame,
  Layers,
  PackageCheck,
  QrCode,
  Send,
  ShieldCheck,
  Truck,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { TahapBatch } from "@/modules/production/domain/batch";

/** Warna + ikon per tahap batch. Warna selalu disertai teks label (style guide: jangan warna saja). */
export const TAHAP_VISUAL: Record<
  TahapBatch,
  { icon: LucideIcon; tint: string; solid: string; pemilik: string }
> = {
  rajut: { icon: Layers, tint: "var(--agf-canvas)", solid: "var(--agf-ink-muted)", pemilik: "Operator rajut" },
  di_obras: { icon: Truck, tint: "var(--agf-warning-tint)", solid: "var(--agf-warning)", pemilik: "Pelaksana obras/makloon" },
  kembali_obras: { icon: PackageCheck, tint: "var(--agf-cta-tint)", solid: "var(--agf-cta)", pemilik: "Finishing" },
  qr_terbit: { icon: QrCode, tint: "var(--agf-accent-tint)", solid: "var(--agf-accent)", pemilik: "Finishing" },
  oven: { icon: Flame, tint: "var(--agf-error-tint)", solid: "var(--agf-error)", pemilik: "Finishing" },
  qc_selesai: { icon: ShieldCheck, tint: "var(--agf-cta-tint)", solid: "var(--agf-cta-hover)", pemilik: "QC Inspector" },
  dilepas: { icon: Send, tint: "var(--agf-success-tint)", solid: "var(--agf-success)", pemilik: "Finishing → Gudang AGF" },
  diterima_gudang: { icon: Warehouse, tint: "var(--agf-success-tint)", solid: "var(--agf-success)", pemilik: "Gudang AGF" },
};

export const ProduksiIcon = Factory;
