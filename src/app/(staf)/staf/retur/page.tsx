import { RotateCcw } from "lucide-react";

export default function ReturRingkasPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink)]">E-Commerce / Retur</p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">Retur ringkas</h1>
        <p className="mt-1 text-base text-[var(--agf-ink)]">
          Daftar tiket retur dari kanal simulasi (UC-19A). Pemeriksaan fisik barang dan
          refund dikelola pada modul Retur & Keuangan.
        </p>
      </div>

      <section className="flex flex-col items-center gap-3 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 py-14 text-center">
        <RotateCcw className="h-10 w-10 text-[var(--agf-ink)]" aria-hidden="true" />
        <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
          Belum ada tiket retur terbuka
        </h2>
        <p className="max-w-md text-base text-[var(--agf-ink)]">
          Tiket retur akan muncul otomatis saat skenario retur diajukan pada pesanan
          berstatus Dikirim.
        </p>
      </section>
    </div>
  );
}
