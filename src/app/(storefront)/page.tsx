import { ArrowRight, CheckCircle2, QrCode, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";

export default function StorefrontHomePage() {
  return (
    <div className="min-h-screen bg-[var(--agf-canvas)] text-[var(--agf-ink)]">
      <header className="border-b border-[var(--agf-border)] bg-[var(--agf-surface)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--agf-ink)] text-sm font-bold tracking-wider text-[var(--agf-surface)]">
              AGF
            </span>
            <span className="text-base font-bold text-[var(--agf-ink)]">A Good Foot</span>
          </div>
          <Link
            href="/staf/pesanan"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <span>Ruang kerja staf</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-14 md:px-6">
        <section className="grid grid-cols-1 gap-8 rounded-2xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 shadow-xs lg:grid-cols-12 lg:items-center lg:p-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <span className="inline-flex h-9 w-fit items-center rounded-full bg-[var(--agf-cta-tint)] px-4 text-sm font-bold text-[var(--agf-ink)]">
              Modul Omnichannel Pesanan · Mode Simulasi v1.0
            </span>
            <h1 className="text-4xl font-semibold text-[var(--agf-ink)] md:text-5xl">
              Good steps. Great systems.
            </h1>
            <p className="max-w-xl text-lg text-[var(--agf-ink-muted)]">
              Satu layar terpadu untuk menarik, memetakan SKU, mengatur pengiriman, hingga
              memindai QR resi pesanan Shopee, TikTok Shop, dan Tokopedia tanpa input ulang.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/staf/pesanan"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
              >
                <span>Buka daftar pesanan</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                href="/staf/simulator"
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
              >
                <span>Buka simulator kanal</span>
              </Link>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--agf-ink)] p-8 text-[var(--agf-surface)] lg:col-span-5">
            <p className="text-sm font-bold uppercase tracking-wider text-[var(--agf-cta)]">
              A Good Foot · AGF
            </p>
            <p className="mt-3 font-[var(--font-heading)] text-3xl font-semibold leading-tight">
              Langkah kecil.
              <br />
              Rasa nyaman besar.
            </p>
            <div className="mt-6 flex gap-2">
              <span className="h-2.5 w-10 rounded-full bg-[var(--agf-cta)]" />
              <span className="h-2.5 w-6 rounded-full bg-[var(--agf-success)]" />
              <span className="h-2.5 w-4 rounded-full bg-[var(--agf-warning)]" />
              <span className="h-2.5 w-4 rounded-full bg-[var(--agf-accent)]" />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <CheckCircle2 className="h-6 w-6 text-[var(--agf-success)]" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-semibold text-[var(--agf-ink)]">
              3 kanal dalam 1 daftar
            </h2>
            <p className="mt-2 text-base text-[var(--agf-ink-muted)]">
              Shopee, TikTok Shop, dan Tokopedia ternormalisasi dengan deduplikasi
              otomatis dan antrean tinjauan SKU.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <QrCode className="h-6 w-6 text-[var(--agf-cta)]" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-semibold text-[var(--agf-ink)]">
              Scan QR resi satu tangan
            </h2>
            <p className="mt-2 text-base text-[var(--agf-ink-muted)]">
              Cetak label QR resi dan pindai lewat kamera HP secara idempoten dengan
              penolakan otomatis QR batch produksi.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
            <ShieldCheck className="h-6 w-6 text-[var(--agf-accent)]" aria-hidden="true" />
            <h2 className="mt-3 text-xl font-semibold text-[var(--agf-ink)]">
              Enkripsi & audit penuh
            </h2>
            <p className="mt-2 text-base text-[var(--agf-ink-muted)]">
              Data penerima terenkripsi AES-256-GCM, ter-mask secara default, dan setiap
              pembukaan data dicatat di log audit.
            </p>
          </div>
        </section>

        <div className="flex items-center justify-between border-t border-[var(--agf-border)] pt-6 text-sm text-[var(--agf-ink-muted)]">
          <span>A Good Foot (AGF) · Design System v1.0</span>
          <Link
            href="/staf/lacak"
            className="inline-flex items-center gap-1.5 font-bold text-[var(--agf-ink)] hover:underline"
          >
            <Truck className="h-4 w-4" aria-hidden="true" />
            <span>Lacak paket</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
