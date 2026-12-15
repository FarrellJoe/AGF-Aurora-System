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
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { TAHAP_VISUAL } from "@/components/production/tahap-visual";
import {
  StafEmptyState,
  StafErrorState,
  StafForbiddenState,
  StafLoadingState,
} from "@/components/staf/staf-states";
import {
  AKSI_DARI_TAHAP,
  AKSI_LABEL,
  TAHAP_BATCH,
  TAHAP_LABEL,
  type AksiBatch,
  type JenisJasaLuar,
  type TahapBatch,
} from "@/modules/production/domain/batch";
import type {
  ProductionWorkspaceDto,
  SanitizedBatchDto,
} from "@/modules/production/services/demo-production-service";
import { cn } from "@/shared/utils/cn";

const ARTICLE_OPTIONS = [
  { id: 13, sku: "CSL-VLC", nama: "Velocity" },
  { id: 14, sku: "CSL-NBS", nama: "Navy Brown Stripes" },
  { id: 1, sku: "ANK-CSM", nama: "Color Shape Mini" },
  { id: 4, sku: "ANK-PNM", nama: "Pinin Mini" },
  { id: 9, sku: "1151-AGFBL", nama: "AGF True Black" },
  { id: 19, sku: "MNC-OSR", nama: "Osiris" },
  { id: 22, sku: "WDH-HTM", nama: "Wudhu Hitam" },
  { id: 15, sku: "CSL-CTC", nama: "Cotton Candy" },
] as const;

function formatRp(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

function ProduksiContent() {
  const searchParams = useSearchParams();
  const initialTahap = ((): TahapBatch | "semua" => {
    const t = searchParams.get("tahap");
    if (t && (TAHAP_BATCH as readonly string[]).includes(t)) return t as TahapBatch;
    return "semua";
  })();

  const [workspace, setWorkspace] = useState<ProductionWorkspaceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [filterTahap, setFilterTahap] = useState<TahapBatch | "semua">(initialTahap);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Form aksi batch
  const [qty, setQty] = useState(0);
  const [qtyBaik, setQtyBaik] = useState(0);
  const [qtyCacat, setQtyCacat] = useState(0);
  const [pelaksana, setPelaksana] = useState("Mitra Obras A");
  const [jenisJasa, setJenisJasa] = useState<JenisJasaLuar>("obras");
  const [catatan, setCatatan] = useState("");

  // Form batch baru (Operator Rajut / Owner)
  const [newItemId, setNewItemId] = useState<number>(13);
  const [newQty, setNewQty] = useState<number>(24);
  const [newMesin, setNewMesin] = useState("Mesin Rajut #1");

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const t = searchParams.get("tahap");
    if (t && (TAHAP_BATCH as readonly string[]).includes(t)) {
      setFilterTahap(t as TahapBatch);
    }
  }, [searchParams]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(null);
    try {
      const res = await fetch("/api/v1/staf/production", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as
        | ProductionWorkspaceDto
        | { error?: { message?: string } }
        | null;
      if (res.status === 403) {
        setForbidden(
          (json && "error" in json ? json.error?.message : null) ??
            "Anda tidak berhak membuka modul Produksi.",
        );
        setWorkspace(null);
        return;
      }
      if (!res.ok || !json || "error" in json) {
        setError(
          (json && "error" in json ? json.error?.message : null) ??
            "Gagal memuat data batch dari server.",
        );
        setWorkspace(null);
        return;
      }
      setWorkspace(json as ProductionWorkspaceDto);
    } catch {
      setError("Gagal terhubung ke server.");
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    if (!workspace) return [];
    const q = search.trim().toLowerCase();
    return workspace.batches.filter((b) => {
      if (filterTahap !== "semua" && b.tahap !== filterTahap) return false;
      if (!q) return true;
      return (
        b.kodeBatch.toLowerCase().includes(q) ||
        b.namaArtikel.toLowerCase().includes(q) ||
        b.sku.toLowerCase().includes(q) ||
        (b.qrToken ?? "").toLowerCase().includes(q)
      );
    });
  }, [workspace, filterTahap, search]);

  const selected: SanitizedBatchDto | null = useMemo(
    () => workspace?.batches.find((b) => b.id === selectedId) ?? filtered[0] ?? null,
    [workspace, selectedId, filtered],
  );

  const nextAksi: AksiBatch | null = selected ? AKSI_DARI_TAHAP[selected.tahap] : null;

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
    QRCode.toDataURL(selected.qrToken, { width: 180, margin: 1 })
      .then((url) => active && setQrDataUrl(url))
      .catch(() => active && setQrDataUrl(null));
    return () => {
      active = false;
    };
  }, [selected?.qrToken]);

  async function postAction(payload: Record<string, unknown>, onSuccessMsg: (res: unknown) => string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/staf/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as {
        workspace?: ProductionWorkspaceDto;
        batch?: SanitizedBatchDto;
        reprint?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.workspace) {
        setFeedback({
          ok: false,
          text: json?.error?.message ?? "Tindakan ditolak oleh server.",
        });
        return null;
      }
      setWorkspace(json.workspace);
      setFeedback({ ok: true, text: onSuccessMsg(json) });
      return json;
    } catch {
      setFeedback({ ok: false, text: "Gagal terhubung ke server." });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateBatch(e: FormEvent) {
    e.preventDefault();
    const res = await postAction(
      { action: "create_batch", itemId: newItemId, qtyRajut: newQty, mesin: newMesin },
      () => "Batch rajut baru dibuat. QR diterbitkan oleh Finishing setelah kembali dari obras.",
    );
    if (res?.batch) {
      setShowCreate(false);
      setSelectedId(res.batch.id);
      setFilterTahap("semua");
    }
  }

  async function handleRunAksi(aksi: AksiBatch) {
    if (!selected) return;
    const data =
      aksi === "catat_qc"
        ? { qtyBaik, qtyCacat, expectedVersi: selected.versi }
        : aksi === "kirim_obras"
          ? { qty, pelaksanaLuar: pelaksana, jenisJasa, expectedVersi: selected.versi }
          : aksi === "terbitkan_qr" && selected.qrToken
            ? {}
            : { qty, expectedVersi: selected.versi };

    await postAction(
      { action: "run_aksi", batchId: selected.id, aksi, data, catatan },
      (raw) => {
        const j = raw as { batch?: SanitizedBatchDto; reprint?: boolean };
        if (j.reprint) {
          return `Label QR ${j.batch?.kodeBatch} dicetak ulang dengan kode sama (${j.batch?.qrToken}).`;
        }
        if (aksi === "terima_gudang") {
          return `Batch ${j.batch?.kodeBatch} diterima Gudang AGF (+${j.batch?.qtyDiterimaGudang} psg ke Kartu Stok AGF-JADI).`;
        }
        return `${AKSI_LABEL[aksi]} berhasil pada batch ${j.batch?.kodeBatch}.`;
      },
    );
  }

  if (loading) return <StafLoadingState label="Memuat data batch produksi…" />;
  if (forbidden) return <StafForbiddenState message={forbidden} />;
  if (error || !workspace) {
    return (
      <StafErrorState
        message={error ?? "Data produksi tidak tersedia."}
        onRetry={() => void loadData()}
      />
    );
  }

  const canRunNext = nextAksi ? workspace.allowedActions[nextAksi] : false;
  const totalSusut = workspace.batches.reduce((sum, b) => sum + b.variance.totalSusut, 0);
  const totalNilaiSusut = workspace.canViewHpp
    ? workspace.batches.reduce((sum, b) => sum + (b.variance.nilaiSusutHpp ?? 0), 0)
    : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">
            Produksi &amp; Tracker QR Batch
          </h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Rajut → Serah Obras → Finishing Terima &amp; QR (sebelum oven) → QC → Finishing Lepas →
            Gudang Terima.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspace.canCreateBatch && (
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Buat batch rajut
            </button>
          )}
          <Link
            href="/staf/produksi/telusuri"
            className="inline-flex h-12 items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            Telusuri QR
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void postAction(
                { action: "reset_demo" },
                () => "Data uji produksi dikembalikan ke baseline.",
              )
            }
            className="inline-flex h-12 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset uji
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold text-[var(--agf-ink)]",
            feedback.ok
              ? "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
              : "border-[var(--agf-error)] bg-[var(--agf-error-tint)]",
          )}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--agf-success)]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--agf-error)]" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Modal/Form Buat Batch Rajut */}
      {showCreate && workspace.canCreateBatch && (
        <form
          onSubmit={handleCreateBatch}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4 sm:grid-cols-4"
        >
          <select
            value={newItemId}
            onChange={(e) => setNewItemId(Number(e.target.value))}
            aria-label="Artikel batch"
            className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
          >
            {ARTICLE_OPTIONS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.sku} — {a.nama}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            value={newQty}
            onChange={(e) => setNewQty(Number(e.target.value))}
            aria-label="Jumlah rajut"
            className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
          />
          <input
            type="text"
            value={newMesin}
            onChange={(e) => setNewMesin(e.target.value)}
            placeholder="Nama mesin"
            className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="h-12 flex-1 rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              aria-label="Tutup form"
              className="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--agf-border)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Ringkasan KPI */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Menunggu terima Gudang</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            {workspace.summary.dilepas}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Menunggu QC</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
            {workspace.summary.oven}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Total susut fisik</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">{totalSusut} psg</p>
        </div>
        {workspace.canViewHpp && totalNilaiSusut !== null ? (
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">
              Nilai susut HPP (Owner)
            </p>
            <p className="mt-1 text-xl font-semibold text-[var(--agf-ink)]">
              {formatRp(totalNilaiSusut)}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-4">
            <p className="text-xs font-semibold text-[var(--agf-ink-muted)]">Diterima Gudang</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--agf-ink)]">
              {workspace.summary.diterima_gudang}
            </p>
          </div>
        )}
      </section>

      {/* Filter Tahap & Pencarian */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterTahap("semua")}
            className={cn(
              "h-9 rounded-full px-3 text-xs font-bold",
              filterTahap === "semua"
                ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                : "border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink-muted)]",
            )}
          >
            Semua ({workspace.batches.length})
          </button>
          {TAHAP_BATCH.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterTahap(t)}
              className={cn(
                "h-9 rounded-full px-3 text-xs font-bold",
                filterTahap === t
                  ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                  : "border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink-muted)]",
              )}
            >
              {TAHAP_LABEL[t]} ({workspace.summary[t]})
            </button>
          ))}
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--agf-ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode batch, SKU, atau token QR…"
            aria-label="Cari batch produksi"
            className="h-12 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] pr-4 pl-10 text-sm"
          />
        </div>
      </div>

      {/* Layout Daftar + Detail Aksi */}
      {filtered.length === 0 ? (
        <StafEmptyState
          title="Tidak ada batch pada tahap ini"
          description="Ubah filter tahap untuk melihat batch produksi lainnya."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-2.5">
            {filtered.map((b) => {
              const v = TAHAP_VISUAL[b.tahap];
              const active = selected?.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={cn(
                    "flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors",
                    active
                      ? "border-[var(--agf-cta)] bg-[var(--agf-cta-tint)]"
                      : "border-[var(--agf-border)] bg-[var(--agf-surface)] hover:bg-[var(--agf-canvas)]",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--agf-ink)]">
                      {b.kodeBatch} · {b.sku}
                    </span>
                    <span
                      className="inline-flex h-7 items-center rounded-full border px-2.5 text-xs font-bold text-[var(--agf-ink)]"
                      style={{ backgroundColor: v.tint, borderColor: v.solid }}
                    >
                      {TAHAP_LABEL[b.tahap]}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-[var(--agf-ink)]">{b.namaArtikel}</p>
                  <p className="text-xs text-[var(--agf-ink-muted)]">
                    Rajut {b.qtyRajut} → Kirim {b.qtyKirimObras ?? "–"} → Kembali{" "}
                    {b.qtyKembaliObras ?? "–"} → Baik {b.qtyBaik ?? "–"} → Lepas{" "}
                    {b.qtyDilepas ?? "–"} → Terima {b.qtyDiterimaGudang ?? "–"}
                  </p>
                </button>
              );
            })}
          </div>

          {selected && (
            <aside className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
              <div>
                <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                  {selected.kodeBatch} · {selected.sku}
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[var(--agf-ink)]">
                  {selected.namaArtikel}
                </h2>
                <p className="text-xs text-[var(--agf-ink-muted)]">
                  Tahap saat ini: <strong>{TAHAP_LABEL[selected.tahap]}</strong>
                  {selected.qrToken ? ` · QR: ${selected.qrToken}` : " · QR belum terbit"}
                </p>
              </div>

              {selected.qrToken && qrDataUrl && (
                <div className="flex items-center gap-3 rounded-lg bg-[var(--agf-canvas)] p-3">
                  <img
                    src={qrDataUrl}
                    alt={`QR ${selected.kodeBatch}`}
                    className="h-20 w-20 rounded border border-[var(--agf-border)] bg-white p-1"
                  />
                  <div className="min-w-0 text-xs">
                    <p className="font-mono font-bold text-[var(--agf-ink)]">{selected.qrToken}</p>
                    <p className="text-[var(--agf-ink-muted)]">
                      Dicetak {selected.qrDicetakKali}x (cetak ulang idempoten)
                    </p>
                    {workspace.allowedActions.terbitkan_qr && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRunAksi("terbitkan_qr")}
                        className="mt-2 inline-flex h-9 items-center gap-1 rounded-md border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3 text-xs font-bold"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Cetak ulang QR
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Form Aksi Tahap Berikutnya Sesuai Kewenangan Peran */}
              {nextAksi ? (
                canRunNext ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleRunAksi(nextAksi);
                    }}
                    className="flex flex-col gap-3 border-t border-[var(--agf-border)] pt-3"
                  >
                    <h3 className="text-sm font-semibold text-[var(--agf-ink)]">
                      Tindakan berikutnya: {AKSI_LABEL[nextAksi]}
                    </h3>

                    {nextAksi === "kirim_obras" && (
                      <>
                        <select
                          value={jenisJasa}
                          onChange={(e) => setJenisJasa(e.target.value as JenisJasaLuar)}
                          className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                        >
                          <option value="obras">Obras</option>
                          <option value="makloon">Makloon</option>
                        </select>
                        <input
                          type="text"
                          required
                          value={pelaksana}
                          onChange={(e) => setPelaksana(e.target.value)}
                          placeholder="Nama pelaksana obras/makloon"
                          className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                        />
                        <input
                          type="number"
                          min={1}
                          max={selected.qtyRajut}
                          value={qty}
                          onChange={(e) => setQty(Number(e.target.value))}
                          className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                        />
                      </>
                    )}

                    {(nextAksi === "terima_obras" ||
                      nextAksi === "lepas_ke_agf" ||
                      nextAksi === "terima_gudang") && (
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[var(--agf-ink)]">
                          Jumlah (pasang)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={qty}
                          onChange={(e) => setQty(Number(e.target.value))}
                          className="h-12 w-full rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                        />
                      </div>
                    )}

                    {nextAksi === "catat_qc" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-xs font-bold">Jumlah baik</label>
                          <input
                            type="number"
                            min={0}
                            value={qtyBaik}
                            onChange={(e) => setQtyBaik(Number(e.target.value))}
                            className="h-12 w-full rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold">Jumlah cacat</label>
                          <input
                            type="number"
                            min={0}
                            value={qtyCacat}
                            onChange={(e) => setQtyCacat(Number(e.target.value))}
                            className="h-12 w-full rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                          />
                        </div>
                      </div>
                    )}

                    <input
                      type="text"
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      placeholder="Catatan bukti / selisih (opsional)"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    />

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      {nextAksi === "terbitkan_qr" ? (
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      )}
                      {AKSI_LABEL[nextAksi]}
                    </button>
                  </form>
                ) : (
                  <p className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] p-3 text-xs text-[var(--agf-ink-muted)]">
                    Tahap berikutnya (<strong>{AKSI_LABEL[nextAksi]}</strong>) berada di luar
                    kewenangan penugasan aktif Anda.
                  </p>
                )
              ) : (
                <p className="rounded-lg bg-[var(--agf-success-tint)] p-3 text-xs font-semibold text-[var(--agf-ink)]">
                  Batch selesai dan sudah diterima di Gudang Barang Jadi AGF.
                </p>
              )}

              {/* Riwayat Jejak Serah & Audit (NFR-08) */}
              {selected.jejak.length > 0 && (
                <div className="border-t border-[var(--agf-border)] pt-3">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
                    Jejak serah batch ({selected.jejak.length})
                  </h3>
                  <ol className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1 text-xs">
                    {[...selected.jejak].reverse().map((j) => (
                      <li
                        key={j.id}
                        className="rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-3 py-2"
                      >
                        <p className="font-bold text-[var(--agf-ink)]">
                          {j.aksi === "buat_batch" ? "Batch dibuat" : AKSI_LABEL[j.aksi]}
                          {j.qty !== null ? ` · ${j.qty} psg` : ""}
                        </p>
                        <p className="text-[var(--agf-ink-muted)]">
                          {j.aktor} ({j.peranAktor}) ·{" "}
                          {new Intl.DateTimeFormat("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Asia/Jakarta",
                          }).format(new Date(j.waktu))}{" "}
                          WIB
                        </p>
                        {j.catatan && <p className="mt-0.5 text-[var(--agf-ink)]">{j.catatan}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

export default function ProduksiPage() {
  return (
    <Suspense fallback={<StafLoadingState label="Memuat modul Produksi…" />}>
      <ProduksiContent />
    </Suspense>
  );
}
