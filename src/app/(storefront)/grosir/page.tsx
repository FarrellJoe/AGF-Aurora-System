"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Factory,
  FileText,
  MessageSquare,
  Minus,
  Package,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Truck,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AgfB2bDocumentModal,
  type B2bDocType,
} from "@/components/storefront/agf-b2b-document-modal";
import {
  AgfCategoryBadge,
  AgfFilterChip,
  AgfPillButton,
  AgfPixelCluster,
} from "@/components/storefront/agf-ui-primitives";
import { SockVisual } from "@/components/storefront/sock-visual";
import {
  computeCustomQuoteEstimate,
  getWholesaleDiscount,
  STORE_PRODUCTS,
  validateWholesaleQty,
  WHOLESALE_MOQ,
  WHOLESALE_STEP,
  WHOLESALE_TIERS,
} from "@/modules/storefront/domain/catalog";
import {
  sfCreateB2bOrder,
  sfGetState,
  sfSubscribe,
  sfToast,
  sfUpdateB2bOrder,
  type B2bOrder,
} from "@/shared/demo/storefront-store";

type B2bView = "hub" | "grosir" | "custom" | "pesanan";
type DocPreviewType = B2bDocType | null;

const B2B_TIMELINE = [
  {
    label: "Permintaan diterima",
    actor: "Anda · Pelanggan",
    desc: "Permintaan grosir atau spesifikasi custom Anda sudah masuk ke tim Sales AGF.",
  },
  {
    label: "Penawaran resmi dikirim",
    actor: "Internal · Sales AGF",
    desc: "Sales AGF menerbitkan dokumen penawaran (Quotation), harga final, dan estimasi waktu.",
  },
  {
    label: "Penawaran disetujui",
    actor: "Anda · Pelanggan",
    desc: "Anda menyetujui penawaran untuk mengunci harga dan membuka tagihan DP 30%.",
  },
  {
    label: "Pembayaran & verifikasi DP 30%",
    actor: "Anda & Finance AGF",
    desc: "Anda mentransfer DP 30% dan mengirim konfirmasi; Finance AGF memverifikasi dana masuk.",
  },
  {
    label: "Rajut & obras Aurora",
    actor: "Internal · Pabrik Aurora",
    desc: "Proses produksi internal di Pabrik Aurora Cimahi (tidak memerlukan tindakan Anda).",
  },
  {
    label: "Oven & QC batch QR",
    actor: "Internal · Pabrik Aurora",
    desc: "Pembentukan panas, pengecekan kualitas, dan pencatatan kode batch QR (AGF-BCH) oleh tim QC.",
  },
  {
    label: "Pelunasan 70%",
    actor: "Anda · Pelanggan",
    desc: "Setelah hasil QC dinyatakan lolos oleh internal, tagihan sisa 70% terbit untuk Anda selesaikan.",
  },
  {
    label: "Pengiriman ekspedisi / kargo",
    actor: "Internal · Gudang & Kurir",
    desc: "Gudang AGF menyerahkan paket ke ekspedisi/kargo beserta surat jalan dan nomor resi.",
  },
  {
    label: "Diterima & selesai",
    actor: "Anda · Pelanggan",
    desc: "Anda memeriksa jumlah & kondisi barang saat kiriman tiba lalu mengonfirmasi penerimaan.",
  },
] as const;

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(n)}`;
}

const inputCls =
  "h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none";

export default function GrosirPage() {
  const [view, setView] = useState<B2bView>("hub");
  const [trail, setTrail] = useState<B2bView[]>([]);
  const [b2bOrders, setB2bOrders] = useState<B2bOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("ORD-AGF-0012");
  const [trackQuery, setTrackQuery] = useState("");
  const [docPreview, setDocPreview] = useState<DocPreviewType>(null);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
  const [dpSenderName, setDpSenderName] = useState("");
  const [finalSenderName, setFinalSenderName] = useState("");

  // Shared PIC / Company info (auto-filled from customer profile if logged in)
  const [perusahaan, setPerusahaan] = useState("PT Karya Kreatif Nusantara");
  const [picNama, setPicNama] = useState("Alya Pratama");
  const [picHp, setPicHp] = useState("0812-3456-7890");
  const [picEmail, setPicEmail] = useState("alya.pratama@gmail.com");
  const [kota, setKota] = useState("Bandung");

  // Grosir RFQ list
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({ A01: 24, A02: 60 });
  const [rfqList, setRfqList] = useState<
    Array<{ id: string; nama: string; qty: number; diskon: number; subtotal: number }>
  >([]);

  // Custom configurator
  const [customJenis, setCustomJenis] = useState<"polos" | "motif">("motif");
  const [customQty, setCustomQty] = useState<number>(120);
  const [customModel, setCustomModel] = useState<"Crew" | "Ankle" | "Wudhu">("Crew");
  const [customKemasan, setCustomKemasan] = useState<"bulk" | "individual">("individual");
  const [customWarna, setCustomWarna] = useState("Navy dasar + logo putih di samping betis");
  const [customCatatan, setCustomCatatan] = useState("");
  const [customFileName, setCustomFileName] = useState<string>("");

  function navigate(next: B2bView) {
    if (next === view) return;
    setTrail(next === "hub" ? [] : [...trail, view]);
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    const sync = () => {
      const s = sfGetState();
      setB2bOrders(s.b2bOrders);
      if (s.profile) {
        setPicNama(s.profile.nama);
        setPicHp(s.profile.telepon);
        setPicEmail(s.profile.email);
        setKota(s.profile.kota);
      }
    };
    sync();
    return sfSubscribe(sync);
  }, []);

  const activeOrder = useMemo(
    () => b2bOrders.find((o) => o.id === selectedOrderId) ?? b2bOrders[0] ?? null,
    [b2bOrders, selectedOrderId],
  );

  const customEst = computeCustomQuoteEstimate({
    jenis: customJenis,
    qty: customQty,
    kemasan: customKemasan,
  });

  function addToRfq(productId: string, amount?: number) {
    const prod = STORE_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return;
    const qty = amount ?? qtyMap[productId] ?? WHOLESALE_MOQ;
    const check = validateWholesaleQty(qty);
    if (!check.ok) {
      sfToast(check.message ?? "Jumlah tidak valid.");
      return;
    }
    const diskon = getWholesaleDiscount(qty);
    const subtotal = Math.round(prod.harga * (1 - diskon / 100) * qty);
    setQtyMap((prev) => ({ ...prev, [productId]: qty }));
    const item = { id: prod.id, nama: prod.nama, qty, diskon, subtotal };
    setRfqList((prev) =>
      prev.some((r) => r.id === prod.id)
        ? prev.map((r) => (r.id === prod.id ? item : r))
        : [...prev, item],
    );
    sfToast(`${prod.nama} (${qty} psg, diskon ${diskon}%) masuk Daftar Permintaan.`);
  }

  function handleSearchOrder() {
    const q = trackQuery.trim().toLowerCase();
    if (!q) {
      navigate("pesanan");
      return;
    }
    const match = b2bOrders.find(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.quotationNo.toLowerCase().includes(q) ||
        o.perusahaan.toLowerCase().includes(q),
    );
    if (match) {
      setSelectedOrderId(match.id);
      navigate("pesanan");
      sfToast(`Menampilkan status pesanan ${match.id}.`);
    } else {
      sfToast(`Nomor "${trackQuery}" belum ditemukan. Coba ORD-AGF-0012.`);
    }
  }

  function copyVa(code: string, label: string) {
    void navigator.clipboard?.writeText(code.replace(/\s+/g, ""));
    sfToast(`${label} berhasil disalin.`);
  }

  return (
    <div className="sf-atelier-grain bg-[#F9FAFB] pb-20">
      {/* Persistent B2B Sub-Navigation Bar */}
      <div className="sticky top-[72px] z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {view === "hub" ? (
              <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-transparent px-2 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Beranda</span>
              </Link>
            ) : (
              <button
                type="button"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm font-semibold text-[#111827] hover:border-[#111827]"
                onClick={() => {
                  setView(trail.at(-1) ?? "hub");
                  setTrail(trail.slice(0, -1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali</span>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "hub", label: "Ringkasan & Alur" },
                  { id: "grosir", label: "Belanja Grosir" },
                  { id: "custom", label: "Pesanan Custom" },
                  { id: "pesanan", label: `Lacak Status (${b2bOrders.length})` },
                ] as const
              ).map((tab) => {
                const active = view === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => navigate(tab.id)}
                    className={`inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#111827]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <AgfPixelCluster className="hidden sm:inline-grid" />
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-4 pt-10 md:px-8 md:pt-12">
        {/* ================= VIEW 1: HUB (RINGKASAN & ALUR TRANSPARAN) ================= */}
        {view === "hub" && (
          <div className="space-y-12">
            {/* Editorial Header + Quick Track Input */}
            <div className="grid items-end gap-6 border-b border-[#111827]/12 pb-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 bg-[#C026D3]" aria-hidden="true" />
                  <p className="sf-mono text-[11px] font-semibold uppercase text-[#6B7280]">
                    AGF for Business · Pabrik Aurora Cimahi
                  </p>
                </div>
                <h1 className="mt-2.5 text-3xl font-bold text-[#111827] sm:text-5xl">
                  Pesan kaos kaki grosir atau custom berlogo dengan alur transparan.
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4B5563]">
                  Dirancang untuk perusahaan, komunitas, reseller, dan panitia acara. Mulai dari
                  permintaan penawaran, pembayaran DP 30%, pemantauan produksi QR Batch di pabrik
                  Aurora, hingga pengiriman kargo — seluruh statusnya dapat dipantau langsung di sini.
                </p>
              </div>

              {/* Quick Track B2B Order Box */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xs lg:col-span-5">
                <p className="text-xs font-bold text-[#111827]">
                  Sudah punya Nomor RFQ / Pesanan B2B?
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Masukkan nomor referensi (contoh: <strong>ORD-AGF-0012</strong>) untuk cek
                  status penawaran, DP, atau progres pabrik.
                </p>
                <div className="mt-3 flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                    <input
                      type="text"
                      value={trackQuery}
                      onChange={(e) => setTrackQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSearchOrder();
                      }}
                      placeholder="ORD-AGF-0012 atau RFQ-AGF-..."
                      aria-label="Cari nomor pesanan B2B"
                      className="h-11 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-3 text-xs font-semibold text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchOrder}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#0EA5E9] px-4 text-xs font-semibold text-white hover:bg-[#0369A1]"
                  >
                    Cek Status
                  </button>
                </div>
              </div>
            </div>

            {/* 2 Jalur Layanan Jelas (Grosir Siap Kirim vs Custom Pabrik Aurora) */}
            <div className="grid gap-6 md:grid-cols-2">
              <article className="sf-frame flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_44px_-30px_rgba(17,24,39,0.22)]">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="sf-mono inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0EA5E9]/15 text-xs font-bold text-[#0EA5E9]">
                      01
                    </span>
                    <span className="rounded-full bg-[#F3F4F6] px-3 py-1 text-[11px] font-semibold text-[#374151]">
                      Estimasi kirim 2–4 hari kerja
                    </span>
                  </div>
                  <h2 className="mt-4 text-2xl font-bold text-[#111827]">Belanja Grosir</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563]">
                    Cocok untuk reseller, toko, atau kebutuhan cepat. Pilih langsung dari 13 artikel
                    katalog AGF siap kirim dengan MOQ {WHOLESALE_MOQ} pasang (kelipatan{" "}
                    {WHOLESALE_STEP}) dan diskon otomatis hingga 15%.
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-[#E5E7EB] pt-4 text-xs text-[#374151]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Tanpa tunggu produksi — diambil langsung dari stok Gudang AGF Cimahi</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Diskon bertingkat per artikel: 5% (60+), 10% (120+), 15% (240+)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Dilengkapi penawaran resmi (Quotation), invoice &amp; resi kargo</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-8">
                  <AgfPillButton variant="primary" onClick={() => navigate("grosir")}>
                    <span>Buka Katalog Grosir</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
                  </AgfPillButton>
                </div>
              </article>

              <article className="sf-frame-dark sf-atelier-dark flex flex-col justify-between rounded-2xl p-8 text-white transition-all duration-300 hover:-translate-y-1">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="sf-mono inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#C026D3]/25 text-xs font-bold text-white">
                      02
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90">
                      Produksi 10–14 hari kerja
                    </span>
                  </div>
                  <h2 className="mt-4 text-2xl font-bold text-white">Buat Pesanan Custom</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                    Cocok untuk merchandise perusahaan, seragam kantor, komunitas, &amp; acara.
                    Rajut logo dan warna brand Anda langsung di mesin pabrik Aurora Bandung.
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-white/15 pt-4 text-xs text-white/85">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Pilihan model Crew (sebetis), Ankle, atau Wudhu bukaan jari</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Termin aman: DP 30% untuk mulai rajut, pelunasan 70% setelah lolos QC</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#0EA5E9]" />
                      <span>Pantau progres pabrik per kode batch QR Aurora (AGF-BCH)</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-8">
                  <AgfPillButton variant="cyan" onClick={() => navigate("custom")}>
                    <span>Konfigurasi Pesanan Custom</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
                  </AgfPillButton>
                </div>
              </article>
            </div>

            {/* Bagaimana Customer Mengetahui Status Pesanan? */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-5">
                <div>
                  <p className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                    Transparansi Status Pesanan
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#111827]">
                    Bagaimana Anda memantau status pesanan dari awal hingga tiba?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("pesanan")}
                  className="text-xs font-semibold text-[#0EA5E9] hover:underline"
                >
                  Lihat contoh pelacakan (ORD-AGF-0012) →
                </button>
              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-3">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0EA5E9] border border-[#E5E7EB]">
                    <ClipboardCheck className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 text-base font-bold text-[#111827]">
                    1. Portal Lacak B2B Live
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                    Setiap pengajuan otomatis mendapat nomor referensi (RFQ / ORD). Buka tab{" "}
                    <strong>Lacak Status</strong> kapan saja untuk melihat 9 tahap progres,
                    kode batch QR pabrik Aurora, dan aksi yang perlu Anda lakukan.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#C026D3] border border-[#E5E7EB]">
                    <Bell className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 text-base font-bold text-[#111827]">
                    2. Notifikasi WhatsApp &amp; Email PIC
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                    Setiap pergantian tahap — mulai dari penawaran terbit, verifikasi DP 30%,
                    hasil QC selesai, hingga nomor resi kargo — dikirim otomatis ke WhatsApp &amp;
                    email PIC yang terdaftar.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#10B981] border border-[#E5E7EB]">
                    <FileText className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 text-base font-bold text-[#111827]">
                    3. Arsip Dokumen Resmi Terpusat
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                    Penawaran (Quotation), Invoice DP 30%, Bukti QC Batch QR Aurora, dan Invoice
                    Pelunasan 70% tersimpan rapi dalam satu tempat untuk keperluan administrasi
                    keuangan perusahaan Anda.
                  </p>
                </div>
              </div>
            </section>

            {/* 6-Fase Alur Bisnis B2B AGF x Aurora */}
            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8">
              <p className="sf-mono text-[10px] font-semibold uppercase text-[#6B7280]">
                Alur Bisnis Standar AGF × Pabrik Aurora
              </p>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
                {[
                  {
                    step: "01",
                    title: "Permintaan",
                    who: "Anda",
                    desc: "Pilih SKU grosir atau spesifikasi custom & kirim brief.",
                  },
                  {
                    step: "02",
                    title: "Penawaran",
                    who: "Sales AGF",
                    desc: "Penawaran harga, mockup & jadwal kirim diterbitkan.",
                  },
                  {
                    step: "03",
                    title: "Setuju & DP 30%",
                    who: "Anda",
                    desc: "Setujui penawaran & transfer DP 30% untuk kunci jadwal.",
                  },
                  {
                    step: "04",
                    title: "Produksi & QC",
                    who: "Pabrik Aurora",
                    desc: "Rajut, obras, oven & QC diawasi kode QR batch.",
                  },
                  {
                    step: "05",
                    title: "Pelunasan 70%",
                    who: "Anda",
                    desc: "Bayar sisa 70% setelah hasil QC batch dinyatakan lolos.",
                  },
                  {
                    step: "06",
                    title: "Kirim & Selesai",
                    who: "Ekspedisi",
                    desc: "Dikirim dengan resi kargo dari Cimahi ke alamat tujuan.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white">
                          {item.step}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0EA5E9] border border-[#E5E7EB]">
                          {item.who}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-bold text-[#111827]">{item.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================= VIEW 2: BELANJA GROSIR ================= */}
        {view === "grosir" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div>
                <p className="sf-mono text-[11px] font-semibold uppercase text-[#0EA5E9]">
                  01 · Belanja Grosir · Stok Siap Kirim
                </p>
                <h1 className="mt-1 text-2xl font-bold text-[#111827] sm:text-4xl">
                  Katalog Grosir (MOQ 24 Pasang)
                </h1>
                <p className="mt-2 text-sm text-[#4B5563]">
                  Tambahkan artikel yang diinginkan dengan kelipatan 12 pasang (1 lusin). Diskon
                  bertingkat dihitung otomatis per artikel.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:grid-cols-4">
                {WHOLESALE_TIERS.map((t) => (
                  <div key={t.label} className="rounded-xl bg-[#F9FAFB] p-3 text-xs">
                    <p className="font-semibold text-[#111827]">{t.label}</p>
                    <p className="mt-0.5 font-bold text-[#0EA5E9]">Diskon {t.diskonPersen}%</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {STORE_PRODUCTS.map((prod) => {
                  const qty = qtyMap[prod.id] ?? WHOLESALE_MOQ;
                  const disc = getWholesaleDiscount(qty);
                  return (
                    <article
                      key={prod.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-4"
                    >
                      <div className="flex gap-4">
                        <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F3F4F6]">
                          <SockVisual product={prod} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <AgfCategoryBadge category={prod.kategori} />
                          <h2 className="mt-1.5 text-base font-bold text-[#111827]">
                            {prod.nama}
                          </h2>
                          <p className="text-xs tabular-nums text-[#6B7280]">
                            Satuan {formatRp(prod.harga)} · Diskon {disc}%
                          </p>
                        </div>
                      </div>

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
                          className="h-11 w-24 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-center text-sm font-semibold tabular-nums text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                        />
                        <AgfPillButton
                          variant="primary"
                          onClick={() => addToRfq(prod.id)}
                          className="h-11 flex-1 px-4 text-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Tambah RFQ</span>
                        </AgfPillButton>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="sf-frame sticky top-36 space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
                <div>
                  <h2 className="text-xl font-bold text-[#111827]">Daftar Permintaan (RFQ)</h2>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Setelah diajukan, Anda langsung mendapat Nomor RFQ &amp; Penawaran Resmi.
                  </p>
                </div>

                {rfqList.length === 0 ? (
                  <p className="rounded-xl bg-[#F9FAFB] p-4 text-xs text-[#6B7280]">
                    Belum ada SKU dipilih. Tambahkan minimal 1 artikel (MOQ 24 pasang).
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E5E7EB] text-sm">
                    {rfqList.map((r) => (
                      <li key={r.id} className="space-y-2 py-3">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium text-[#111827]">
                            {r.nama} ({r.qty} psg · -{r.diskon}%)
                          </span>
                          <strong className="tabular-nums">{formatRp(r.subtotal)}</strong>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] disabled:opacity-40"
                            aria-label={`Kurangi ${r.nama}`}
                            disabled={r.qty <= WHOLESALE_MOQ}
                            onClick={() => addToRfq(r.id, r.qty - WHOLESALE_STEP)}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-semibold tabular-nums">
                            {r.qty} pasang
                          </span>
                          <button
                            type="button"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB]"
                            aria-label={`Tambah ${r.nama}`}
                            onClick={() => addToRfq(r.id, r.qty + WHOLESALE_STEP)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className="ml-auto text-xs font-medium text-[#6B7280] underline hover:text-[#B62A22]"
                            onClick={() =>
                              setRfqList((list) => list.filter((row) => row.id !== r.id))
                            }
                          >
                            Hapus
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Data PIC penerima notifikasi */}
                <div className="space-y-2.5 border-t border-[#E5E7EB] pt-4">
                  <p className="text-xs font-bold text-[#111827]">
                    Identitas PIC (Tujuan Penawaran &amp; Notifikasi)
                  </p>
                  <input
                    value={perusahaan}
                    onChange={(e) => setPerusahaan(e.target.value)}
                    placeholder="Nama Perusahaan / Toko"
                    aria-label="Nama perusahaan"
                    className={inputCls}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={picNama}
                      onChange={(e) => setPicNama(e.target.value)}
                      placeholder="Nama PIC"
                      aria-label="Nama PIC"
                      className={inputCls}
                    />
                    <input
                      value={picHp}
                      onChange={(e) => setPicHp(e.target.value)}
                      placeholder="No. WhatsApp"
                      aria-label="WhatsApp PIC"
                      className={inputCls}
                    />
                  </div>
                  <input
                    value={kota}
                    onChange={(e) => setKota(e.target.value)}
                    placeholder="Kota Pengiriman"
                    aria-label="Kota pengiriman grosir"
                    className={inputCls}
                  />
                </div>

                <div className="flex justify-between border-t border-[#E5E7EB] pt-4 text-base font-bold text-[#111827]">
                  <span>Estimasi Total</span>
                  <span className="tabular-nums">
                    {formatRp(rfqList.reduce((a, b) => a + b.subtotal, 0))}
                  </span>
                </div>

                <AgfPillButton
                  variant="primary"
                  disabled={!rfqList.length}
                  onClick={() => {
                    const total = rfqList.reduce((sum, r) => sum + r.subtotal, 0);
                    const created = sfCreateB2bOrder({
                      jenis: "grosir",
                      title: rfqList.map((r) => `${r.qty} × ${r.nama}`).join(", "),
                      perusahaan,
                      picNama,
                      picHp,
                      picEmail,
                      kota,
                      total,
                    });
                    setSelectedOrderId(created.id);
                    sfToast(
                      `Permintaan ${created.id} dibuat! Penawaran resmi siap ditinjau di tab Lacak Status.`,
                    );
                    navigate("pesanan");
                  }}
                  className="w-full"
                >
                  <span>Ajukan Penawaran (RFQ)</span>
                </AgfPillButton>
              </div>
            </aside>
          </div>
        )}

        {/* ================= VIEW 3: PESANAN CUSTOM ================= */}
        {view === "custom" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 md:p-8 lg:col-span-7">
              <div>
                <p className="sf-mono text-[11px] font-semibold uppercase text-[#C026D3]">
                  02 · Pesanan Custom · Produksi Pabrik Aurora
                </p>
                <h1 className="mt-1 text-3xl font-bold text-[#111827]">
                  Bangun spesifikasi desain, lihat estimasi &amp; jadwalnya.
                </h1>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {(["polos", "motif"] as const).map((j) => (
                  <AgfFilterChip
                    key={j}
                    label={`Custom ${j === "polos" ? "Polos" : "Motif / Logo"}`}
                    selected={customJenis === j}
                    accent="cyan"
                    onClick={() => setCustomJenis(j)}
                  />
                ))}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="c-qty"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Jumlah (pasang, MOQ 24 · kelipatan 12)
                  </label>
                  <input
                    id="c-qty"
                    type="number"
                    min={24}
                    step={12}
                    value={customQty}
                    onChange={(e) => setCustomQty(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label
                    htmlFor="c-model"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Model kaos kaki
                  </label>
                  <select
                    id="c-model"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value as "Crew" | "Ankle" | "Wudhu")}
                    className={inputCls}
                  >
                    <option value="Crew">Crew (Sebetis)</option>
                    <option value="Ankle">Ankle (Mata kaki)</option>
                    <option value="Wudhu">Wudhu (Bukaan jari)</option>
                  </select>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
                    {
                      {
                        Crew: "Sebetis. Bidang luas untuk logo tim atau seragam kantor.",
                        Ankle: "Setinggi mata kaki. Cocok untuk sepatu olahraga rendah.",
                        Wudhu: "Sebetis dengan bukaan lipat di ujung jari, praktis saat wudhu.",
                      }[customModel]
                    }
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="c-pack"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Kemasan
                  </label>
                  <select
                    id="c-pack"
                    value={customKemasan}
                    onChange={(e) => setCustomKemasan(e.target.value as "bulk" | "individual")}
                    className={inputCls}
                  >
                    <option value="individual">Individual (+Rp1.500/pasang)</option>
                    <option value="bulk">Bulk / Karung (Rp0)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="c-warna"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Arahan warna &amp; posisi logo
                  </label>
                  <input
                    id="c-warna"
                    value={customWarna}
                    onChange={(e) => setCustomWarna(e.target.value)}
                    className={inputCls}
                  />
                </div>

                {/* Upload Referensi Logo / Desain */}
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                    Unggah file logo / referensi desain (opsional · PNG, JPG, PDF)
                  </label>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#0EA5E9]/60 bg-[#F9FAFB] px-4 py-3.5 text-xs hover:bg-[#0EA5E9]/5">
                    <span className="flex items-center gap-2.5 text-[#374151]">
                      <Upload className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
                      <span>
                        {customFileName
                          ? `Terlampir: ${customFileName}`
                          : "Pilih file logo perusahaan atau sketsa desain…"}
                      </span>
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 font-semibold text-[#111827] border border-[#E5E7EB]">
                      Pilih File
                    </span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.pdf,.svg"
                      className="sr-only"
                      onChange={(e) => setCustomFileName(e.target.files?.[0]?.name ?? "")}
                    />
                  </label>
                </div>

                {/* Data Perusahaan & PIC */}
                <div className="sm:col-span-2 border-t border-[#E5E7EB] pt-4">
                  <p className="mb-3 text-xs font-bold text-[#111827]">
                    Identitas Perusahaan &amp; PIC (Untuk Kirim Mockup &amp; Update Status)
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="c-org" className="mb-1 block text-xs font-semibold text-[#374151]">
                        Nama Perusahaan / Komunitas
                      </label>
                      <input
                        id="c-org"
                        value={perusahaan}
                        onChange={(e) => setPerusahaan(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="c-pic" className="mb-1 block text-xs font-semibold text-[#374151]">
                        Nama PIC
                      </label>
                      <input
                        id="c-pic"
                        value={picNama}
                        onChange={(e) => setPicNama(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="c-hp" className="mb-1 block text-xs font-semibold text-[#374151]">
                        Nomor WhatsApp PIC
                      </label>
                      <input
                        id="c-hp"
                        value={picHp}
                        onChange={(e) => setPicHp(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="c-kota" className="mb-1 block text-xs font-semibold text-[#374151]">
                        Kota pengiriman
                      </label>
                      <input
                        id="c-kota"
                        value={kota}
                        onChange={(e) => setKota(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="c-note"
                    className="mb-1.5 block text-xs font-semibold text-[#374151]"
                  >
                    Catatan tambahan (target tanggal acara, kebutuhan sampel, dll.)
                  </label>
                  <textarea
                    id="c-note"
                    rows={2}
                    value={customCatatan}
                    onChange={(e) => setCustomCatatan(e.target.value)}
                    placeholder="Contoh: Dibutuhkan untuk acara gathering kantor 20 Januari."
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-sm text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="sf-frame-dark sf-atelier-dark sticky top-36 rounded-2xl p-6 text-white md:p-8">
                <p className="sf-mono text-[10px] font-semibold uppercase text-[#0EA5E9]">
                  03 · Estimasi Harga &amp; Termin Live
                </p>
                <p className="mt-2 text-4xl font-bold tabular-nums">
                  {formatRp(customEst.totalEstimasi)}
                </p>
                <p className="mt-1 text-xs text-white/65">
                  Estimasi produksi Pabrik Aurora Cimahi: 10–14 hari kerja setelah DP 30%
                </p>

                <dl className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-white/70">Spesifikasi</dt>
                    <dd className="text-right font-semibold">
                      {customQty} psg · Custom {customJenis} ({customModel})
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Harga / pasang</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatRp(customEst.hargaPerPasang)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Kemasan / pasang</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatRp(customEst.biayaKemasanPerPasang)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-white/15 pt-2.5">
                    <dt className="text-white/85">Termin 1 · DP 30% (Mulai Rajut)</dt>
                    <dd className="font-bold tabular-nums text-[#E9B93F]">
                      {formatRp(customEst.dp30Persen)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-white/70">Termin 2 · Pelunasan 70% (Pasca QC)</dt>
                    <dd className="font-semibold tabular-nums text-white">
                      {formatRp(customEst.totalEstimasi - customEst.dp30Persen)}
                    </dd>
                  </div>
                </dl>

                <AgfPillButton
                  variant="cyan"
                  onClick={() => {
                    const created = sfCreateB2bOrder({
                      jenis: "custom",
                      title: `${customQty} pasang Custom ${customJenis} ${customModel}`,
                      perusahaan,
                      picNama,
                      picHp,
                      picEmail,
                      kota,
                      catatan: [customWarna, customCatatan].filter(Boolean).join(" · "),
                      namaFileDesain: customFileName || undefined,
                      total: customEst.totalEstimasi,
                    });
                    setSelectedOrderId(created.id);
                    sfToast(
                      `Permintaan custom ${created.id} tercatat! Lanjutkan persetujuan & pelacakan di sini.`,
                    );
                    navigate("pesanan");
                  }}
                  className="mt-6 w-full"
                >
                  <span>Ajukan Pesanan Custom &amp; Dapatkan Nomor RFQ</span>
                </AgfPillButton>
              </div>
            </aside>
          </div>
        )}

        {/* ================= VIEW 4: LACAK & STATUS PESANAN B2B ================= */}
        {view === "pesanan" && activeOrder && (
          <div className="space-y-6">
            {/* Switcher Daftar Pesanan B2B + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#6B7280]">Pilih Pesanan B2B:</span>
                {b2bOrders.map((ord) => {
                  const selected = ord.id === activeOrder.id;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => setSelectedOrderId(ord.id)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-[#0EA5E9] bg-[#0EA5E9] text-white"
                          : "border-[#E5E7EB] bg-[#F9FAFB] text-[#111827] hover:border-[#111827]"
                      }`}
                    >
                      <span>{ord.id}</span>
                      <span className={selected ? "text-white/85" : "text-[#6B7280]"}>
                        · {ord.jenis === "custom" ? "Custom" : "Grosir"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearchOrder();
                  }}
                  placeholder="Cari nomor RFQ / PO…"
                  aria-label="Cari nomor RFQ"
                  className="h-9 w-44 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-xs text-[#111827] focus:border-[#0EA5E9] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSearchOrder}
                  className="inline-flex h-9 items-center rounded-full bg-[#111827] px-3.5 text-xs font-semibold text-white hover:bg-[#0EA5E9]"
                >
                  Cari
                </button>
              </div>
            </div>

            {/* Banner Ringkasan Status Aktif + Progress Bar */}
            <div className="sf-frame rounded-2xl border border-[#E5E7EB] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="sf-mono text-[11px] font-semibold uppercase text-[#0EA5E9]">
                      {activeOrder.id} · {activeOrder.quotationNo}
                    </span>
                    <span className="rounded-full bg-[#111827] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      {activeOrder.jenis === "custom" ? "Pesanan Custom" : "Grosir Katalog"}
                    </span>
                    <span className="rounded-full bg-[#0EA5E9]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
                      Tahap {activeOrder.stageIdx + 1} / {B2B_TIMELINE.length}:{" "}
                      {B2B_TIMELINE[activeOrder.stageIdx]?.label}
                    </span>
                  </div>

                  <h1 className="mt-2 text-2xl font-bold text-[#111827] sm:text-3xl">
                    {activeOrder.title} ·{" "}
                    <span className="tabular-nums">{formatRp(activeOrder.total)}</span>
                  </h1>

                  <p className="mt-1 text-xs text-[#4B5563]">
                    <Building2 className="mr-1 inline h-3.5 w-3.5 text-[#6B7280]" />
                    <strong>{activeOrder.perusahaan}</strong> · PIC: {activeOrder.picNama} (
                    {activeOrder.picHp}) · Tujuan: <strong>{activeOrder.kota}</strong> · Estimasi:{" "}
                    {activeOrder.estimasiHariKerja}
                  </p>
                  {activeOrder.catatan && (
                    <p className="mt-1 text-xs text-[#6B7280]">Catatan: {activeOrder.catatan}</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-right text-xs">
                  <p className="text-[#6B7280]">Termin Pembayaran</p>
                  <p className="mt-0.5 font-bold tabular-nums text-[#111827]">
                    DP 30%: {formatRp(activeOrder.dp30)}{" "}
                    <span className={activeOrder.dpPaid ? "text-[#10B981]" : "text-[#B45309]"}>
                      ({activeOrder.dpPaid ? "Lunas" : "Belum"})
                    </span>
                  </p>
                  <p className="font-semibold tabular-nums text-[#4B5563]">
                    Pelunasan 70%: {formatRp(activeOrder.pelunasan70)}{" "}
                    <span className={activeOrder.finalPaid ? "text-[#10B981]" : "text-[#6B7280]"}>
                      ({activeOrder.finalPaid ? "Lunas" : "Pasca QC"})
                    </span>
                  </p>
                </div>
              </div>

              {/* Visual Progress Bar */}
              <div className="mt-5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                  <div
                    className="h-full rounded-full bg-[#0EA5E9] transition-all duration-500"
                    style={{
                      width: `${Math.round(((activeOrder.stageIdx + 1) / B2B_TIMELINE.length) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* CONTEXT-SENSITIVE NEXT ACTION PANEL (Customer ALWAYS knows what happens next!) */}
              <div className="mt-5 rounded-xl border border-[#0EA5E9]/35 bg-[#0EA5E9]/5 p-5">
                {activeOrder.stageIdx === 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#0369A1]">
                        Sedang Ditinjau Internal · Tim Sales AGF
                      </p>
                      <p className="text-sm text-[#111827]">
                        Permintaan <strong>{activeOrder.id}</strong> sudah kami terima. Tim Sales
                        internal AGF sedang mengecek stok / spesifikasi desain untuk menerbitkan
                        dokumen penawaran resmi (estimasi maks. 1 hari kerja).
                      </p>
                      <p className="text-xs text-[#4B5563]">
                        Notifikasi penawaran akan dikirim otomatis ke WhatsApp{" "}
                        <strong>{activeOrder.picHp}</strong> dan email{" "}
                        <strong>{activeOrder.picEmail}</strong>.
                      </p>
                    </div>
                    <AgfPillButton
                      variant="secondary"
                      onClick={() =>
                        sfToast(`Menghubungkan ke Sales PIC untuk permintaan ${activeOrder.id}.`)
                      }
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>Hubungi Sales PIC</span>
                    </AgfPillButton>
                  </div>
                )}

                {activeOrder.stageIdx === 1 && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#0369A1]">
                          Menunggu Tindakan Anda · Persetujuan Penawaran
                        </p>
                        <p className="mt-1 text-sm text-[#111827]">
                          Tim Sales AGF telah menerbitkan penawaran{" "}
                          <strong>{activeOrder.quotationNo}</strong>. Periksa dokumen penawaran
                          lalu setujui untuk menerbitkan tagihan DP 30%.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <AgfPillButton
                          variant="primary"
                          onClick={() => {
                            sfUpdateB2bOrder(activeOrder.id, (o) => ({
                              ...o,
                              approved: true,
                              stageIdx: 2,
                            }));
                            sfToast(
                              `Penawaran ${activeOrder.id} disetujui! Tagihan DP 30% telah diterbitkan.`,
                            );
                          }}
                        >
                          <span>Setujui Penawaran</span>
                        </AgfPillButton>
                        <AgfPillButton
                          variant="secondary"
                          onClick={() => setRevisionOpen((v) => !v)}
                        >
                          <span>Minta Revisi</span>
                        </AgfPillButton>
                      </div>
                    </div>

                    {revisionOpen && (
                      <div className="flex flex-wrap gap-2 border-t border-[#0EA5E9]/20 pt-3">
                        <input
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="Tulis perubahan jumlah, warna, atau jadwal yang diinginkan…"
                          className="h-11 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs text-[#111827]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!revisionNote.trim()) return;
                            sfUpdateB2bOrder(activeOrder.id, (o) => ({
                              ...o,
                              revisiCatatan: revisionNote.trim(),
                            }));
                            setRevisionNote("");
                            setRevisionOpen(false);
                            sfToast("Catatan revisi terkirim ke Sales AGF.");
                          }}
                          className="h-11 rounded-full bg-[#111827] px-4 text-xs font-semibold text-white"
                        >
                          Kirim Catatan Revisi
                        </button>
                      </div>
                    )}
                    {activeOrder.revisiCatatan && (
                      <p className="text-xs font-medium text-[#0369A1]">
                        Catatan revisi terakhir Anda: &ldquo;{activeOrder.revisiCatatan}&rdquo;
                      </p>
                    )}
                  </div>
                )}

                {activeOrder.stageIdx === 2 && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#0369A1]">
                          Tindakan Pelanggan · Pembayaran DP 30%
                        </p>
                        <p className="mt-1 text-sm text-[#111827]">
                          Transfer DP 30% sebesar{" "}
                          <strong className="tabular-nums">{formatRp(activeOrder.dp30)}</strong> ke{" "}
                          <strong>BCA Virtual Account 8801 2026 {activeOrder.id.slice(-4)} 30</strong>{" "}
                          a.n. <strong>A GOOD FOOT AURORA</strong>, lalu kirim konfirmasi transfer di
                          bawah agar diverifikasi Finance AGF.
                        </p>
                      </div>
                      <AgfPillButton
                        variant="secondary"
                        onClick={() =>
                          copyVa(`8801 2026 ${activeOrder.id.slice(-4)} 30`, "Nomor VA DP 30%")
                        }
                      >
                        <Copy className="h-4 w-4" />
                        <span>Salin VA</span>
                      </AgfPillButton>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#0EA5E9]/20 pt-3">
                      <input
                        value={dpSenderName}
                        onChange={(e) => setDpSenderName(e.target.value)}
                        placeholder="Nama pengirim / nomor referensi transfer (opsional)"
                        aria-label="Referensi transfer DP 30%"
                        className="h-11 min-w-[240px] flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs text-[#111827] focus:border-[#0EA5E9] focus:outline-none"
                      />
                      <AgfPillButton
                        variant="primary"
                        onClick={() => {
                          sfUpdateB2bOrder(activeOrder.id, (o) => ({
                            ...o,
                            dpPaid: true,
                            stageIdx: 3,
                          }));
                          setDpSenderName("");
                          sfToast(
                            "Konfirmasi transfer DP 30% terkirim. Menunggu verifikasi Finance AGF.",
                          );
                        }}
                      >
                        <span>Kirim Konfirmasi Transfer DP 30%</span>
                      </AgfPillButton>
                    </div>
                  </div>
                )}

                {(activeOrder.stageIdx === 3 ||
                  activeOrder.stageIdx === 4 ||
                  activeOrder.stageIdx === 5) && (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#0369A1]">
                        <Factory className="h-4 w-4" />
                        <span>
                          {activeOrder.stageIdx === 3
                            ? "Sedang Diproses Internal · Verifikasi DP 30% oleh Finance AGF"
                            : "Sedang Diproses Internal · Produksi Pabrik Aurora Cimahi"}
                        </span>
                      </p>
                      <p className="text-sm text-[#111827]">
                        {activeOrder.stageIdx === 3
                          ? "Konfirmasi DP 30% Anda sudah kami terima. Tim Finance AGF sedang memverifikasi pembayaran sebelum menjadwalkan rajut di Pabrik Aurora."
                          : `Batch produksi Anda (${activeOrder.batchQrCode}) sedang ditangani tim internal Aurora (rajut, obras, oven & QC).`}
                      </p>
                      <p className="text-xs text-[#4B5563]">
                        Tidak ada tindakan yang perlu Anda lakukan saat ini. Update otomatis akan
                        dikirim ke WhatsApp <strong>{activeOrder.picHp}</strong> &amp; email{" "}
                        <strong>{activeOrder.picEmail}</strong> begitu tahap internal selesai.
                      </p>
                    </div>
                    <AgfPillButton
                      variant="secondary"
                      onClick={() =>
                        sfToast(
                          `Membuka konsultasi Sales PIC untuk update terbaru ${activeOrder.id}.`,
                        )
                      }
                    >
                      <MessageSquare className="h-4 w-4" />
                      <span>Tanya Progres ke Sales</span>
                    </AgfPillButton>
                  </div>
                )}

                {activeOrder.stageIdx === 6 && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#0369A1]">
                          Tindakan Pelanggan · Pelunasan 70% Pasca QC
                        </p>
                        <p className="mt-1 text-sm text-[#111827]">
                          Tim QC internal menyatakan batch <strong>{activeOrder.batchQrCode}</strong>{" "}
                          lolos inspeksi. Selesaikan pelunasan{" "}
                          <strong className="tabular-nums">
                            {formatRp(activeOrder.pelunasan70)}
                          </strong>{" "}
                          ke <strong>BCA VA 8801 2026 {activeOrder.id.slice(-4)} 70</strong>.
                        </p>
                      </div>
                      <AgfPillButton
                        variant="secondary"
                        onClick={() =>
                          copyVa(
                            `8801 2026 ${activeOrder.id.slice(-4)} 70`,
                            "Nomor VA Pelunasan 70%",
                          )
                        }
                      >
                        <Copy className="h-4 w-4" />
                        <span>Salin VA</span>
                      </AgfPillButton>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#0EA5E9]/20 pt-3">
                      <input
                        value={finalSenderName}
                        onChange={(e) => setFinalSenderName(e.target.value)}
                        placeholder="Nama pengirim / referensi transfer pelunasan (opsional)"
                        aria-label="Referensi transfer pelunasan 70%"
                        className="h-11 min-w-[240px] flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs text-[#111827] focus:border-[#0EA5E9] focus:outline-none"
                      />
                      <AgfPillButton
                        variant="primary"
                        onClick={() => {
                          sfUpdateB2bOrder(activeOrder.id, (o) => ({
                            ...o,
                            finalPaid: true,
                            stageIdx: 7,
                          }));
                          setFinalSenderName("");
                          sfToast(
                            "Konfirmasi pelunasan 70% terkirim. Tim Gudang menyiapkan pengiriman kargo.",
                          );
                        }}
                      >
                        <span>Kirim Konfirmasi Pelunasan 70%</span>
                      </AgfPillButton>
                    </div>
                  </div>
                )}

                {activeOrder.stageIdx === 7 && (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#0369A1]">
                        <Truck className="h-4 w-4" />
                        <span>Dalam Pengiriman Kargo · Resi {activeOrder.resiKargo}</span>
                      </p>
                      <p className="mt-1 text-sm text-[#111827]">
                        Rute pengiriman: <strong>Pabrik Aurora Cimahi → Hub Bandung → {activeOrder.kota}</strong>.
                        Periksa kelengkapan karton saat barang tiba.
                      </p>
                    </div>
                    <AgfPillButton
                      variant="primary"
                      onClick={() => {
                        sfUpdateB2bOrder(activeOrder.id, (o) => ({
                          ...o,
                          stageIdx: 8,
                        }));
                        sfToast(`Pesanan B2B ${activeOrder.id} selesai diterima. Terima kasih!`);
                      }}
                    >
                      <span>Konfirmasi Barang Diterima</span>
                    </AgfPillButton>
                  </div>
                )}

                {activeOrder.stageIdx >= 8 && (
                  <div className="flex items-center gap-3 text-sm text-[#111827]">
                    <ShieldCheck className="h-6 w-6 text-[#10B981]" />
                    <div>
                      <p className="font-bold">Pesanan B2B Selesai &amp; Diterima dengan Baik</p>
                      <p className="text-xs text-[#4B5563]">
                        Seluruh dokumen (Penawaran, Invoice DP, Laporan QC Batch QR, Pelunasan &amp;
                        Surat Jalan) tersimpan di panel kanan.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 9-Stage Timeline + Interactive Official Documents & Sales PIC */}
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#111827]">Progres Pesanan (9 Tahap)</h2>
                  <span className="text-xs font-semibold text-[#6B7280]">
                    Diperbarui:{" "}
                    {new Date(activeOrder.diubahAt).toLocaleString("id-ID", {
                      timeZone: "Asia/Jakarta",
                    })}{" "}
                    WIB
                  </span>
                </div>

                <ol className="mt-5 space-y-3">
                  {B2B_TIMELINE.map((step, idx) => {
                    const done = idx <= activeOrder.stageIdx;
                    const isCurrent = idx === activeOrder.stageIdx;
                    return (
                      <li
                        key={step.label}
                        className={`flex items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                          isCurrent
                            ? "border-[#0EA5E9] bg-[#0EA5E9]/5 ring-1 ring-[#0EA5E9]/30"
                            : done
                              ? "border-[#0EA5E9]/30 bg-[#F9FAFB]"
                              : "border-[#E5E7EB] bg-white"
                        }`}
                      >
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            done
                              ? "bg-[#0EA5E9] text-white"
                              : "bg-[#F3F4F6] text-[#6B7280]"
                          }`}
                        >
                          {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                        </span>
                        <div className="flex-1 text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-[#111827]">{step.label}</strong>
                            <span className="rounded-full border border-[#E5E7EB] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#4B5563]">
                              {step.actor}
                            </span>
                            {isCurrent && (
                              <span className="rounded-full bg-[#0EA5E9] px-2 py-0.5 text-[10px] font-bold text-white">
                                Tahap Saat Ini
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                            {step.desc}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <aside className="space-y-4 lg:col-span-4">
                {/* Dokumen Resmi B2B (Clickable Preview!) */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm">
                  <p className="flex items-center gap-2 font-bold text-[#111827]">
                    <FileText className="h-4 w-4 text-[#0EA5E9]" />
                    <span>Dokumen Resmi B2B</span>
                  </p>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Klik dokumen yang tersedia untuk melihat pratinjau rincian resminya.
                  </p>
                  <div className="mt-4 space-y-2.5">
                    {(
                      [
                        {
                          key: "quotation",
                          label: `Penawaran ${activeOrder.quotationNo}`,
                          ready: activeOrder.stageIdx >= 1,
                        },
                        {
                          key: "dp30",
                          label: `Invoice DP 30% (${formatRp(activeOrder.dp30)})`,
                          ready: activeOrder.stageIdx >= 2,
                        },
                        {
                          key: "qc_batch",
                          label: `Bukti QC Batch QR (${activeOrder.batchQrCode})`,
                          ready: activeOrder.stageIdx >= 5,
                        },
                        {
                          key: "pelunasan70",
                          label: `Invoice Pelunasan 70% & Surat Jalan`,
                          ready: activeOrder.stageIdx >= 6,
                        },
                      ] as const
                    ).map((doc) => (
                      <button
                        key={doc.key}
                        type="button"
                        disabled={!doc.ready}
                        onClick={() => setDocPreview(doc.key)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs transition-colors ${
                          doc.ready
                            ? "border-[#E5E7EB] bg-[#F9FAFB] font-semibold text-[#111827] hover:border-[#0EA5E9] hover:bg-white"
                            : "cursor-not-allowed border-[#E5E7EB]/60 bg-white text-[#9CA3AF]"
                        }`}
                      >
                        <span className="truncate">{doc.label}</span>
                        <span className="shrink-0 text-[10px] font-bold text-[#0EA5E9]">
                          {doc.ready ? "Lihat" : "Terkunci"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Info Kode QR Batch Pabrik Aurora */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-sm">
                  <p className="flex items-center gap-2 font-bold text-[#111827]">
                    <QrCode className="h-4 w-4 text-[#C026D3]" />
                    <span>Jejak Produksi Aurora</span>
                  </p>
                  <dl className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-[#6B7280]">Kode Batch QR</dt>
                      <dd className="font-bold text-[#111827]">{activeOrder.batchQrCode}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6B7280]">Resi Kargo</dt>
                      <dd className="font-semibold text-[#111827]">
                        {activeOrder.stageIdx >= 7 ? activeOrder.resiKargo : "Terbit saat kirim"}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#6B7280]">Lokasi Pabrik</dt>
                      <dd className="font-semibold text-[#111827]">Leuwigajah, Cimahi</dd>
                    </div>
                  </dl>
                </div>

                {/* Bantuan Sales PIC AGF */}
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#111827] p-6 text-white">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    <MessageSquare className="h-4 w-4 text-[#0EA5E9]" />
                    <span>Butuh Bantuan Tim B2B?</span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                    Konsultasikan sampel fisik, revisi desain, atau kebutuhan faktur pajak bersama
                    Tim Sales AGF (Senin–Sabtu, 08.00–17.00 WIB).
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      sfToast(
                        `Menghubungkan ke Sales AGF Cimahi dengan referensi ${activeOrder.id}.`,
                      )
                    }
                    className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0EA5E9] px-4 text-xs font-semibold text-white hover:bg-[#0369A1]"
                  >
                    <Package className="h-4 w-4" />
                    <span>Hubungi Sales PIC ({activeOrder.id})</span>
                  </button>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>

      {/* Modal Pratinjau Dokumen Resmi B2B (Format A4 Formal Indonesia) */}
      {docPreview && activeOrder && (
        <AgfB2bDocumentModal
          order={activeOrder}
          docType={docPreview}
          onClose={() => setDocPreview(null)}
        />
      )}
    </div>
  );
}
