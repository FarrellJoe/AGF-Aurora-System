"use client";

import { CheckCircle2, Printer, X } from "lucide-react";
import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { AgfPillButton } from "@/components/storefront/agf-ui-primitives";
import type { B2bOrder } from "@/shared/demo/storefront-store";

export type B2bDocType = "quotation" | "dp30" | "qc_batch" | "pelunasan70";

function formatRp(n: number): string {
  return `Rp${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
}

function formatDateId(iso: string, addDays = 0): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + addDays);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function terbilang(n: number): string {
  const satuan = [
    "",
    "Satu",
    "Dua",
    "Tiga",
    "Empat",
    "Lima",
    "Enam",
    "Tujuh",
    "Delapan",
    "Sembilan",
    "Sepuluh",
    "Sebelas",
  ];
  const val = Math.floor(Math.abs(n));
  if (val === 0) return "Nol";
  if (val < 12) return satuan[val]!;
  if (val < 20) return `${terbilang(val - 10)} Belas`;
  if (val < 100)
    return `${terbilang(Math.floor(val / 10))} Puluh${val % 10 ? ` ${terbilang(val % 10)}` : ""}`;
  if (val < 200) return `Seratus${val - 100 ? ` ${terbilang(val - 100)}` : ""}`;
  if (val < 1000)
    return `${terbilang(Math.floor(val / 100))} Ratus${val % 100 ? ` ${terbilang(val % 100)}` : ""}`;
  if (val < 2000) return `Seribu${val - 1000 ? ` ${terbilang(val - 1000)}` : ""}`;
  if (val < 1_000_000)
    return `${terbilang(Math.floor(val / 1000))} Ribu${val % 1000 ? ` ${terbilang(val % 1000)}` : ""}`;
  if (val < 1_000_000_000)
    return `${terbilang(Math.floor(val / 1_000_000))} Juta${val % 1_000_000 ? ` ${terbilang(val % 1_000_000)}` : ""}`;
  return `${terbilang(Math.floor(val / 1_000_000_000))} Miliar${val % 1_000_000_000 ? ` ${terbilang(val % 1_000_000_000)}` : ""}`;
}

const QC_PARAMETERS = [
  {
    no: "01",
    param: "Kerapatan Rajutan (200-Needle Combed Cotton)",
    standar: "Serat rapat, tidak menerawang, bebas benang putus",
    hasil: "LULUS · Grade A",
  },
  {
    no: "02",
    param: "Sambungan Obras & Jahitan Ujung Jari",
    standar: "Jahitan rata, rapat, nyaman dipakai (termasuk bukaan wudhu)",
    hasil: "LULUS · Grade A",
  },
  {
    no: "03",
    param: "Elastisitas Manset & Daya Balik Karet",
    standar: "Tarik 180% kembali ke bentuk semula, anti melorot",
    hasil: "LULUS · Grade A",
  },
  {
    no: "04",
    param: "Dimensi & Kesesuaian Ukuran All Size",
    standar: "Presisi unisex EU 36–44, tinggi sebetis/model sesuai PO",
    hasil: "LULUS · Grade A",
  },
  {
    no: "05",
    param: "Kesesuaian Warna, Motif & Posisi Logo",
    standar: "Sesuai approval mockup & spesifikasi pesanan",
    hasil: "LULUS · Grade A",
  },
  {
    no: "06",
    param: "Finishing Oven, Kebersihan & Pengemasan",
    standar: "Bebas noda minyak mesin, lipatan rapi, jumlah per karton sesuai",
    hasil: "LULUS · Grade A",
  },
] as const;

export function AgfB2bDocumentModal({
  order,
  docType,
  onClose,
}: {
  order: B2bOrder;
  docType: B2bDocType;
  onClose: () => void;
}) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  const codeTail = order.id.slice(-4);
  const docNumber =
    docType === "quotation"
      ? `${codeTail}/AGF-QUO/XII/2026`
      : docType === "dp30"
        ? `INV-DP/AGF/XII/2026/${codeTail}`
        : docType === "qc_batch"
          ? `BA-QC/AUR/XII/2026/${codeTail}`
          : `INV-FIN/AGF/XII/2026/${codeTail}`;

  const docTitle =
    docType === "quotation"
      ? "SURAT PENAWARAN HARGA (QUOTATION)"
      : docType === "dp30"
        ? "PROFORMA INVOICE — UANG MUKA (DP 30%)"
        : docType === "qc_batch"
          ? "BERITA ACARA PEMERIKSAAN KUALITAS (QC BATCH REPORT)"
          : "INVOICE PELUNASAN (70%) & SURAT JALAN";

  const activeAmount =
    docType === "dp30"
      ? order.dp30
      : docType === "pelunasan70"
        ? order.pelunasan70
        : order.total;

  const vaNumber =
    docType === "pelunasan70"
      ? `8801 2026 ${codeTail} 70`
      : `8801 2026 ${codeTail} 30`;

  useEffect(() => {
    let active = true;
    const payload =
      docType === "qc_batch"
        ? `${order.batchQrCode ?? `AGF-BCH-2612-${codeTail}`}|${order.id}|QC_PASS`
        : `AGF-DOC|${docNumber}|${order.id}|IDR${activeAmount}`;
    QRCode.toDataURL(payload, {
      width: 112,
      margin: 1,
      color: { dark: "#111827", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl(null);
      });
    return () => {
      active = false;
    };
  }, [activeAmount, codeTail, docNumber, docType, order.batchQrCode, order.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#111827]/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={docTitle}
        className="agf-print-sheet my-4 w-full max-w-[860px] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl"
      >
        {/* Modal Top Toolbar (hidden on print) */}
        <div className="agf-no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#374151]">
            <span className="h-2.5 w-2.5 bg-[#0EA5E9]" aria-hidden="true" />
            <span>Pratinjau Dokumen Resmi A4 · {docNumber}</span>
          </div>
          <div className="flex items-center gap-2">
            <AgfPillButton
              variant="primary"
              onClick={() => window.print()}
              className="h-10 px-4 text-xs"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Cetak / Simpan PDF</span>
            </AgfPillButton>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau dokumen"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] hover:border-[#111827]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ===================== FORMAL A4 PAPER BODY ===================== */}
        <div className="space-y-6 p-6 sm:p-10">
          {/* 1. KOP SURAT RESMI PERUSAHAAN */}
          <header className="border-b-4 border-double border-[#111827] pb-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="shrink-0">
                  <Image
                    src="/images/brand/agf-logo.webp"
                    alt="Logo Resmi A Good Foot (AGF)"
                    width={96}
                    height={50}
                    loading="eager"
                    className="h-12 w-auto object-contain"
                  />
                </div>
                <div>
                  <p className="font-[var(--font-sf-display)] text-lg font-extrabold tracking-tight text-[#111827] sm:text-xl">
                    A GOOD FOOT (AGF) · UNIT PRODUKSI AURORA
                  </p>
                  <p className="text-xs font-medium text-[#374151]">
                    Manufaktur &amp; Distribusi Kaos Kaki Street-Casual, Wudhu &amp; Korporasi
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#6B7280]">
                    Lantai 2, Jl. Pd. Mas Raya No. 24, Leuwigajah, Kec. Cimahi Selatan, Kota Cimahi,
                    Jawa Barat 40532
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Telp/WA B2B: (022) 667-8890 · Email: b2b@agoodfoot.id · Web: agoodfoot.id
                  </p>
                </div>
              </div>

              {qrUrl && (
                <div className="flex flex-col items-center self-start rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-2 sm:self-center">
                  <img
                    src={qrUrl}
                    alt="Kode QR Verifikasi Dokumen AGF"
                    width={76}
                    height={76}
                    className="h-[76px] w-[76px]"
                  />
                  <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#4B5563]">
                    {docType === "qc_batch" ? order.batchQrCode : "VERIFIKASI AGF"}
                  </span>
                </div>
              )}
            </div>
          </header>

          {/* 2. JUDUL DOKUMEN */}
          <div className="text-center">
            <h2 className="font-[var(--font-sf-display)] text-lg font-extrabold uppercase tracking-[0.06em] text-[#111827] sm:text-xl">
              {docTitle}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#4B5563]">Nomor: {docNumber}</p>
          </div>

          {/* 3. METADATA 2 KOLOM: KEPADA YTH. vs DETAIL DOKUMEN */}
          <div className="grid gap-5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs sm:grid-cols-2 sm:p-5">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6B7280]">
                Kepada Yth.
              </p>
              <p className="text-sm font-bold text-[#111827]">{order.perusahaan}</p>
              <p className="text-[#374151]">
                Up. <strong>{order.picNama}</strong> (PIC Pengadaan)
              </p>
              <p className="text-[#4B5563]">
                WhatsApp: {order.picHp} · Email: {order.picEmail}
              </p>
              <p className="text-[#4B5563]">Kota Tujuan Pengiriman: {order.kota}</p>
            </div>

            <dl className="space-y-1.5 sm:border-l sm:border-[#E5E7EB] sm:pl-5">
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B7280]">Tanggal Terbit</dt>
                <dd className="font-semibold text-[#111827]">{formatDateId(order.dibuatAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B7280]">
                  {docType === "quotation"
                    ? "Berlaku Sampai"
                    : docType === "qc_batch"
                      ? "Kode Batch QR"
                      : "Jatuh Tempo"}
                </dt>
                <dd className="font-semibold text-[#111827]">
                  {docType === "quotation"
                    ? formatDateId(order.dibuatAt, 14)
                    : docType === "qc_batch"
                      ? order.batchQrCode
                      : formatDateId(order.diubahAt, 3)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B7280]">Referensi Pesanan</dt>
                <dd className="font-bold text-[#0EA5E9]">
                  {order.id} ({order.quotationNo})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B7280]">Jenis Layanan</dt>
                <dd className="font-semibold text-[#111827]">
                  {order.jenis === "custom"
                    ? "Produksi Custom (Pabrik Aurora)"
                    : "Grosir Katalog Siap Kirim"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B7280]">Estimasi Lead Time</dt>
                <dd className="font-semibold text-[#111827]">{order.estimasiHariKerja}</dd>
              </div>
              {docType === "pelunasan70" && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">No. Surat Jalan / Resi</dt>
                  <dd className="font-bold text-[#111827]">
                    SJ-{codeTail} / {order.resiKargo}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* 4. PARAGRAF PEMBUKA FORMAL (untuk Quotation) */}
          {docType === "quotation" && (
            <div className="space-y-2 text-xs leading-relaxed text-[#374151]">
              <p>Dengan hormat,</p>
              <p>
                Sehubungan dengan permintaan penawaran harga (<em>Request for Quotation</em>) dari{" "}
                <strong>{order.perusahaan}</strong> dengan nomor referensi{" "}
                <strong>{order.id}</strong>, bersama ini kami dari{" "}
                <strong>A Good Foot (AGF) · Unit Produksi Aurora Cimahi</strong> mengajukan
                penawaran harga resmi dengan rincian spesifikasi dan ketentuan sebagai berikut:
              </p>
            </div>
          )}

          {/* 5. KONTEN UTAMA SESUAI JENIS DOKUMEN */}
          {docType === "qc_batch" ? (
            /* === KONTEN KHUSUS BERITA ACARA QC BATCH QR AURORA === */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-4 py-3 text-xs">
                <span className="flex items-center gap-2 font-bold text-[#065F46]">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  STATUS INSPEKSI BATCH: LULUS QUALITY CONTROL (GRADE A)
                </span>
                <span className="font-semibold text-[#065F46]">
                  Lokasi: Pabrik Aurora Leuwigajah, Cimahi
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#111827] text-white">
                      <th className="px-3 py-2.5 font-semibold">No.</th>
                      <th className="px-3 py-2.5 font-semibold">Parameter Pemeriksaan</th>
                      <th className="px-3 py-2.5 font-semibold">Standar Mutu AGF × Aurora</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Hasil</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {QC_PARAMETERS.map((row) => (
                      <tr key={row.no} className="bg-white">
                        <td className="px-3 py-2.5 font-semibold tabular-nums text-[#6B7280]">
                          {row.no}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[#111827]">{row.param}</td>
                        <td className="px-3 py-2.5 text-[#4B5563]">{row.standar}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-[#10B981]">
                          {row.hasil}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs text-[#374151]">
                <p className="font-bold text-[#111827]">Ringkasan Batch &amp; Serah Terima Gudang:</p>
                <p className="mt-1 leading-relaxed">
                  Seluruh unit pesanan <strong>{order.title}</strong> dengan kode batch{" "}
                  <strong>{order.batchQrCode}</strong> telah melewati proses rajut, obras, oven
                  pembentukan, dan pemeriksaan akhir oleh Tim QC Aurora. Barang siap dikemas dan
                  diteruskan ke tahap pelunasan 70% serta pengiriman ke <strong>{order.kota}</strong>.
                </p>
              </div>
            </div>
          ) : (
            /* === TABEL RINCIAN HARGA & KALKULASI (QUOTATION, DP 30%, FINAL INVOICE 70%) === */
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#111827] text-white">
                      <th className="px-3 py-2.5 font-semibold">No.</th>
                      <th className="px-3 py-2.5 font-semibold">Uraian Barang &amp; Spesifikasi</th>
                      <th className="px-3 py-2.5 text-center font-semibold">Satuan</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Total Nilai (IDR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    <tr className="bg-white">
                      <td className="px-3 py-3 align-top font-semibold tabular-nums text-[#6B7280]">
                        01
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-bold text-[#111827]">{order.title}</p>
                        <p className="mt-0.5 text-[#4B5563]">
                          Bahan: Combed Cotton 200-Needle · Ukuran: All Size Elastis (EU 36–44)
                        </p>
                        {order.catatan && (
                          <p className="mt-0.5 text-[#6B7280]">Catatan: {order.catatan}</p>
                        )}
                        {order.namaFileDesain && (
                          <p className="mt-0.5 text-[#0369A1]">
                            Lampiran Desain: {order.namaFileDesain}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center align-top font-medium text-[#374151]">
                        Paket PO
                      </td>
                      <td className="px-3 py-3 text-right align-top font-bold tabular-nums text-[#111827]">
                        {formatRp(order.total)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Kalkulasi Total & Terbilang */}
              <div className="grid gap-4 sm:grid-cols-12">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs sm:col-span-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B7280]">
                    Terbilang
                  </p>
                  <p className="mt-1.5 font-semibold italic leading-relaxed text-[#111827]">
                    # {terbilang(activeAmount)} Rupiah #
                  </p>
                  <p className="mt-2 text-[11px] text-[#6B7280]">
                    * Harga belum termasuk ongkos kirim kargo luar kota Bandung/Cimahi (kecuali
                    disepakati tertulis). Keterangan pajak mengikuti status transaksi perusahaan.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-xs sm:col-span-6">
                  <dl className="space-y-2">
                    <div className="flex justify-between text-[#4B5563]">
                      <dt>Total Nilai Pesanan</dt>
                      <dd className="font-semibold tabular-nums text-[#111827]">
                        {formatRp(order.total)}
                      </dd>
                    </div>

                    {docType === "quotation" && (
                      <>
                        <div className="flex justify-between text-[#4B5563]">
                          <dt>Termin 1 · Uang Muka (DP 30%)</dt>
                          <dd className="font-semibold tabular-nums text-[#111827]">
                            {formatRp(order.dp30)}
                          </dd>
                        </div>
                        <div className="flex justify-between text-[#4B5563]">
                          <dt>Termin 2 · Pelunasan (70% Pasca QC)</dt>
                          <dd className="font-semibold tabular-nums text-[#111827]">
                            {formatRp(order.pelunasan70)}
                          </dd>
                        </div>
                      </>
                    )}

                    {docType === "dp30" && (
                      <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-sm font-bold text-[#0EA5E9]">
                        <dt>TAGIHAN DP 30% SAAT INI</dt>
                        <dd className="tabular-nums">{formatRp(order.dp30)}</dd>
                      </div>
                    )}

                    {docType === "pelunasan70" && (
                      <>
                        <div className="flex justify-between text-[#10B981]">
                          <dt>Dikurangi DP 30% (Sudah Diterima)</dt>
                          <dd className="font-semibold tabular-nums">
                            ({formatRp(order.dp30)})
                          </dd>
                        </div>
                        <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-sm font-bold text-[#0EA5E9]">
                          <dt>SISA PELUNASAN 70%</dt>
                          <dd className="tabular-nums">{formatRp(order.pelunasan70)}</dd>
                        </div>
                      </>
                    )}
                  </dl>
                </div>
              </div>

              {/* Instruksi Pembayaran Resmi & Syarat Ketentuan */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/5 p-4 text-xs">
                  <p className="font-bold text-[#111827]">Rekening Pembayaran Resmi</p>
                  <dl className="mt-2 space-y-1 text-[#374151]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#6B7280]">Bank</dt>
                      <dd className="font-semibold">BCA KCP Cimahi (Virtual Account)</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#6B7280]">Nomor VA</dt>
                      <dd className="font-bold tabular-nums text-[#0369A1]">{vaNumber}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#6B7280]">Atas Nama</dt>
                      <dd className="font-bold">A GOOD FOOT AURORA</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-[11px] text-[#4B5563]">
                    Cantumkan <strong>{order.id}</strong> pada berita transfer. Pembayaran sah
                    setelah diverifikasi Finance AGF.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-xs">
                  <p className="font-bold text-[#111827]">Syarat &amp; Ketentuan (Terms)</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-[#4B5563]">
                    <li>Masa berlaku penawaran 14 hari kalender sejak tanggal terbit.</li>
                    <li>
                      Produksi custom dimulai setelah DP 30% terverifikasi dan mockup desain
                      disetujui tertulis.
                    </li>
                    <li>
                      Toleransi hasil rajut standar manufaktur ±2% dengan garansi tukar cacat
                      jahit/karet dalam 14 hari pasca terima.
                    </li>
                    <li>
                      Pengiriman dilakukan dari Gudang AGF Cimahi setelah pelunasan 70% terverifikasi.
                    </li>
                  </ol>
                </div>
              </div>

              {/* Lampiran Surat Jalan khusus Pelunasan 70% */}
              {docType === "pelunasan70" && (
                <div className="rounded-xl border border-dashed border-[#111827]/30 bg-[#F9FAFB] p-4 text-xs">
                  <p className="font-bold uppercase tracking-[0.08em] text-[#111827]">
                    Lampiran Surat Jalan (Delivery Order) · SJ-{codeTail}
                  </p>
                  <p className="mt-1 text-[#374151]">
                    Rute Pengiriman: <strong>Gudang AGF Leuwigajah, Cimahi</strong> →{" "}
                    <strong>Hub Bandung</strong> → <strong>{order.kota}</strong> · Nomor Resi
                    Kargo: <strong>{order.resiKargo}</strong> · Kode Batch QC:{" "}
                    <strong>{order.batchQrCode}</strong>.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 6. BLOK TANDA TANGAN & STEMPEL RESMI */}
          <footer className="grid grid-cols-2 gap-6 border-t border-[#E5E7EB] pt-6 text-xs">
            <div>
              <p className="text-[#4B5563]">Cimahi, {formatDateId(order.diubahAt)}</p>
              <p className="font-bold text-[#111827]">Hormat Kami,</p>
              <p className="text-[#4B5563]">A Good Foot (AGF) · Unit Produksi Aurora</p>

              {/* Stempel Digital Formal */}
              <div className="my-4 inline-flex items-center gap-2 rounded-lg border-2 border-dashed border-[#0EA5E9]/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0369A1]">
                <span>TERVERIFIKASI DIGITAL · AGF AURORA</span>
              </div>

              <p className="font-bold text-[#111827] underline underline-offset-4">
                {docType === "qc_batch"
                  ? "Kepala Quality Control Aurora"
                  : docType === "quotation"
                    ? "Sales & B2B Manager AGF"
                    : "Finance & Billing AGF"}
              </p>
              <p className="text-[11px] text-[#6B7280]">Unit Produksi Aurora · Cimahi</p>
            </div>

            <div className="flex flex-col justify-between text-right sm:text-left sm:pl-12">
              <div>
                <p className="font-bold text-[#111827]">
                  {docType === "quotation"
                    ? "Disetujui Oleh (Pihak Pemesan),"
                    : docType === "qc_batch"
                      ? "Mengetahui (Gudang AGF),"
                      : "Penerima / PIC Perusahaan,"}
                </p>
                <p className="text-[#4B5563]">{order.perusahaan}</p>
              </div>

              <div className="mt-12">
                <p className="font-bold text-[#111827] underline underline-offset-4">
                  {order.picNama}
                </p>
                <p className="text-[11px] text-[#6B7280]">
                  PIC {order.perusahaan} · {order.kota}
                </p>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
