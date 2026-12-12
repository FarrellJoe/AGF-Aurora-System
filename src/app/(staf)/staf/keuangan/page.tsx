"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  KANAL_KEUANGAN_LABEL,
  STATUS_PENCAIRAN_LABEL,
  buildFinanceCsvExport,
  canViewFinance,
  computeCombinedRecap,
  computeGrossProfit,
  computeTotalPotongan,
  isNettBalanced,
  type KanalKeuangan,
  type RecapBucket,
  type StatusPencairan,
} from "@/modules/finance/domain/reconciliation";
import {
  getActiveStaffProfile,
  type ActiveStaffProfile,
} from "@/shared/auth/role-session";
import {
  financeAddDirectSale,
  financeGetSnapshot,
  financeReset,
  financeUpdatePayoutStatus,
  type FinanceState,
} from "@/shared/demo/finance-store";
import { cn } from "@/shared/utils/cn";

type FinanceTab = "recap" | "rekonsiliasi" | "input";

function formatRp(value: number): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(abs);
  return value < 0 ? `(${formatted})` : formatted;
}

function RecapRow({
  label,
  resmi,
  cair,
  pending,
  bold,
  accent,
}: {
  label: string;
  resmi: string;
  cair: string;
  pending: string;
  bold?: boolean;
  accent?: "success" | "error";
}) {
  return (
    <tr className={cn("border-b border-[var(--agf-border)]", bold && "bg-[var(--agf-canvas)] font-bold")}>
      <td className="px-4 py-2.5 text-sm text-[var(--agf-ink)]">{label}</td>
      <td
        className="px-4 py-2.5 text-right font-mono text-sm"
        style={{
          color:
            accent === "success"
              ? "var(--agf-success)"
              : accent === "error"
                ? "var(--agf-error)"
                : "var(--agf-ink)",
        }}
      >
        {resmi}
      </td>
      <td className="px-4 py-2.5 text-right font-mono text-sm text-[var(--agf-ink)]">{cair}</td>
      <td className="px-4 py-2.5 text-right font-mono text-sm text-[var(--agf-ink-muted)]">{pending}</td>
    </tr>
  );
}

function BucketTable({
  title,
  orderBulanIni,
  dicairkanBulanIni,
  pendingBulanDepan,
  belumCocokCount,
}: {
  title: string;
  orderBulanIni: RecapBucket;
  dicairkanBulanIni: RecapBucket;
  pendingBulanDepan: RecapBucket;
  belumCocokCount: number;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--agf-border)] px-4 py-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--agf-ink)]">{title}</h3>
          <p className="text-xs text-[var(--agf-ink-muted)]">
            Basis akrual · Order Bulan Ini = Dicairkan Bulan Ini + Pending Bulan Depan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-[var(--agf-ink)]"
            style={{
              backgroundColor: orderBulanIni.nettCocok
                ? "var(--agf-success-tint)"
                : "var(--agf-error-tint)",
            }}
          >
            <CheckCircle2
              className="h-4 w-4"
              style={{
                color: orderBulanIni.nettCocok ? "var(--agf-success)" : "var(--agf-error)",
              }}
              aria-hidden="true"
            />
            Gross + Potongan = NETT ({orderBulanIni.nettCocok ? "Cocok" : "Selisih"})
          </span>
          {belumCocokCount > 0 && (
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--agf-warning-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
              <AlertTriangle className="h-4 w-4" style={{ color: "var(--agf-warning)" }} aria-hidden="true" />
              {belumCocokCount} order belum masuk laporan cair
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left">
          <thead className="bg-[var(--agf-canvas)] text-xs font-bold uppercase text-[var(--agf-ink-muted)]">
            <tr>
              <th className="px-4 py-2.5">Pos Laporan</th>
              <th className="px-4 py-2.5 text-right">Order Bulan Ini (Resmi)</th>
              <th className="px-4 py-2.5 text-right">Dicairkan Bulan Ini</th>
              <th className="px-4 py-2.5 text-right">Pending (Bulan Depan)</th>
            </tr>
          </thead>
          <tbody>
            <RecapRow
              label="GROSS Sales (nilai order)"
              resmi={formatRp(orderBulanIni.grossSales)}
              cair={formatRp(dicairkanBulanIni.grossSales)}
              pending={formatRp(pendingBulanDepan.grossSales)}
              bold
            />
            <RecapRow
              label="  Biaya Administrasi & Komisi Platform"
              resmi={formatRp(orderBulanIni.biayaAdminKomisi)}
              cair={formatRp(dicairkanBulanIni.biayaAdminKomisi)}
              pending={formatRp(pendingBulanDepan.biayaAdminKomisi)}
            />
            <RecapRow
              label="  Biaya Layanan, Mall & Gratis Ongkir XTRA"
              resmi={formatRp(orderBulanIni.biayaLayananDanXtra)}
              cair={formatRp(dicairkanBulanIni.biayaLayananDanXtra)}
              pending={formatRp(pendingBulanDepan.biayaLayananDanXtra)}
            />
            <RecapRow
              label="  Biaya Proses Pesanan"
              resmi={formatRp(orderBulanIni.biayaProsesPesanan)}
              cair={formatRp(dicairkanBulanIni.biayaProsesPesanan)}
              pending={formatRp(pendingBulanDepan.biayaProsesPesanan)}
            />
            <RecapRow
              label="  Biaya Iklan & Komisi AMS / Afiliasi"
              resmi={formatRp(orderBulanIni.biayaIklanDanAms)}
              cair={formatRp(dicairkanBulanIni.biayaIklanDanAms)}
              pending={formatRp(pendingBulanDepan.biayaIklanDanAms)}
            />
            <RecapRow
              label="  Selisih Ongkir, Voucher & Biaya Lain"
              resmi={formatRp(orderBulanIni.selisihOngkirDanSubsidi + orderBulanIni.voucherDanLainnya)}
              cair={formatRp(dicairkanBulanIni.selisihOngkirDanSubsidi + dicairkanBulanIni.voucherDanLainnya)}
              pending={formatRp(pendingBulanDepan.selisihOngkirDanSubsidi + pendingBulanDepan.voucherDanLainnya)}
            />
            <RecapRow
              label="Total Potongan Marketplace"
              resmi={formatRp(orderBulanIni.totalPotongan)}
              cair={formatRp(dicairkanBulanIni.totalPotongan)}
              pending={formatRp(pendingBulanDepan.totalPotongan)}
              bold
              accent="error"
            />
            <RecapRow
              label="NETT Dana Diterima"
              resmi={formatRp(orderBulanIni.nettDiterima)}
              cair={formatRp(dicairkanBulanIni.nettDiterima)}
              pending={formatRp(pendingBulanDepan.nettDiterima)}
              bold
            />
            <RecapRow
              label="HPP (Tabel Referensi)"
              resmi={formatRp(orderBulanIni.hpp)}
              cair={formatRp(dicairkanBulanIni.hpp)}
              pending={formatRp(pendingBulanDepan.hpp)}
            />
            {orderBulanIni.kerugianHilang > 0 && (
              <RecapRow
                label="Kerugian Barang Hilang (tanpa kompensasi)"
                resmi={formatRp(-orderBulanIni.kerugianHilang)}
                cair={formatRp(-dicairkanBulanIni.kerugianHilang)}
                pending={formatRp(-pendingBulanDepan.kerugianHilang)}
                accent="error"
              />
            )}
            <RecapRow
              label={`GROSS PROFIT (Margin ${orderBulanIni.marginPersen}%)`}
              resmi={formatRp(orderBulanIni.grossProfit)}
              cair={formatRp(dicairkanBulanIni.grossProfit)}
              pending={formatRp(pendingBulanDepan.grossProfit)}
              bold
              accent="success"
            />
            <RecapRow
              label="Jumlah order terekonsiliasi"
              resmi={`${orderBulanIni.jumlahOrder} order`}
              cair={`${dicairkanBulanIni.jumlahOrder} order`}
              pending={`${pendingBulanDepan.jumlahOrder} order`}
            />
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function KeuanganPage() {
  const [profile, setProfile] = useState<ActiveStaffProfile | null>(null);
  const [state, setState] = useState<FinanceState | null>(null);
  const [tab, setTab] = useState<FinanceTab>("recap");
  const [kanalFilter, setKanalFilter] = useState<"semua" | KanalKeuangan>("semua");
  const [statusFilter, setStatusFilter] = useState<"semua" | StatusPencairan>("semua");
  const [toast, setToast] = useState<string | null>(null);

  // Form penjualan langsung WA/Offline / Toco
  const [directKanal, setDirectKanal] = useState<KanalKeuangan>("whatsapp_offline");
  const [directItem, setDirectItem] = useState("Velocity x2, Color Shape Mini x2");
  const [directGross, setDirectGross] = useState<number>(150000);
  const [directHpp, setDirectHpp] = useState<number>(17000);
  const [directCatatan, setDirectCatatan] = useState("Transfer BCA langsung");

  useEffect(() => {
    setProfile(getActiveStaffProfile());
    setState(financeGetSnapshot());
    const onChange = () => setProfile(getActiveStaffProfile());
    window.addEventListener("agf-profile-changed", onChange);
    return () => window.removeEventListener("agf-profile-changed", onChange);
  }, []);

  const hasAccess = profile ? canViewFinance(profile.peran) : false;

  const combined = useMemo(
    () => (state ? computeCombinedRecap(state.entries) : null),
    [state],
  );

  const filteredEntries = useMemo(() => {
    if (!state) return [];
    return state.entries.filter((e) => {
      if (kanalFilter !== "semua" && e.kanal !== kanalFilter) return false;
      if (statusFilter !== "semua" && e.statusPencairan !== statusFilter) return false;
      return true;
    });
  }, [state, kanalFilter, statusFilter]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  function handleExportCsv() {
    if (!state) return;
    const csv = buildFinanceCsvExport(state.entries);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AGF-Recap-PL-${state.periode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`File AGF-Recap-PL-${state.periode}.csv berhasil diunduh.`);
  }

  function handleAddDirect(e: FormEvent) {
    e.preventDefault();
    const next = financeAddDirectSale({
      kanal: directKanal,
      ringkasanItem: directItem,
      grossSales: directGross,
      hpp: directHpp,
      catatan: directCatatan,
    });
    setState(next);
    setTab("recap");
    notify("Penjualan langsung dicatat dan langsung masuk ke Recap P/L bulan ini.");
  }

  if (!profile || !state || !combined) {
    return <p className="text-sm text-[var(--agf-ink-muted)]">Memuat modul keuangan…</p>;
  }

  // Pemisahan data keuangan: hanya Owner
  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 text-center">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--agf-warning-tint)]">
          <Lock className="h-7 w-7" style={{ color: "var(--agf-warning)" }} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold text-[var(--agf-ink)]">
          Akses khusus Owner
        </h1>
        <p className="mt-2 text-base text-[var(--agf-ink-muted)]">
          Sesuai kebijakan pemisahan data AGF, informasi <strong>HPP, margin, potongan marketplace, dan Recap P/L</strong>{" "}
          hanya dapat dilihat oleh peran <strong>Owner</strong>. Anda saat ini masuk sebagai{" "}
          <strong>{profile.nama} ({profile.jabatanLabel})</strong>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/staf/login"
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            Ganti ke peran Owner
          </Link>
          <Link
            href="/staf/portal"
            className="inline-flex h-12 items-center rounded-lg border border-[var(--agf-border)] px-5 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            Kembali ke Portal
          </Link>
        </div>
      </div>
    );
  }

  const resmi = combined.orderBulanIni;
  const feeRatio =
    resmi.grossSales > 0 ? Math.abs(Math.round((resmi.totalPotongan / resmi.grossSales) * 1000) / 10) : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[var(--agf-success-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]">
            <ShieldCheck className="h-3.5 w-3.5" style={{ color: "var(--agf-success)" }} aria-hidden="true" />
            Khusus Owner · Basis Akrual (Recap PL AS-IS)
          </span>
          <h1 className="mt-2 text-2xl font-semibold text-[var(--agf-ink)] md:text-3xl">
            Keuangan &amp; rekonsiliasi payout
          </h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Periode <strong>Agustus 2026</strong> · Memadukan Gross Sales, potongan marketplace, pencairan bulan ini vs
            pending bulan depan, HPP, dan kerugian barang hilang.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setState(financeReset());
              notify("Data rekonsiliasi dikembalikan ke baseline AS-IS.");
            }}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <Download className="h-5 w-5" aria-hidden="true" />
            Unduh CSV Recap
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-lg border border-[var(--agf-cta)] bg-[var(--agf-cta-tint)] px-4 py-3 text-sm font-bold text-[var(--agf-ink)]"
        >
          {toast}
        </div>
      )}

      {/* KPI */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ringkasan keuangan">
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
              Gross Sales (Resmi)
            </span>
            <Wallet className="h-5 w-5" style={{ color: "var(--agf-cta)" }} aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--agf-ink)]">
            {formatRp(resmi.grossSales)}
          </p>
          <p className="mt-1 text-xs text-[var(--agf-ink-muted)]">
            {resmi.jumlahOrder} order terekonsiliasi
          </p>
        </div>

        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
              Potongan Marketplace
            </span>
            <AlertTriangle className="h-5 w-5" style={{ color: "var(--agf-error)" }} aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold" style={{ color: "var(--agf-error)" }}>
            {formatRp(resmi.totalPotongan)}
          </p>
          <p className="mt-1 text-xs text-[var(--agf-ink-muted)]">
            {feeRatio}% dari Gross Sales
          </p>
        </div>

        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
              NETT Dana Diterima
            </span>
            <Clock className="h-5 w-5" style={{ color: "var(--agf-warning)" }} aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--agf-ink)]">
            {formatRp(resmi.nettDiterima)}
          </p>
          <p className="mt-1 text-xs text-[var(--agf-ink-muted)]">
            Pending bulan depan: {formatRp(combined.pendingBulanDepan.nettDiterima)}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
              Gross Profit
            </span>
            <TrendingUp className="h-5 w-5" style={{ color: "var(--agf-success)" }} aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold" style={{ color: "var(--agf-success)" }}>
            {formatRp(resmi.grossProfit)}
          </p>
          <p className="mt-1 text-xs text-[var(--agf-ink-muted)]">
            Margin {resmi.marginPersen}% · HPP {formatRp(resmi.hpp)}
          </p>
        </div>
      </section>

      {/* Alarm order belum cocok */}
      {combined.belumCocokCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--agf-warning)] bg-[var(--agf-warning-tint)] px-4 py-3 text-sm text-[var(--agf-ink)]">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: "var(--agf-warning)" }} aria-hidden="true" />
            <span>
              Ada {combined.belumCocokCount} order selesai (Gross {formatRp(combined.belumCocokGross)}) yang belum masuk
              laporan pencairan manapun.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTab("rekonsiliasi");
              setStatusFilter("belum_cocok");
            }}
            className="inline-flex h-10 items-center rounded-lg bg-[var(--agf-ink)] px-4 text-xs font-bold text-white"
          >
            Cocokkan sekarang
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--agf-border)] pb-3">
        {(
          [
            { key: "recap", label: "Recap P/L (Akrual)" },
            {
              key: "rekonsiliasi",
              label: `Rekonsiliasi Payout (${state.entries.length})`,
            },
            { key: "input", label: "Catat Penjualan WA / Offline" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "inline-flex h-11 items-center rounded-lg px-4 text-sm font-bold transition-colors",
              tab === t.key
                ? "bg-[var(--agf-cta-tint)] text-[var(--agf-ink)]"
                : "text-[var(--agf-ink-muted)] hover:bg-[var(--agf-canvas)] hover:text-[var(--agf-ink)]",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: RECAP P/L AKRUAL */}
      {tab === "recap" && (
        <section className="flex flex-col gap-5">
          <BucketTable
            title="Gabungan Semua Kanal (Combined Income Statement)"
            orderBulanIni={combined.orderBulanIni}
            dicairkanBulanIni={combined.dicairkanBulanIni}
            pendingBulanDepan={combined.pendingBulanDepan}
            belumCocokCount={combined.belumCocokCount}
          />
          {combined.perKanal
            .filter((k) => k.orderBulanIni.jumlahOrder > 0 || k.belumCocokCount > 0)
            .map((k) => (
              <BucketTable
                key={k.kanal}
                title={`Kanal ${KANAL_KEUANGAN_LABEL[k.kanal]}`}
                orderBulanIni={k.orderBulanIni}
                dicairkanBulanIni={k.dicairkanBulanIni}
                pendingBulanDepan={k.pendingBulanDepan}
                belumCocokCount={k.belumCocokCount}
              />
            ))}
        </section>
      )}

      {/* TAB 2: REKONSILIASI PAYOUT PER ORDER */}
      {tab === "rekonsiliasi" && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Filter kanal keuangan"
              value={kanalFilter}
              onChange={(e) => setKanalFilter(e.target.value as "semua" | KanalKeuangan)}
              className="h-12 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm font-bold text-[var(--agf-ink)]"
            >
              <option value="semua">Semua kanal</option>
              <option value="shopee">Shopee</option>
              <option value="tiktok_tokopedia">TikTok Shop / Tokopedia</option>
              <option value="whatsapp_offline">WhatsApp / Offline</option>
              <option value="toco">Toco</option>
            </select>

            <select
              aria-label="Filter status pencairan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "semua" | StatusPencairan)}
              className="h-12 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-sm font-bold text-[var(--agf-ink)]"
            >
              <option value="semua">Semua status pencairan</option>
              <option value="belum_cocok">Belum masuk laporan cair</option>
              <option value="pending_bulan_depan">Pending (bulan depan)</option>
              <option value="cair_bulan_ini">Dicairkan bulan ini</option>
              <option value="hilang_tanpa_kompensasi">Hilang tanpa kompensasi</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)]">
            <table className="min-w-full divide-y divide-[var(--agf-border)] text-left text-sm">
              <thead className="bg-[var(--agf-canvas)] text-xs font-bold uppercase text-[var(--agf-ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Order &amp; Kanal</th>
                  <th className="px-3 py-3 text-right">Gross</th>
                  <th className="px-3 py-3 text-right">Potongan</th>
                  <th className="px-3 py-3 text-right">NETT</th>
                  <th className="px-3 py-3 text-right">HPP</th>
                  <th className="px-3 py-3 text-right">Profit</th>
                  <th className="px-4 py-3">Status &amp; Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--agf-border)]">
                {filteredEntries.map((e) => {
                  const totalPot = computeTotalPotongan(e.potongan);
                  const profit = computeGrossProfit(e);
                  const ok = isNettBalanced(e);
                  return (
                    <tr key={e.id}>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-[var(--agf-ink)]">
                          {e.noPesanan} · {KANAL_KEUANGAN_LABEL[e.kanal]}
                        </p>
                        <p className="text-sm text-[var(--agf-ink)]">{e.ringkasanItem}</p>
                        <p className="text-xs text-[var(--agf-ink-muted)]">
                          Order {e.tanggalOrder} {e.tanggalCair ? `· Cair ${e.tanggalCair}` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right font-mono">{formatRp(e.grossSales)}</td>
                      <td className="px-3 py-3 text-right font-mono" style={{ color: "var(--agf-error)" }}>
                        {formatRp(totalPot)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold">
                        {formatRp(e.nettDiterima)}
                        {!ok && (
                          <span className="block text-[11px]" style={{ color: "var(--agf-error)" }}>
                            Selisih!
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono">{formatRp(e.hpp)}</td>
                      <td
                        className="px-3 py-3 text-right font-mono font-bold"
                        style={{ color: profit >= 0 ? "var(--agf-success)" : "var(--agf-error)" }}
                      >
                        {formatRp(profit)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex h-7 items-center rounded-full px-2.5 text-xs font-bold text-[var(--agf-ink)]"
                          style={{
                            backgroundColor:
                              e.statusPencairan === "cair_bulan_ini"
                                ? "var(--agf-success-tint)"
                                : e.statusPencairan === "hilang_tanpa_kompensasi"
                                  ? "var(--agf-error-tint)"
                                  : "var(--agf-warning-tint)",
                          }}
                        >
                          {STATUS_PENCAIRAN_LABEL[e.statusPencairan]}
                        </span>
                        {(e.statusPencairan === "belum_cocok" || e.statusPencairan === "pending_bulan_depan") && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setState(
                                  financeUpdatePayoutStatus({
                                    id: e.id,
                                    statusPencairan: "cair_bulan_ini",
                                    catatan: "Dicocokkan cair ke saldo penjual",
                                  }),
                                );
                                notify(`Order ${e.noPesanan} dicocokkan sebagai Dicairkan Bulan Ini.`);
                              }}
                              className="inline-flex h-9 items-center rounded-md bg-[var(--agf-cta)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
                            >
                              Tandai cair
                            </button>
                            {e.statusPencairan === "belum_cocok" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setState(
                                    financeUpdatePayoutStatus({
                                      id: e.id,
                                      statusPencairan: "pending_bulan_depan",
                                      catatan: "Masuk laporan pencairan bulan depan",
                                    }),
                                  );
                                  notify(`Order ${e.noPesanan} ditandai Pending Bulan Depan.`);
                                }}
                                className="inline-flex h-9 items-center rounded-md border border-[var(--agf-border)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
                              >
                                Pending bln depan
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: INPUT PENJUALAN WA / OFFLINE */}
      {tab === "input" && (
        <form
          onSubmit={handleAddDirect}
          className="grid max-w-xl gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6"
        >
          <div>
            <h2 className="text-lg font-semibold text-[var(--agf-ink)]">
              Catat penjualan WhatsApp / Offline / Toco
            </h2>
            <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
              Transaksi tunai atau transfer langsung tanpa potongan marketplace. Otomatis masuk ke Recap P/L bulan ini.
            </p>
          </div>

          <div>
            <label htmlFor="direct-kanal" className="mb-1 block text-sm font-bold text-[var(--agf-ink)]">
              Kanal
            </label>
            <select
              id="direct-kanal"
              value={directKanal}
              onChange={(e) => setDirectKanal(e.target.value as KanalKeuangan)}
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base"
            >
              <option value="whatsapp_offline">WhatsApp / Offline</option>
              <option value="toco">Toco</option>
            </select>
          </div>

          <div>
            <label htmlFor="direct-item" className="mb-1 block text-sm font-bold text-[var(--agf-ink)]">
              Ringkasan artikel
            </label>
            <input
              id="direct-item"
              type="text"
              value={directItem}
              onChange={(e) => setDirectItem(e.target.value)}
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="direct-gross" className="mb-1 block text-sm font-bold text-[var(--agf-ink)]">
                Nominal terima (Rp)
              </label>
              <input
                id="direct-gross"
                type="number"
                min={0}
                value={directGross}
                onChange={(e) => setDirectGross(Number(e.target.value))}
                className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base font-bold"
              />
            </div>
            <div>
              <label htmlFor="direct-hpp" className="mb-1 block text-sm font-bold text-[var(--agf-ink)]">
                Total HPP (Rp)
              </label>
              <input
                id="direct-hpp"
                type="number"
                min={0}
                value={directHpp}
                onChange={(e) => setDirectHpp(Number(e.target.value))}
                className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base font-bold"
              />
            </div>
          </div>

          <div>
            <label htmlFor="direct-catatan" className="mb-1 block text-sm font-bold text-[var(--agf-ink)]">
              Catatan pembayaran
            </label>
            <input
              id="direct-catatan"
              type="text"
              value={directCatatan}
              onChange={(e) => setDirectCatatan(e.target.value)}
              className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            Simpan ke Recap P/L
          </button>
        </form>
      )}
    </div>
  );
}
