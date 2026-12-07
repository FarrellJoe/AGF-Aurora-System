import Link from "next/link";

export default function StorefrontPlaceholderPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-4 py-14">
      <div className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
        <p className="text-sm font-bold text-[var(--agf-ink)]">A Good Foot (AGF)</p>
        <h1 className="mt-2 text-4xl font-semibold text-[var(--agf-ink)]">
          Good steps. Great systems.
        </h1>
        <p className="mt-4 text-base text-[var(--agf-ink)]">
          Area storefront eksternal disiapkan di grup rute ini. Untuk mengelola pesanan
          omnichannel, buka ruang kerja internal staf.
        </p>
        <div className="mt-6">
          <Link
            href="/staf/pesanan"
            className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            Buka ruang kerja staf
          </Link>
        </div>
      </div>
    </main>
  );
}
