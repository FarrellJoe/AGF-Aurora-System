"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Package,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  StafEmptyState,
  StafErrorState,
  StafForbiddenState,
  StafLoadingState,
} from "@/components/staf/staf-states";
import {
  STATUS_DANA_LABEL,
  STATUS_FISIK_LABEL,
  canFinancePayRefund,
  canOwnerDecideRefund,
} from "@/modules/order-management/domain/return-refund";
import type { ReturnWorkspaceDto } from "@/modules/order-management/services/demo-return-service";
import { cn } from "@/shared/utils/cn";

type ReturnFilter =
  | "semua"
  | "cs"
  | "gudang"
  | "qc"
  | "menunggu_keputusan"
  | "siap_bayar";

function formatRp(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

function ReturContent() {
  const searchParams = useSearchParams();
  const [workspace, setWorkspace] = useState<ReturnWorkspaceDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const initialFilter = ((): ReturnFilter => {
    const f = searchParams.get("filter");
    if (
      f === "cs" ||
      f === "gudang" ||
      f === "qc" ||
      f === "menunggu_keputusan" ||
      f === "siap_bayar"
    ) {
      return f;
    }
    return "semua";
  })();

  const [filter, setFilter] = useState<ReturnFilter>(initialFilter);

  // State input form per kasus
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [qtyReceived, setQtyReceived] = useState<Record<number, number>>({});
  const [qcLayak, setQcLayak] = useState<Record<number, number>>({});
  const [qcCacat, setQcCacat] = useState<Record<number, number>>({});
  const [ownerNominal, setOwnerNominal] = useState<Record<number, number>>({});
  const [transferRef, setTransferRef] = useState<Record<number, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(null);
    try {
      const res = await fetch("/api/v1/staf/returns", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as
        | ReturnWorkspaceDto
        | { error?: { message?: string } }
        | null;

      if (res.status === 403) {
        setForbidden(
          (json && "error" in json ? json.error?.message : null) ??
            "Anda tidak berhak membuka modul Retur & Refund.",
        );
        setWorkspace(null);
        return;
      }
      if (!res.ok || !json || "error" in json) {
        setError(
          (json && "error" in json ? json.error?.message : null) ??
            "Gagal memuat kasus retur dari server.",
        );
        setWorkspace(null);
        return;
      }
      setWorkspace(json as ReturnWorkspaceDto);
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

  async function postAction(payload: Record<string, unknown>, successText: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/staf/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as {
        workspace?: ReturnWorkspaceDto;
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.workspace) {
        setFeedback({
          ok: false,
          text: json?.error?.message ?? "Tindakan ditolak oleh server.",
        });
        return;
      }
      setWorkspace(json.workspace);
      setFeedback({ ok: true, text: successText });
    } catch {
      setFeedback({ ok: false, text: "Gagal terhubung ke server." });
    } finally {
      setBusy(false);
    }
  }

  const filteredCases = useMemo(() => {
    if (!workspace) return [];
    return workspace.cases.filter((c) => {
      switch (filter) {
        case "cs":
          return c.statusFisik === "diajukan";
        case "gudang":
          return (
            c.statusFisik === "menunggu_barang" ||
            (c.statusFisik === "diinspeksi_qc" && !c.disposisiDibukukan)
          );
        case "qc":
          return c.statusFisik === "diterima_gudang";
        case "menunggu_keputusan":
          return c.statusDana === "menunggu_keputusan_owner";
        case "siap_bayar":
          return c.statusDana === "disetujui_owner";
        default:
          return true;
      }
    });
  }, [workspace, filter]);

  if (loading) return <StafLoadingState label="Memuat data retur & refund…" />;
  if (forbidden) return <StafForbiddenState message={forbidden} />;
  if (error || !workspace) {
    return (
      <StafErrorState
        message={error ?? "Data retur tidak tersedia."}
        onRetry={() => void loadData()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--agf-ink)]">Retur &amp; Refund</h1>
          <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
            Status fisik (CS → Gudang → QC → Disposisi) dipisahkan tegas dari status dana
            (Keputusan Owner → Pembayaran Finance).
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void postAction({ action: "reset_demo" }, "Data uji retur & refund dikembalikan ke awal.")
          }
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset uji
        </button>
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

      {/* Filter */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["semua", "Semua kasus"],
            ["cs", "Tinjauan CS"],
            ["gudang", "Terima / Disposisi Gudang"],
            ["qc", "Inspeksi QC"],
            ["menunggu_keputusan", "Keputusan Owner"],
            ["siap_bayar", "Siap dibayar Finance"],
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={cn(
              "h-10 rounded-full px-3.5 text-xs font-bold",
              filter === val
                ? "bg-[var(--agf-ink)] text-[var(--agf-surface)]"
                : "border border-[var(--agf-border)] bg-[var(--agf-surface)] text-[var(--agf-ink-muted)]",
            )}
          >
            {lbl}
          </button>
        ))}
      </div>

      {filteredCases.length === 0 ? (
        <StafEmptyState
          title="Tidak ada kasus retur pada filter ini"
          description="Semua kasus pada antrean ini sudah selesai diproses."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {filteredCases.map((rc) => {
            const p = workspace.permissions;
            const showCs = p.canCsReview && rc.statusFisik === "diajukan";
            const showGudangTerima =
              p.canGudangReceive &&
              (rc.statusFisik === "menunggu_barang" || rc.statusFisik === "diajukan");
            const showQc = p.canQcInspect && rc.statusFisik === "diterima_gudang";
            const showGudangDisposisi =
              p.canGudangDispose &&
              rc.statusFisik === "diinspeksi_qc" &&
              !rc.disposisiDibukukan;
            const showOwner =
              p.canOwnerDecide &&
              canOwnerDecideRefund(rc) &&
              rc.statusDana === "menunggu_keputusan_owner";
            const showFinance = p.canFinancePay && canFinancePayRefund(rc);

            return (
              <article
                key={rc.id}
                className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5"
              >
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div>
                    <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                      {rc.kodeRetur} · Order {rc.noPesanan} ({rc.kanal}) · Bukti: {rc.fotoBuktiRef}
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold text-[var(--agf-ink)]">
                      {rc.namaArtikel} ({rc.sku}) · {rc.qtyDiminta} psg · Diminta{" "}
                      {formatRp(rc.nominalDiminta)}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
                      Pelanggan ({rc.namaPelangganMask}): &ldquo;{rc.alasanPelanggan}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Dua Lencana Status Terpisah: Fisik vs Dana */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-3 py-2 text-xs">
                    <Package className="h-4 w-4 shrink-0 text-[var(--agf-cta)]" aria-hidden="true" />
                    <div>
                      <span className="block text-[var(--agf-ink-muted)]">Status fisik barang</span>
                      <strong className="text-[var(--agf-ink)]">
                        {STATUS_FISIK_LABEL[rc.statusFisik]}
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-3 py-2 text-xs">
                    <Wallet
                      className="h-4 w-4 shrink-0 text-[var(--agf-warning)]"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="block text-[var(--agf-ink-muted)]">Status pengembalian dana</span>
                      <strong className="text-[var(--agf-ink)]">
                        {STATUS_DANA_LABEL[rc.statusDana]}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Ringkasan QC / Owner / Finance bila sudah tercatat */}
                <div className="flex flex-wrap gap-3 text-xs text-[var(--agf-ink-muted)]">
                  {rc.qtyDiterimaFisik !== null && (
                    <span>Terima karantina: {rc.qtyDiterimaFisik} psg</span>
                  )}
                  {rc.qtyLayakJual !== null && (
                    <span>
                      Hasil QC: <strong>{rc.qtyLayakJual} layak jual</strong>, {rc.qtyCacat} cacat
                    </span>
                  )}
                  {rc.nominalDisetujui !== null && (
                    <span>
                      Keputusan Owner: <strong>{formatRp(rc.nominalDisetujui)}</strong> (
                      {rc.alasanKeputusanOwner})
                    </span>
                  )}
                  {rc.referensiTransfer && (
                    <span>
                      Ref transfer Finance: <strong className="font-mono">{rc.referensiTransfer}</strong>
                    </span>
                  )}
                </div>

                {/* Aksi CS (UC-19E) */}
                {showCs && (
                  <div className="flex flex-col gap-2 border-t border-[var(--agf-border)] pt-3 sm:flex-row">
                    <input
                      type="text"
                      value={notes[rc.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [rc.id]: e.target.value }))}
                      placeholder="Catatan tinjauan CS untuk pelanggan / gudang"
                      className="h-12 flex-1 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "cs_tinjau",
                            id: rc.id,
                            lanjutTerimaBarang: true,
                            catatan: notes[rc.id] ?? "Bukti sesuai, lanjut tunggu barang balik",
                          },
                          `${rc.kodeRetur} ditinjau CS. Menunggu pengiriman balik ke Gudang.`,
                        )
                      }
                      className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      Minta kirim balik
                    </button>
                  </div>
                )}

                {/* Aksi Gudang Terima Fisik ke Karantina (UC-19B) */}
                {showGudangTerima && (
                  <div className="flex flex-col gap-2 border-t border-[var(--agf-border)] pt-3 sm:flex-row">
                    <input
                      type="number"
                      min={0}
                      value={qtyReceived[rc.id] ?? rc.qtyDiminta}
                      onChange={(e) =>
                        setQtyReceived((prev) => ({ ...prev, [rc.id]: Number(e.target.value) }))
                      }
                      aria-label="Jumlah fisik diterima"
                      className="h-12 w-28 rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                    />
                    <input
                      type="text"
                      value={notes[rc.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [rc.id]: e.target.value }))}
                      placeholder="Catatan penerimaan karantina (tidak menambah stok jual)"
                      className="h-12 flex-1 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "gudang_terima_fisik",
                            id: rc.id,
                            qtyDiterima: qtyReceived[rc.id] ?? rc.qtyDiminta,
                            catatan: notes[rc.id] ?? "Diterima di karantina retur",
                          },
                          `${rc.kodeRetur} diterima karantina Gudang. Menunggu pemeriksaan QC.`,
                        )
                      }
                      className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      Terima ke karantina
                    </button>
                  </div>
                )}

                {/* Aksi QC Inspeksi (UC-19C) */}
                {showQc && (
                  <div className="grid grid-cols-1 gap-2 border-t border-[var(--agf-border)] pt-3 sm:grid-cols-[110px_110px_1fr_auto]">
                    <input
                      type="number"
                      min={0}
                      value={qcLayak[rc.id] ?? rc.qtyDiterimaFisik ?? 0}
                      onChange={(e) =>
                        setQcLayak((prev) => ({ ...prev, [rc.id]: Number(e.target.value) }))
                      }
                      placeholder="Layak"
                      aria-label="Jumlah layak jual"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                    />
                    <input
                      type="number"
                      min={0}
                      value={qcCacat[rc.id] ?? 0}
                      onChange={(e) =>
                        setQcCacat((prev) => ({ ...prev, [rc.id]: Number(e.target.value) }))
                      }
                      placeholder="Cacat"
                      aria-label="Jumlah cacat"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm font-bold"
                    />
                    <input
                      type="text"
                      value={notes[rc.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [rc.id]: e.target.value }))}
                      placeholder="Catatan bukti inspeksi QC"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "qc_inspeksi",
                            id: rc.id,
                            qtyLayakJual: qcLayak[rc.id] ?? rc.qtyDiterimaFisik ?? 0,
                            qtyCacat: qcCacat[rc.id] ?? 0,
                            catatan: notes[rc.id] ?? "Pemeriksaan QC selesai",
                          },
                          `Hasil QC ${rc.kodeRetur} disimpan. Menunggu disposisi Gudang & keputusan Owner.`,
                        )
                      }
                      className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      Simpan hasil QC
                    </button>
                  </div>
                )}

                {/* Aksi Gudang Disposisi Pasca-QC (UC-19D) */}
                {showGudangDisposisi && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--agf-border)] pt-3">
                    <p className="text-xs text-[var(--agf-ink-muted)]">
                      Hanya <strong>{rc.qtyLayakJual ?? 0} pasang layak jual</strong> yang akan
                      dimasukkan ke stok tersedia (AGF-JADI).
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "gudang_disposisi",
                            id: rc.id,
                            catatan: "Disposisi fisik sesuai hasil QC",
                          },
                          `Disposisi ${rc.kodeRetur} selesai. Stok layak jual ditambahkan ke Kartu Stok.`,
                        )
                      }
                      className="inline-flex h-12 items-center rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      Jalankan disposisi fisik
                    </button>
                  </div>
                )}

                {/* Aksi Owner Putuskan Refund (UC-20A) */}
                {showOwner && (
                  <div className="grid grid-cols-1 gap-2 border-t border-[var(--agf-border)] pt-3 sm:grid-cols-[140px_1fr_auto_auto]">
                    <input
                      type="number"
                      min={0}
                      max={rc.nominalDiminta}
                      value={ownerNominal[rc.id] ?? rc.nominalDiminta}
                      onChange={(e) =>
                        setOwnerNominal((prev) => ({ ...prev, [rc.id]: Number(e.target.value) }))
                      }
                      aria-label="Nominal refund disetujui"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 font-mono text-sm font-bold"
                    />
                    <input
                      type="text"
                      value={notes[rc.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [rc.id]: e.target.value }))}
                      placeholder="Alasan keputusan Owner (wajib)"
                      className="h-12 rounded-lg border border-[var(--agf-border)] px-3 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "owner_putuskan_refund",
                            id: rc.id,
                            keputusan: "disetujui",
                            nominalDisetujui: ownerNominal[rc.id] ?? rc.nominalDiminta,
                            alasan: notes[rc.id] ?? "",
                          },
                          `Refund ${rc.kodeRetur} disetujui Owner dan masuk antrean pembayaran Finance.`,
                        )
                      }
                      className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      Setujui refund
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "owner_putuskan_refund",
                            id: rc.id,
                            keputusan: "ditolak",
                            nominalDisetujui: 0,
                            alasan: notes[rc.id] ?? "",
                          },
                          `Refund ${rc.kodeRetur} ditolak Owner.`,
                        )
                      }
                      className="inline-flex h-12 items-center justify-center rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)] disabled:opacity-50"
                    >
                      Tolak
                    </button>
                  </div>
                )}

                {/* Aksi Finance Proses Pembayaran (UC-20B — HANYA bila sudah disetujui Owner) */}
                {showFinance && (
                  <div className="flex flex-col gap-2 border-t border-[var(--agf-border)] pt-3 sm:flex-row">
                    <input
                      type="text"
                      value={transferRef[rc.id] ?? ""}
                      onChange={(e) =>
                        setTransferRef((prev) => ({ ...prev, [rc.id]: e.target.value }))
                      }
                      placeholder="Nomor referensi transfer dana (wajib, mis. TRF-BCA-2608-01)"
                      className="h-12 flex-1 rounded-lg border border-[var(--agf-border)] px-3 font-mono text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void postAction(
                          {
                            action: "finance_proses_refund",
                            id: rc.id,
                            referensiTransfer: transferRef[rc.id] ?? "",
                          },
                          `Refund ${rc.kodeRetur} selesai dibayar dengan bukti transfer.`,
                        )
                      }
                      className="inline-flex h-12 items-center justify-center rounded-lg bg-[var(--agf-cta)] px-5 text-sm font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
                    >
                      Selesaikan pembayaran ({formatRp(rc.nominalDisetujui ?? 0)})
                    </button>
                  </div>
                )}

                {rc.audit.length > 0 && (
                  <details className="border-t border-[var(--agf-border)] pt-2 text-xs">
                    <summary className="cursor-pointer font-semibold text-[var(--agf-ink-muted)]">
                      Riwayat audit keputusan &amp; status ({rc.audit.length})
                    </summary>
                    <ol className="mt-2 flex flex-col gap-1.5">
                      {rc.audit.map((a) => (
                        <li
                          key={a.id}
                          className="rounded-lg bg-[var(--agf-canvas)] px-3 py-2 text-[var(--agf-ink)]"
                        >
                          <strong>{a.aksi}</strong> · {a.akunNama} ({a.peranAktif}) — {a.alasan}
                          {a.buktiRef ? ` · Bukti: ${a.buktiRef}` : ""}
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ReturPage() {
  return (
    <Suspense fallback={<StafLoadingState label="Memuat modul Retur & Refund…" />}>
      <ReturContent />
    </Suspense>
  );
}
