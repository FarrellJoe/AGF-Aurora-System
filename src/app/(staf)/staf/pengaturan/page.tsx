import { Settings } from "lucide-react";

export default function PengaturanOmnichannelPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink)]">E-Commerce / Pengaturan</p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
          Pengaturan omnichannel
        </h1>
        <p className="mt-1 text-base text-[var(--agf-ink)]">
          SLA batas kirim default, pemetaan status kanal, dan konfigurasi toko aktif.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <div className="flex items-center gap-2">
            <Settings className="h-6 w-6 text-[var(--agf-ink)]" aria-hidden="true" />
            <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
              SLA batas kirim default (FR-6.2)
            </h2>
          </div>
          <dl className="mt-4 flex flex-col gap-3 text-base">
            <div className="flex justify-between border-b border-[var(--agf-border)] pb-2">
              <dt>Ekspedisi reguler</dt>
              <dd className="font-bold">2 hari kerja</dd>
            </div>
            <div className="flex justify-between border-b border-[var(--agf-border)] pb-2">
              <dt>Instant & Sameday</dt>
              <dd className="font-bold">1 hari kerja</dd>
            </div>
            <div className="flex justify-between">
              <dt>Peringatan mendekati batas</dt>
              <dd className="font-bold">&lt; 4 jam</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6">
          <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
            Keamanan & retensi (v1.0)
          </h2>
          <dl className="mt-4 flex flex-col gap-3 text-base">
            <div className="flex justify-between border-b border-[var(--agf-border)] pb-2">
              <dt>Enkripsi penerima</dt>
              <dd className="font-bold">AES-256-GCM (key_id aktif)</dd>
            </div>
            <div className="flex justify-between border-b border-[var(--agf-border)] pb-2">
              <dt>Retensi payload mentah</dt>
              <dd className="font-bold">90 hari</dd>
            </div>
            <div className="flex justify-between">
              <dt>Masa berlaku access token</dt>
              <dd className="font-bold">15 menit (refresh rotasi 7 hari)</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
