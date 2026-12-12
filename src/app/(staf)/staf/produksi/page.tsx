"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { TAHAP_VISUAL } from "@/components/production/tahap-visual";
import {
  AKSI_DARI_TAHAP,
  AKSI_LABEL,
  TAHAP_BATCH,
  TAHAP_LABEL,
  canRunAksi,
  computeBatchVariance,
  summarizeByTahap,
  type AksiBatch,
  type BatchProduksi,
  type JenisJasaLuar,
  type TahapBatch,
} from "@/modules/production/domain/batch";
import { getActiveStaffProfile, type ActiveStaffProfile } from "@/shared/auth/role-session";
import { opnameGetSnapshot } from "@/shared/demo/opname-store";
import {
  productionCreateBatch,
  productionGetSnapshot,
  productionReset,
  productionRunAksi,
  type ProductionState,
} from "@/shared/demo/production-store";
import { cn } from "@/shared/utils/cn";

type Feedback = { type: "success" | "error"; text: string } | null;

function formatWaktu(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

function formatRupiah(n: number): string {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
}

function TahapBadge({ tahap }: { tahap: TahapBatch }) {
  const v = TAHAP_VISUAL[tahap];
  const Icon = v.icon;
  return (
    <span
      className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-[var(--agf-ink)]"
      style={{ backgroundColor: v.tint, borderColor: v.solid }}
    >
      <Icon className="h-4 w-4" style={{ color: v.solid }} aria-hidden="true" />
      {TAHAP_LABEL[tahap]}
    </span>
  );
}

function QtyFlow({ batch }: { batch: BatchProduksi }) {
  const steps: Array<{ label: string; value: number | null }> = [
    { label: "Rajut", value: batch.qtyRajut },
    { label: "Kirim", value: batch.qtyKirimObras },
    { label: "Kembali", value: batch.qtyKembaliObras },
    { label: "Baik", value: batch.qtyBaik },
    { label: "Dilepas", value: batch.qtyDilepas },
    { label: "Diterima", value: batch.qtyDiterimaGudang },
  ];
  return (
    <ol className="flex flex-wrap items-center gap-1 text-xs" aria-label="Alur jumlah pasang">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-1">
          <span
            className={cn(
              "inline-flex flex-col items-center rounded-md px-2 py-1",
              s.value === null ? "text-[var(--agf-ink-muted)]" : "bg-[var(--agf-canvas)] text-[var(--agf-ink)]",
            )}
          >
            <span className="text-[11px]">{s.label}</span>
            <strong className="text-sm">{s.value ?? "–"}</strong>
          </span>
          {i < steps.length - 1 && <ArrowRight className="h-3 w-3 text-[var(--agf-ink-muted)]" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

function VarianceBadges({ batch }: { batch: BatchProduksi }) {
  const v = computeBatchVariance(batch);
  const items: Array<{ text: string; tone: "error" | "warning" | "success" }> = [];
  if (v.selisihSerahObras !== null && v.selisihSerahObras !== 0)
    items.push({ text: `Selisih serah ${v.selisihSerahObras > 0 ? "+" : ""}${v.selisihSerahObras}`, tone: "error" });
  if (v.cacatQc) items.push({ text: `Cacat QC ${v.cacatQc}`, tone: "warning" });
  if (v.selisihTerimaGudang !== null && v.selisihTerimaGudang !== 0)
    items.push({ text: `Selisih terima ${v.selisihTerimaGudang}`, tone: "error" });
  if (items.length === 0 && batch.tahap === "diterima_gudang") items.push({ text: "Tanpa selisih", tone: "success" });
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <span
          key={it.text}
          className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-bold text-[var(--agf-ink)]"
          style={{ backgroundColor: `var(--agf-${it.tone}-tint)` }}
        >
          {it.tone === "success" ? (
            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: "var(--agf-success)" }} aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5" style={{ color: `var(--agf-${it.tone})` }} aria-hidden="true" />
          )}
          {it.text}
        </span>
      ))}
    </div>
  );
}

const inputCls =
  "h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]";
const labelCls = "mb-1 block text-sm font-bold text-[var(--agf-ink)]";

export default function ProduksiPage() {
  const [profile, setProfile] = useState<ActiveStaffProfile | null>(null);
  const [state, setState] = useState<ProductionState | null>(null);
  const [filterTahap, setFilterTahap] = useState<TahapBatch | "semua">("semua");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Form aksi
  const [qty, setQty] = useState<number>(0);
  const [qtyBaik, setQtyBaik] = useState<number>(0);
  const [qtyCacat, setQtyCacat] = useState<number>(0);
  const [pelaksana, setPelaksana] = useState("Obras Pak Darto");
  const [jenisJasa, setJenisJasa] = useState<JenisJasaLuar>("obras");
  const [catatan, setCatatan] = useState("");

  // Form batch baru
  const [newItemId, setNewItemId] = useState<number>(13);
  const [newQty, setNewQty] = useState<number>(24);
  const [newMesin, setNewMesin] = useState("Mesin Rajut #1");

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    setProfile(getActiveStaffProfile());
    setState(productionGetSnapshot());
    const onChange = () => setProfile(getActiveStaffProfile());
    window.addEventListener("agf-profile-changed", onChange);
    return () => window.removeEventListener("agf-profile-changed", onChange);
  }, []);

  const peran = useMemo(() => profile?.peran ?? [], [profile]);
  const isOwner = peran.includes("owner");
  const actor = { nama: profile?.nama ?? "Staf", peran };
  const articles = useMemo(() => (state ? opnameGetSnapshot().items : []), [state]);

  const summary = useMemo(() => summarizeByTahap(state?.batches ?? []), [state]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (state?.batches ?? []).filter((b) => {
      if (filterTahap !== "semua" && b.tahap !== filterTahap) return false;
      if (!q) return true;
      return (
        b.kodeBatch.toLowerCase().includes(q) ||
        b.namaArtikel.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q) ||
        (b.qrToken ?? "").toLowerCase().includes(q)
      );
    });
  }, [state, filterTahap, search]);

  const selected = useMemo(
    () => state?.batches.find((b) => b.id === selectedId) ?? null,
    [state, selectedId],
  );
  const nextAksi: AksiBatch | null = selected ? AKSI_DARI_TAHAP[selected.tahap] : null;

  // Prefill form saat batch / tahap berganti
  useEffect(() => {
    if (!selected) return;
    setCatatan("");
    switch (AKSI_DARI_TAHAP[selected.tahap]) {
      case "kirim_obras":
        setQty(selected.qtyRajut);
        break;
      case "terima_obras":
        setQty(selected.qtyKirimObras ?? 0);
        break;
      case "catat_qc":
        setQtyBaik(selected.qtyKembaliObras ?? 0);
        setQtyCacat(0);
        break;
      case "lepas_ke_agf":
        setQty(selected.qtyBaik ?? 0);
        break;
      case "terima_gudang":
        setQty(selected.qtyDilepas ?? 0);
        break;
      default:
        break;
    }
  }, [selected?.id, selected?.tahap]);

  useEffect(() => {
    if (!selected?.qrToken) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    QRCode.toDataURL(selected.qrToken, { width: 200, margin: 1 })
      .then((url) => active && setQrDataUrl(url))
      .catch(() => active && setQrDataUrl(null));
    return () => {
      active = false;
    };
  }, [selected?.qrToken]);

  if (!state) {
    return <p className="text-sm text-[var(--agf-ink-muted)]">Memuat data produksi…</p>;
  }

  const kpiAktif = state.batches.filter((b) => b.tahap !== "diterima_gudang").length;
  const kpiSelesai = summary.diterima_gudang;
  const totalSusut = state.batches.reduce((acc, b) => acc + computeBatchVariance(b).totalSusut, 0);
  const nilaiSusut = state.batches.reduce((acc, b) => acc + computeBatchVariance(b).nilaiSusutHpp, 0);
  const menungguGudang = summary.dilepas;

  function runAksi(aksi: AksiBatch) {
    if (!selected) return;
    const data =
      aksi === "catat_qc"
        ? { qtyBaik, qtyCacat, expectedVersi: selected.versi }
        : aksi === "kirim_obras"
          ? { qty, pelaksanaLuar: pelaksana, jenisJasa, expectedVersi: selected.versi }
          : aksi === "terbitkan_qr" && selected.qrToken
            ? {}
            : { qty, expectedVersi: selected.versi };
    const res = productionRunAksi({ batchId: selected.id, aksi, data, catatan, actor });
    setState(res.state);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.message });
      return;
    }
    setFeedback({
      type: "success",
      text: res.reprint
        ? `Label QR ${res.batch.kodeBatch} dicetak ulang dengan kode yang sama (${res.batch.qrToken}). Jumlah tidak berubah.`
        : aksi === "terima_gudang"
          ? `${res.batch.kodeBatch} diterima Gudang AGF: +${res.batch.qtyDiterimaGudang} psg ${res.batch.namaArtikel} tercatat di PO Masuk & Kartu Stok.`
          : `${AKSI_LABEL[aksi]} berhasil. ${res.batch.kodeBatch} sekarang di tahap "${TAHAP_LABEL[res.batch.tahap]}".`,
    });
  }

  function handleAksiSubmit(e: FormEvent) {
    e.preventDefault();
    if (nextAksi) runAksi(nextAksi);
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const res = productionCreateBatch({ itemId: newItemId, qtyRajut: newQty, mesin: newMesin, actor });
    setState(res.state);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.message });
      return;
    }
    setShowCreate(false);
    setSelectedId(res.batch.id);
    setFilterTahap("semua");
    setFeedback({
      type: "success",
      text: `Batch digital ${res.batch.kodeBatch} (${res.batch.namaArtikel}, ${res.batch.qtyRajut} psg) dibuat. QR terbit nanti setelah kembali dari obras.`,
    });
  }

  function printLabel(batch: BatchProduksi) {
    if (!qrDataUrl || !batch.qrToken) return;
    const w = window.open("", "_blank", "width=420,height=560");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>Label ${batch.kodeBatch}</title>
      <style>body{font-family:Inter,system-ui,sans-serif;margin:0;padding:16px;color:#111827}
      .lbl{border:2px dashed #111827;border-radius:8px;padding:16px;width:300px;text-align:center}
      h1{font-size:18px;margin:4px 0}p{margin:4px 0;font-size:14px}code{font-size:13px}</style></head>
      <body><div class="lbl"><p><strong>AGF · Aurora — Kartu Pendamping Batch</strong></p>
      <img src="${qrDataUrl}" width="200" height="200" alt="QR batch"/>
      <h1>${batch.kodeBatch}</h1><p>${batch.namaArtikel} (${batch.sku})</p>
      <p>Kembali obras: <strong>${batch.qtyKembaliObras ?? "-"} psg</strong></p>
      <code>${batch.qrToken}</code><p style="font-size:12px">Tempel di kartu/wadah pendamping, jauhkan dari oven.</p></div>
      <script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  }

  const canCreate = canRunAksi(peran, "buat_batch");

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--agf-ink-muted)]">
            AGF / Produksi Aurora / <span className="font-bold text-[var(--agf-ink)]">Tracker QR batch</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)] md:text-3xl">Produksi &amp; tracker QR batch</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--agf-ink-muted)]">
            Satu batch = satu artikel dalam pasang. Batch digital dibuat saat rajut, QR terbit setelah kembali dari obras
            dan sebelum oven, lalu barang baik dilepas ke Gudang AGF dan otomatis masuk Kartu Stok.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/staf/produksi/telusuri"
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <ScanLine className="h-5 w-5" aria-hidden="true" />
            Telusuri batch
          </Link>
          <button
            type="button"
            onClick={() => {
              setState(productionReset());
              setSelectedId(null);
              setFeedback({ type: "success", text: "Data produksi dikembalikan ke contoh awal." });
            }}
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            disabled={!canCreate}
            title={canCreate ? undefined : "Hanya Tim Produksi Aurora atau Owner"}
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            Buat batch rajut
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-bold text-[var(--agf-ink)]"
          style={{
            backgroundColor: feedback.type === "success" ? "var(--agf-success-tint)" : "var(--agf-error-tint)",
            borderColor: feedback.type === "success" ? "var(--agf-success)" : "var(--agf-error)",
          }}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Tutup pesan" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Form batch baru */}
      {showCreate && canCreate && (
        <form
          onSubmit={handleCreate}
          className="grid gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5 md:grid-cols-4"
        >
          <div className="md:col-span-2">
            <label htmlFor="new-item" className={labelCls}>Artikel</label>
            <select id="new-item" value={newItemId} onChange={(e) => setNewItemId(Number(e.target.value))} className={inputCls}>
              {articles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama} · {a.kategori}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-qty" className={labelCls}>Jumlah rajut (pasang)</label>
            <input id="new-qty" type="number" min={1} value={newQty} onChange={(e) => setNewQty(Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label htmlFor="new-mesin" className={labelCls}>Mesin</label>
            <input id="new-mesin" value={newMesin} onChange={(e) => setNewMesin(e.target.value)} className={inputCls} />
          </div>
          <div className="flex flex-wrap items-center gap-3 md:col-span-4">
            <button type="submit" className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white">
              Simpan batch digital
            </button>
            <p className="text-sm text-[var(--agf-ink-muted)]">Patokan ROP 1–2 lusin; kapasitas ±30 lusin/minggu.</p>
          </div>
        </form>
      )}

      {/* KPI */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ringkasan produksi">
        {[
          { label: "Batch berjalan", value: String(kpiAktif), hint: "Belum diterima gudang" },
          { label: "Menunggu konfirmasi gudang", value: String(menungguGudang), hint: "Sudah dilepas Finishing" },
          { label: "Total susut", value: `${totalSusut} psg`, hint: "Selisih serah + cacat + selisih terima" },
          isOwner
            ? { label: "Nilai susut (HPP)", value: formatRupiah(nilaiSusut), hint: "Khusus Owner · berdasarkan HPP" }
            : { label: "Selesai diterima gudang", value: `${kpiSelesai} batch`, hint: "Sudah tercatat di Kartu Stok" },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-sm font-bold text-[var(--agf-ink-muted)]">{k.label}</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">{k.value}</p>
            <p className="mt-0.5 text-xs text-[var(--agf-ink-muted)]">{k.hint}</p>
          </div>
        ))}
      </section>

      {/* Summary bar tahap */}
      <nav aria-label="Filter tahap batch" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setFilterTahap("semua")}
          className={cn(
            "flex min-h-[64px] min-w-[96px] shrink-0 flex-col justify-center rounded-xl border px-3 text-left",
            filterTahap === "semua" ? "border-[var(--agf-ink)] bg-[var(--agf-ink)] text-white" : "border-[var(--agf-border)] bg-[var(--agf-surface)]",
          )}
        >
          <span className="text-xs font-bold">Semua</span>
          <span className="text-xl font-semibold">{state.batches.length}</span>
        </button>
        {TAHAP_BATCH.map((t) => {
          const v = TAHAP_VISUAL[t];
          const Icon = v.icon;
          const active = filterTahap === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setFilterTahap(t)}
              aria-pressed={active}
              className="flex min-h-[64px] min-w-[120px] shrink-0 flex-col justify-center rounded-xl border-2 px-3 text-left text-[var(--agf-ink)]"
              style={{ backgroundColor: active ? v.tint : "var(--agf-surface)", borderColor: active ? v.solid : "var(--agf-border)" }}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <Icon className="h-4 w-4" style={{ color: v.solid }} aria-hidden="true" />
                {TAHAP_LABEL[t]}
              </span>
              <span className="text-xl font-semibold">{summary[t]}</span>
            </button>
          );
        })}
      </nav>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Daftar batch */}
        <section className="flex flex-col gap-3 lg:col-span-2" aria-label="Daftar batch">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--agf-ink-muted)]" aria-hidden="true" />
            <label htmlFor="cari-batch" className="sr-only">Cari batch</label>
            <input
              id="cari-batch"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode batch, artikel, SKU, atau kode QR"
              className={cn(inputCls, "pl-12")}
            />
          </div>

          {filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 text-center text-sm text-[var(--agf-ink-muted)]">
              Tidak ada batch di filter ini. Pilih tahap lain atau buat batch rajut baru.
            </div>
          )}

          {filtered.map((b) => {
            const active = b.id === selectedId;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedId(b.id)}
                aria-pressed={active}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border-2 bg-[var(--agf-surface)] p-4 text-left transition-colors",
                  active ? "border-[var(--agf-cta)]" : "border-[var(--agf-border)] hover:border-[var(--agf-ink-muted)]",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">{b.kodeBatch}</p>
                    <p className="text-base font-bold text-[var(--agf-ink)]">{b.namaArtikel}</p>
                    <p className="text-xs text-[var(--agf-ink-muted)]">{b.kategori} · {b.mesin}</p>
                  </div>
                  <TahapBadge tahap={b.tahap} />
                </div>
                <QtyFlow batch={b} />
                <div className="flex flex-wrap items-center gap-1.5">
                  {b.qrToken && (
                    <span className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--agf-accent-tint)] px-2.5 font-mono text-xs font-bold text-[var(--agf-ink)]">
                      <QrCode className="h-3.5 w-3.5" style={{ color: "var(--agf-accent)" }} aria-hidden="true" />
                      {b.qrToken}
                    </span>
                  )}
                  <VarianceBadges batch={b} />
                </div>
              </button>
            );
          })}
        </section>

        {/* Detail batch */}
        <section className="lg:col-span-3" aria-label="Detail batch">
          {!selected ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--agf-border)] bg-[var(--agf-surface)] p-8 text-center">
              <ScanLine className="h-8 w-8 text-[var(--agf-ink-muted)]" aria-hidden="true" />
              <p className="text-base font-bold text-[var(--agf-ink)]">Pilih batch untuk melihat jejak dan aksi berikutnya</p>
              <p className="text-sm text-[var(--agf-ink-muted)]">Atau pindai QR batch dari HP lewat menu Telusuri batch.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-bold text-[var(--agf-ink-muted)]">{selected.kodeBatch}</p>
                  <h2 className="text-xl font-semibold text-[var(--agf-ink)]">{selected.namaArtikel}</h2>
                  <p className="text-sm text-[var(--agf-ink-muted)]">
                    {selected.sku} · {selected.kategori} · {selected.operatorRajut}
                    {selected.pelaksanaLuar ? ` · ${selected.jenisJasa === "makloon" ? "Makloon" : "Obras"}: ${selected.pelaksanaLuar}` : ""}
                  </p>
                </div>
                <TahapBadge tahap={selected.tahap} />
              </div>

              {/* Stepper tahap */}
              <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8" aria-label="Kemajuan tahap">
                {TAHAP_BATCH.map((t, idx) => {
                  const v = TAHAP_VISUAL[t];
                  const Icon = v.icon;
                  const curIdx = TAHAP_BATCH.indexOf(selected.tahap);
                  const done = idx <= curIdx;
                  return (
                    <li key={t} className="flex flex-col items-center gap-1 text-center">
                      <span
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2"
                        style={{
                          backgroundColor: done ? v.tint : "var(--agf-surface)",
                          borderColor: done ? v.solid : "var(--agf-border)",
                        }}
                        aria-hidden="true"
                      >
                        <Icon className="h-5 w-5" style={{ color: done ? v.solid : "var(--agf-ink-muted)" }} />
                      </span>
                      <span className={cn("text-[11px] leading-tight", done ? "font-bold text-[var(--agf-ink)]" : "text-[var(--agf-ink-muted)]")}>
                        {TAHAP_LABEL[t]}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <QtyFlow batch={selected} />
              <VarianceBadges batch={selected} />

              {/* Form aksi berikutnya */}
              {nextAksi ? (
                <form onSubmit={handleAksiSubmit} className="flex flex-col gap-3 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-bold text-[var(--agf-ink)]">Langkah berikutnya: {AKSI_LABEL[nextAksi]}</p>
                    <span className="text-xs font-bold text-[var(--agf-ink-muted)]">
                      Penanggung jawab: {TAHAP_VISUAL[selected.tahap === "dilepas" ? "diterima_gudang" : TAHAP_BATCH[TAHAP_BATCH.indexOf(selected.tahap) + 1] ?? selected.tahap].pemilik}
                    </span>
                  </div>

                  {nextAksi === "kirim_obras" && (
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <label htmlFor="aksi-qty" className={labelCls}>Jumlah kirim (psg)</label>
                        <input id="aksi-qty" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className={inputCls} />
                      </div>
                      <div>
                        <label htmlFor="aksi-jasa" className={labelCls}>Jenis jasa</label>
                        <select id="aksi-jasa" value={jenisJasa} onChange={(e) => setJenisJasa(e.target.value as JenisJasaLuar)} className={inputCls}>
                          <option value="obras">Obras</option>
                          <option value="makloon">Makloon (pattern sulit)</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="aksi-pelaksana" className={labelCls}>Pelaksana luar</label>
                        <input id="aksi-pelaksana" value={pelaksana} onChange={(e) => setPelaksana(e.target.value)} className={inputCls} />
                      </div>
                    </div>
                  )}

                  {(nextAksi === "terima_obras" || nextAksi === "lepas_ke_agf" || nextAksi === "terima_gudang") && (
                    <div className="max-w-xs">
                      <label htmlFor="aksi-qty2" className={labelCls}>
                        {nextAksi === "terima_obras" ? "Jumlah kembali dari obras (psg)" : nextAksi === "lepas_ke_agf" ? "Jumlah barang baik dilepas (psg)" : "Jumlah fisik diterima gudang (psg)"}
                      </label>
                      <input id="aksi-qty2" type="number" min={0} value={qty} onChange={(e) => setQty(Number(e.target.value))} className={inputCls} />
                      <p className="mt-1 text-xs text-[var(--agf-ink-muted)]">
                        {nextAksi === "terima_obras" && `Dikirim ${selected.qtyKirimObras} psg. Selisih dicatat sebagai bukti serah.`}
                        {nextAksi === "lepas_ke_agf" && `Maksimal ${selected.qtyBaik} psg barang baik hasil QC.`}
                        {nextAksi === "terima_gudang" && `Dilepas Finishing ${selected.qtyDilepas} psg. Jumlah diterima masuk PO Masuk & Kartu Stok.`}
                      </p>
                    </div>
                  )}

                  {nextAksi === "catat_qc" && (
                    <div className="grid max-w-md grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="aksi-baik" className={labelCls}>Baik (psg)</label>
                        <input id="aksi-baik" type="number" min={0} value={qtyBaik} onChange={(e) => setQtyBaik(Number(e.target.value))} className={inputCls} />
                      </div>
                      <div>
                        <label htmlFor="aksi-cacat" className={labelCls}>Cacat (psg)</label>
                        <input id="aksi-cacat" type="number" min={0} value={qtyCacat} onChange={(e) => setQtyCacat(Number(e.target.value))} className={inputCls} />
                      </div>
                      <p className="col-span-2 text-xs text-[var(--agf-ink-muted)]">
                        Baik + cacat harus = {selected.qtyKembaliObras} psg (jumlah kembali obras). Saat ini {qtyBaik + qtyCacat}.
                      </p>
                    </div>
                  )}

                  {(nextAksi === "terbitkan_qr" || nextAksi === "mulai_oven") && (
                    <p className="text-sm text-[var(--agf-ink-muted)]">
                      {nextAksi === "terbitkan_qr"
                        ? "Kode QR berisi token acak yang menunjuk batch ini. Tempel label pada kartu/wadah pendamping, bukan pada barang."
                        : "Pastikan label QR sudah ditempel di kartu pendamping yang aman dari oven."}
                    </p>
                  )}

                  <div>
                    <label htmlFor="aksi-catatan" className={labelCls}>Catatan (opsional)</label>
                    <input id="aksi-catatan" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Mis. bukti serah no. 12, foto karung" className={inputCls} />
                  </div>

                  {canRunAksi(peran, nextAksi) ? (
                    <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white">
                      {AKSI_LABEL[nextAksi]}
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : (
                    <p className="rounded-lg bg-[var(--agf-warning-tint)] px-3 py-2 text-sm font-bold text-[var(--agf-ink)]">
                      Peran {profile?.jabatanLabel} tidak dapat menjalankan langkah ini.{" "}
                      {nextAksi === "terima_gudang" ? "Masuk sebagai Tim Gudang atau Owner." : "Masuk sebagai Tim Produksi Aurora atau Owner."}{" "}
                      <Link href="/staf/login" className="underline">Ganti peran</Link>
                    </p>
                  )}
                </form>
              ) : (
                <div className="flex items-center gap-2 rounded-lg bg-[var(--agf-success-tint)] px-4 py-3 text-sm font-bold text-[var(--agf-ink)]">
                  <CheckCircle2 className="h-5 w-5" style={{ color: "var(--agf-success)" }} aria-hidden="true" />
                  Batch selesai: diterima Gudang AGF dan tercatat di Kartu Stok.{" "}
                  <Link href="/staf/stok-opname" className="underline">Lihat Kartu Stok</Link>
                </div>
              )}

              {/* Label QR */}
              {selected.qrToken && (
                <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[var(--agf-border)] p-4">
                  {qrDataUrl && (
                    <img src={qrDataUrl} alt={`QR batch ${selected.kodeBatch}`} width={120} height={120} className="rounded-md border border-[var(--agf-border)]" />
                  )}
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-bold text-[var(--agf-ink)]">Label QR batch</p>
                    <p className="font-mono text-sm text-[var(--agf-ink)]">{selected.qrToken}</p>
                    <p className="text-xs text-[var(--agf-ink-muted)]">Dicetak {selected.qrDicetakKali}× · cetak ulang memakai kode yang sama</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => printLabel(selected)}
                        className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--agf-border)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
                      >
                        <Printer className="h-4 w-4" aria-hidden="true" />
                        Cetak label
                      </button>
                      {canRunAksi(peran, "terbitkan_qr") && (
                        <button
                          type="button"
                          onClick={() => runAksi("terbitkan_qr")}
                          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--agf-border)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          Catat cetak ulang
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Jejak */}
              <div>
                <h3 className="mb-2 text-base font-semibold text-[var(--agf-ink)]">Jejak serah &amp; tahap</h3>
                <ol className="flex flex-col gap-2">
                  {[...selected.jejak].reverse().map((j) => {
                    const v = TAHAP_VISUAL[j.tahap];
                    const Icon = v.icon;
                    return (
                      <li key={j.id} className="flex gap-3 rounded-lg border border-[var(--agf-border)] p-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: v.tint }} aria-hidden="true">
                          <Icon className="h-4 w-4" style={{ color: v.solid }} />
                        </span>
                        <div className="min-w-0 text-sm">
                          <p className="font-bold text-[var(--agf-ink)]">
                            {j.aksi === "buat_batch" ? "Batch dibuat" : AKSI_LABEL[j.aksi]}
                            {j.qty !== null ? ` · ${j.qty} psg` : ""}
                          </p>
                          <p className="text-xs text-[var(--agf-ink-muted)]">{formatWaktu(j.waktu)} WIB · {j.aktor}</p>
                          {j.catatan && <p className="mt-0.5 text-[var(--agf-ink)]">{j.catatan}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
