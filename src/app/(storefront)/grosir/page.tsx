"use client";

import { ArrowLeft, CheckCircle2, FileText, Package, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  STORE_PRODUCTS,
  WHOLESALE_MOQ,
  WHOLESALE_STEP,
  WHOLESALE_TIERS,
  computeCustomQuoteEstimate,
  getWholesaleDiscount,
  validateWholesaleQty,
} from "@/modules/storefront/domain/catalog";
import {
  sfGetState,
  sfSetB2bProgress,
  sfSubscribe,
  sfToast,
} from "@/shared/demo/storefront-store";

type B2bView = "hub" | "grosir" | "custom" | "pesanan";
type B2bRole = "pelanggan" | "sales" | "produksi" | "finance";

const B2B_TIMELINE = [
  "Permintaan diterima",
  "Penawaran dikirim",
  "Penawaran disetujui",
  "DP 30% dikonfirmasi",
  "Rajut & obras Aurora",
  "Oven & QC batch QR",
  "Pelunasan 70%",
  "Pengiriman ekspedisi",
  "Diterima & selesai",
] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

export default function GrosirPage() {
  const [view, setView] = useState<B2bView>("hub");
  const [role, setRole] = useState<B2bRole>("pelanggan");
  const [b2bApproved, setB2bApproved] = useState(false);
  const [stageIdx, setStageIdx] = useState(2);

  // Grosir RFQ list
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({ A01: 24, A02: 60 });
  const [rfqList, setRfqList] = useState<Array<{ id: string; nama: string; qty: number; diskon: number; subtotal: number }>>([]);

  // Custom configurator
  const [customJenis, setCustomJenis] = useState<"polos" | "motif">("motif");
  const [customQty, setCustomQty] = useState<number>(120);
  const [customModel, setCustomModel] = useState<"Crew" | "Ankle" | "Wudhu">("Crew");
  const [customKemasan, setCustomKemasan] = useState<"bulk" | "individual">("individual");
  const [customKota, setCustomKota] = useState("Bandung");

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setB2bApproved(s.b2bApproved);
      setStageIdx(s.b2bStageIdx);
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  const customEst = computeCustomQuoteEstimate({
    jenis: customJenis,
    qty: customQty,
    kemasan: customKemasan,
  });

  function addToRfq(productId: string) {
    const prod = STORE_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return;
    const qty = qtyMap[productId] ?? WHOLESALE_MOQ;
    const check = validateWholesaleQty(qty);
    if (!check.ok) {
      sfToast(check.message ?? "Jumlah tidak valid.");
      return;
    }
    const diskon = getWholesaleDiscount(qty);
    const subtotal = Math.round(prod.harga * (1 - diskon / 100) * qty);
    setRfqList((prev) => [
      ...prev.filter((r) => r.id !== prod.id),
      { id: prod.id, nama: prod.nama, qty, diskon, subtotal },
    ]);
    sfToast(`${prod.nama} (${qty} psg, diskon ${diskon}%) masuk Daftar Permintaan.`);
  }

  return (
    <div>
      {/* Sticky B2B Sub-bar */}
      <div className="border-b border-[#e4e4e4] bg-[#f6f3ed]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.06em] text-[#111111] hover:text-[#bd3628]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Beranda
            </Link>
            <button
              type="button"
              onClick={() => setView("hub")}
              className="text-xs font-bold uppercase tracking-[0.06em] underline"
            >
              Hub B2B
            </button>
            <button
              type="button"
              onClick={() => setView("pesanan")}
              className="inline-flex h-9 items-center border border-[#111111] bg-white px-3 text-xs font-bold uppercase"
            >
              Pesanan saya (ORD-AGF-0012)
            </button>
            <span className="bg-[#f0b62b] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#111111]">
              MODE SIMULASI B2B
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold">
            <label htmlFor="b2b-role" className="text-[#66635d]">
              Peran demo:
            </label>
            <select
              id="b2b-role"
              value={role}
              onChange={(e) => setRole(e.target.value as B2bRole)}
              className="h-9 border border-[#111111] bg-white px-2.5 text-xs font-bold"
            >
              <option value="pelanggan">Pelanggan</option>
              <option value="sales">Sales</option>
              <option value="produksi">Produksi</option>
              <option value="finance">Finance</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-14">
        {/* VIEW 1: HUB */}
        {view === "hub" && (
          <div className="space-y-12">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                AGF FOR BUSINESS
              </p>
              <h1 className="mt-2 text-[48px] font-bold uppercase leading-[0.88] tracking-[-0.03em] sm:text-[64px] md:text-[80px]">
                PESAN KAOS KAKI UNTUK <em className="sf-serif-italic">bisnis atau timmu.</em>
              </h1>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <article className="flex flex-col justify-between border-2 border-[#111111] bg-white p-8">
                <div>
                  <span className="text-4xl font-bold text-[#bd3628]">01</span>
                  <h2 className="mt-2 text-4xl font-bold uppercase">BELANJA GROSIR</h2>
                  <p className="mt-3 text-sm text-[#66635d]">
                    Pilih artikel siap kirim dari katalog AGF dengan MOQ {WHOLESALE_MOQ} pasang
                    (kelipatan {WHOLESALE_STEP}) dan diskon bertingkat hingga 15%.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView("grosir")}
                  className="mt-8 inline-flex h-[50px] items-center justify-center bg-[#111111] px-6 text-sm font-bold uppercase tracking-[0.05em] text-white hover:bg-[#bd3628]"
                >
                  Buka katalog grosir
                </button>
              </article>

              <article className="flex flex-col justify-between border-2 border-[#111111] bg-white p-8">
                <div>
                  <span className="text-4xl font-bold text-[#bd3628]">02</span>
                  <h2 className="mt-2 text-4xl font-bold uppercase">BUAT PESANAN CUSTOM</h2>
                  <p className="mt-3 text-sm text-[#66635d]">
                    Konfigurasi motif logo tim/perusahaan, pilihan Crew/Ankle/Wudhu, kemasan
                    individual, dan lihat estimasi harga serta DP 30% seketika.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setView("custom")}
                  className="mt-8 inline-flex h-[50px] items-center justify-center bg-[#bd3628] px-6 text-sm font-bold uppercase tracking-[0.05em] text-white hover:opacity-90"
                >
                  Konfigurasi pesanan custom
                </button>
              </article>
            </div>

            {/* 6-step Alur Transparan */}
            <section className="border-t border-[#e4e4e4] pt-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                ALUR TRANSPARAN
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {["Permintaan", "Penawaran", "Persetujuan", "Produksi", "Pembayaran", "Pengiriman"].map(
                  (step, idx) => (
                    <div key={step} className="border border-[#e4e4e4] p-4">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#111111] text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <p className="mt-3 text-sm font-bold uppercase text-[#111111]">{step}</p>
                    </div>
                  ),
                )}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: BELANJA GROSIR */}
        {view === "grosir" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                  01 · BELANJA GROSIR
                </p>
                <h1 className="mt-1 text-4xl font-bold uppercase">KATALOG GROSIR (MOQ 24 PASANG)</h1>
              </div>

              <div className="grid grid-cols-2 gap-2 border border-[#e4e4e4] bg-[#f6f3ed] p-4 sm:grid-cols-4">
                {WHOLESALE_TIERS.map((t) => (
                  <div key={t.label} className="text-xs">
                    <p className="font-bold text-[#111111]">{t.label}</p>
                    <p className="text-[#bd3628] font-bold">Diskon {t.diskonPersen}%</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {STORE_PRODUCTS.slice(0, 8).map((prod) => {
                  const qty = qtyMap[prod.id] ?? WHOLESALE_MOQ;
                  const disc = getWholesaleDiscount(qty);
                  return (
                    <article key={prod.id} className="border border-[#e4e4e4] p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                        {prod.id} · {prod.sku}
                      </p>
                      <h2 className="mt-1 text-xl font-bold uppercase">{prod.nama}</h2>
                      <p className="text-sm text-[#66635d]">
                        Satuan {formatRp(prod.harga)} · Diskon {disc}%
                      </p>
                      <div className="mt-4 flex items-center gap-2">
                        <input
                          type="number"
                          min={WHOLESALE_MOQ}
                          step={WHOLESALE_STEP}
                          value={qty}
                          aria-label={`Jumlah grosir ${prod.nama}`}
                          onChange={(e) =>
                            setQtyMap((prev) => ({ ...prev, [prod.id]: Number(e.target.value) }))
                          }
                          className="h-11 w-24 border border-[#111111] px-3 text-sm font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => addToRfq(prod.id)}
                          className="inline-flex h-11 flex-1 items-center justify-center gap-1 bg-[#111111] px-3 text-xs font-bold uppercase text-white hover:bg-[#bd3628]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Tambah RFQ
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-24 bg-[#111111] p-6 text-white">
                <h2 className="text-2xl font-bold uppercase">DAFTAR PERMINTAAN</h2>
                {rfqList.length === 0 ? (
                  <p className="mt-4 text-sm text-white/70">
                    Belum ada SKU dipilih. Tambahkan minimal 1 artikel (MOQ 24 pasang).
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-white/15 text-sm">
                    {rfqList.map((r) => (
                      <li key={r.id} className="flex justify-between py-2.5">
                        <span>
                          {r.nama} ({r.qty} psg · -{r.diskon}%)
                        </span>
                        <strong>{formatRp(r.subtotal)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-5 border-t border-white/20 pt-4 flex justify-between text-base font-bold">
                  <span>Estimasi Total</span>
                  <span>{formatRp(rfqList.reduce((a, b) => a + b.subtotal, 0))}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sfToast("Permintaan penawaran grosir (RFQ) dikirim ke tim Sales AGF.");
                    setView("pesanan");
                  }}
                  className="mt-5 inline-flex h-[50px] w-full items-center justify-center bg-[#bd3628] px-4 text-sm font-bold uppercase text-white"
                >
                  Ajukan Penawaran (RFQ)
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* VIEW 3: PESANAN CUSTOM */}
        {view === "custom" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                  02 · PESANAN CUSTOM
                </p>
                <h1 className="mt-1 text-4xl font-bold uppercase">
                  BANGUN SPESIFIKASI, LIHAT <em className="sf-serif-italic">estimasinya.</em>
                </h1>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(["polos", "motif"] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setCustomJenis(j)}
                    className="h-14 border-2 border-[#111111] text-sm font-bold uppercase"
                    style={{
                      backgroundColor: customJenis === j ? "#111111" : "#ffffff",
                      color: customJenis === j ? "#ffffff" : "#111111",
                    }}
                  >
                    Custom {j}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-qty" className="mb-1 block text-xs font-bold uppercase">
                    Jumlah (pasang, MOQ 24)
                  </label>
                  <input
                    id="c-qty"
                    type="number"
                    min={24}
                    step={12}
                    value={customQty}
                    onChange={(e) => setCustomQty(Number(e.target.value))}
                    className="h-12 w-full border border-[#111111] px-3 text-sm font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="c-model" className="mb-1 block text-xs font-bold uppercase">
                    Model kaos kaki
                  </label>
                  <select
                    id="c-model"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value as "Crew" | "Ankle" | "Wudhu")}
                    className="h-12 w-full border border-[#111111] bg-white px-3 text-sm font-bold"
                  >
                    <option value="Crew">Crew</option>
                    <option value="Ankle">Ankle</option>
                    <option value="Wudhu">Wudhu</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-pack" className="mb-1 block text-xs font-bold uppercase">
                    Kemasan
                  </label>
                  <select
                    id="c-pack"
                    value={customKemasan}
                    onChange={(e) => setCustomKemasan(e.target.value as "bulk" | "individual")}
                    className="h-12 w-full border border-[#111111] bg-white px-3 text-sm font-bold"
                  >
                    <option value="individual">Individual (+Rp1.500/pasang)</option>
                    <option value="bulk">Bulk / Karung (Rp0)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="c-kota" className="mb-1 block text-xs font-bold uppercase">
                    Kota pengiriman
                  </label>
                  <input
                    id="c-kota"
                    value={customKota}
                    onChange={(e) => setCustomKota(e.target.value)}
                    className="h-12 w-full border border-[#111111] px-3 text-sm"
                  />
                </div>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="bg-[#111111] p-6 text-white">
                <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-white/60">
                  03 · ESTIMASI LIVE
                </p>
                <p className="mt-2 text-4xl font-bold">{formatRp(customEst.totalEstimasi)}</p>
                <dl className="mt-4 space-y-2 border-t border-white/15 pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-white/70">Spesifikasi</dt>
                    <dd className="font-bold">
                      {customQty} psg · Custom {customJenis} ({customModel})
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Harga / pasang</dt>
                    <dd className="font-bold">{formatRp(customEst.hargaPerPasang)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Kemasan / pasang</dt>
                    <dd className="font-bold">{formatRp(customEst.biayaKemasanPerPasang)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Estimasi DP 30%</dt>
                    <dd className="font-bold text-[#f0b62b]">{formatRp(customEst.dp30Persen)}</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  onClick={() => {
                    sfToast("Spesifikasi custom disimpan. Melanjutkan ke pelacakan ORD-AGF-0012.");
                    setView("pesanan");
                  }}
                  className="mt-6 inline-flex h-[50px] w-full items-center justify-center bg-[#bd3628] px-5 text-sm font-bold uppercase text-white"
                >
                  Simpan &amp; konsultasi via WhatsApp
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* VIEW 4: PESANAN SAYA & 9-STAGE TRACKER */}
        {view === "pesanan" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4e4e4] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                  {b2bApproved ? "ORD-AGF-0012 · AKTIF" : "RFQ-AGF-0012 · Q-0012 REV. 1"}
                </p>
                <h1 className="mt-1 text-4xl font-bold uppercase">
                  120 PASANG CUSTOM MOTIF (RP3.000.000)
                </h1>
              </div>

              {!b2bApproved ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sfSetB2bProgress(true, 3);
                      sfToast("Penawaran disetujui! Order ORD-AGF-0012 aktif menunggu DP 30%.");
                    }}
                    className="inline-flex h-12 items-center bg-[#bd3628] px-5 text-sm font-bold uppercase text-white"
                  >
                    Setujui penawaran
                  </button>
                </div>
              ) : (
                <div className="bg-[#bd3628] px-4 py-2.5 text-xs font-bold uppercase text-white">
                  Perlu dibayar sekarang: DP 30% Rp900.000
                </div>
              )}
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h2 className="text-xl font-bold uppercase">PROGRES PESANAN (9 TAHAP)</h2>
                <ol className="mt-4 space-y-3">
                  {B2B_TIMELINE.map((label, idx) => {
                    const done = idx <= stageIdx;
                    return (
                      <li key={label} className="flex items-center gap-3 border border-[#e4e4e4] p-3">
                        <span
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                          style={{
                            backgroundColor: done ? "#1d9567" : "#f6f3ed",
                            color: done ? "#ffffff" : "#66635d",
                          }}
                        >
                          {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                        </span>
                        <span className="text-sm font-bold text-[#111111]">{label}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <aside className="space-y-4 lg:col-span-4">
                <div className="border border-[#111111] bg-[#f6f3ed] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#66635d]">
                    AKSI PERAN DEMO ({role.toUpperCase()})
                  </p>
                  <p className="mt-2 text-sm text-[#111111]">
                    Simulasikan perpindahan tahap sesuai peran yang dipilih di bar atas.
                  </p>
                  <button
                    type="button"
                    disabled={stageIdx >= B2B_TIMELINE.length - 1}
                    onClick={() => {
                      const next = Math.min(B2B_TIMELINE.length - 1, stageIdx + 1);
                      sfSetB2bProgress(true, next);
                      sfToast(`Tahap maju ke: ${B2B_TIMELINE[next]}`);
                    }}
                    className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 bg-[#111111] px-4 text-xs font-bold uppercase text-white hover:bg-[#bd3628] disabled:opacity-40"
                  >
                    <Package className="h-4 w-4" />
                    Majukan ke tahap berikutnya
                  </button>
                </div>

                <div className="border border-[#e4e4e4] p-5 text-sm">
                  <p className="flex items-center gap-2 font-bold uppercase">
                    <FileText className="h-4 w-4" />
                    Dokumen B2B
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#66635d]">
                    <li>• Penawaran Q-0012 Rev. 1 (PDF Simulasi)</li>
                    <li>• Invoice DP 30% — Rp900.000</li>
                    <li>• Bukti serah batch QR Aurora</li>
                  </ul>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
