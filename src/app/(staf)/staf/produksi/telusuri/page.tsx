"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { TAHAP_VISUAL } from "@/components/production/tahap-visual";
import {
  AKSI_LABEL,
  TAHAP_LABEL,
  parseBatchScan,
} from "@/modules/production/domain/batch";
import type {
  ProductionWorkspaceDto,
  SanitizedBatchDto,
} from "@/modules/production/services/demo-production-service";

function formatWaktu(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export default function TelusuriBatchPage() {
  const [kode, setKode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [batches, setBatches] = useState<SanitizedBatchDto[]>([]);
  const [foundBatch, setFoundBatch] = useState<SanitizedBatchDto | null>(null);
  const [errorMsg, setErrorMsg] = useState<{ title: string; detail: string } | null>(null);
  const [sampleTokens, setSampleTokens] = useState<Array<{ label: string; token: string }>>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/staf/production", { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json().catch(() => null)) as
          | ProductionWorkspaceDto
          | { error?: { message?: string } }
          | null;
        if (!active) return;
        if (!res.ok || !json || "error" in json) {
          setErrorMsg({
            title: "Data batch belum tersedia",
            detail:
              (json && "error" in json ? json.error?.message : null) ??
              "Gagal memuat daftar batch dari server.",
          });
          return;
        }
        const loaded = json as ProductionWorkspaceDto;
        setBatches(loaded.batches);
        setSampleTokens(
          loaded.batches
            .filter((b) => Boolean(b.qrToken))
            .slice(0, 3)
            .map((b) => ({
              label: `${b.kodeBatch} (${b.namaArtikel})`,
              token: b.qrToken!,
            })),
        );
      })
      .catch(() => {
        if (active) {
          setErrorMsg({
            title: "Gagal terhubung ke server",
            detail: "Periksa koneksi lalu muat ulang halaman.",
          });
        }
      });

    return () => {
      active = false;
      controlsRef.current?.stop();
    };
  }, []);

  function lookupCode(raw: string) {
    setErrorMsg(null);
    setFoundBatch(null);

    const parsed = parseBatchScan(raw);
    if (!parsed.ok) {
      setErrorMsg({
        title:
          parsed.code === "WRONG_CODE_TYPE"
            ? "Salah jenis kode QR"
            : "Kode batch tidak valid",
        detail: parsed.message,
      });
      return;
    }

    const norm = parsed.token.trim().toUpperCase();
    const match =
      batches.find((b) => b.qrToken === norm || b.kodeBatch.toUpperCase() === norm) ?? null;
    if (!match) {
      setErrorMsg({
        title: "Batch tidak ditemukan",
        detail: `Kode ${parsed.token} belum terdaftar di sistem produksi Aurora.`,
      });
      return;
    }

    setFoundBatch(match);
  }

  async function toggleCamera() {
    if (cameraActive) {
      controlsRef.current?.stop();
      controlsRef.current = null;
      setCameraActive(false);
      return;
    }
    try {
      setCameraActive(true);
      const reader = new BrowserQRCodeReader();
      if (!videoRef.current) return;
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (result) {
            const text = result.getText();
            setKode(text);
            controls.stop();
            controlsRef.current = null;
            setCameraActive(false);
            lookupCode(text);
          }
        },
      );
      controlsRef.current = controls;
    } catch {
      setCameraActive(false);
      setErrorMsg({
        title: "Kamera tidak tersedia",
        detail: "Izinkan akses kamera di browser atau masukkan kode QR batch secara manual.",
      });
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    lookupCode(kode);
  }

  const variance = foundBatch ? foundBatch.variance : null;

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-5">
      <div>
        <Link
          href="/staf/produksi"
          className="inline-flex h-10 items-center gap-1.5 text-sm font-bold text-[var(--agf-ink-muted)] hover:text-[var(--agf-ink)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke daftar batch
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--agf-ink)] md:text-3xl">
          Telusuri QR batch
        </h1>
        <p className="mt-1 text-sm text-[var(--agf-ink-muted)]">
          Mode satu tangan untuk Gudang, QC, dan Finishing (UC-35B). Memindai kode hanya membaca
          riwayat batch, tidak mengubah stok, dan menolak QR resi paket (AGF-RSI-).
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5"
      >
        <div>
          <label
            htmlFor="batch-qr-input"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Kode QR batch (AGF-BCH-)
          </label>
          <input
            id="batch-qr-input"
            type="text"
            autoFocus
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            placeholder="AGF-BCH-00001EEF"
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 font-mono text-base text-[var(--agf-ink)]"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-5 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-hover)] hover:text-white"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
            Telusuri batch
          </button>
          <button
            type="button"
            onClick={() => void toggleCamera()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-5 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-5 w-5" aria-hidden="true" />
                Matikan kamera
              </>
            ) : (
              <>
                <Camera className="h-5 w-5" aria-hidden="true" />
                Pindai kamera HP
              </>
            )}
          </button>
        </div>

        {cameraActive && (
          <div className="overflow-hidden rounded-lg border border-[var(--agf-border)] bg-black">
            <video ref={videoRef} className="h-60 w-full object-cover" playsInline muted />
          </div>
        )}

        {/* Tombol uji cepat */}
        <div className="border-t border-[var(--agf-border)] pt-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--agf-ink-muted)]">
            Uji cepat kode
          </p>
          <div className="flex flex-wrap gap-2">
            {sampleTokens.map((s) => (
              <button
                key={s.token}
                type="button"
                onClick={() => {
                  setKode(s.token);
                  lookupCode(s.token);
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--agf-border)] bg-[var(--agf-canvas)] px-3 text-xs font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-cta-tint)]"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                {s.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const wrong = "AGF-RSI-SPX-0001";
                setKode(wrong);
                lookupCode(wrong);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--agf-error)] bg-[var(--agf-error-tint)] px-3 text-xs font-bold text-[var(--agf-ink)]"
            >
              <AlertCircle className="h-3.5 w-3.5" style={{ color: "var(--agf-error)" }} aria-hidden="true" />
              Uji tolak QR resi
            </button>
          </div>
        </div>
      </form>

      {/* Error feedback */}
      {errorMsg && (
        <div
          role="alert"
          className="flex gap-3 rounded-xl border border-[var(--agf-error)] bg-[var(--agf-error-tint)] p-4 text-[var(--agf-ink)]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--agf-error)" }} aria-hidden="true" />
          <div>
            <p className="text-base font-bold">{errorMsg.title}</p>
            <p className="mt-0.5 text-sm">{errorMsg.detail}</p>
          </div>
        </div>
      )}

      {/* Hasil penelusuran batch */}
      {foundBatch && variance && (
        <article className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-bold text-[var(--agf-ink-muted)]">
                {foundBatch.kodeBatch} · {foundBatch.qrToken}
              </p>
              <h2 className="mt-0.5 text-xl font-semibold text-[var(--agf-ink)]">
                {foundBatch.namaArtikel}
              </h2>
              <p className="text-sm text-[var(--agf-ink-muted)]">
                {foundBatch.sku} · {foundBatch.kategori} · {foundBatch.mesin}
              </p>
            </div>
            <span
              className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-[var(--agf-ink)]"
              style={{
                backgroundColor: TAHAP_VISUAL[foundBatch.tahap].tint,
                borderColor: TAHAP_VISUAL[foundBatch.tahap].solid,
              }}
            >
              {TAHAP_LABEL[foundBatch.tahap]}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[var(--agf-canvas)] p-3 text-center text-xs">
            <div>
              <p className="text-[var(--agf-ink-muted)]">Rajut → Kirim</p>
              <p className="text-base font-bold text-[var(--agf-ink)]">
                {foundBatch.qtyRajut} → {foundBatch.qtyKirimObras ?? "–"}
              </p>
            </div>
            <div>
              <p className="text-[var(--agf-ink-muted)]">Kembali → Baik</p>
              <p className="text-base font-bold text-[var(--agf-ink)]">
                {foundBatch.qtyKembaliObras ?? "–"} → {foundBatch.qtyBaik ?? "–"}
              </p>
            </div>
            <div>
              <p className="text-[var(--agf-ink-muted)]">Lepas → Gudang</p>
              <p className="text-base font-bold text-[var(--agf-ink)]">
                {foundBatch.qtyDilepas ?? "–"} → {foundBatch.qtyDiterimaGudang ?? "–"}
              </p>
            </div>
          </div>

          {variance.totalSusut > 0 ? (
            <div className="flex items-start gap-2 rounded-lg bg-[var(--agf-warning-tint)] p-3 text-sm text-[var(--agf-ink)]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--agf-warning)" }} aria-hidden="true" />
              <div>
                <p className="font-bold">Total susut tercatat: {variance.totalSusut} pasang</p>
                <p className="text-xs text-[var(--agf-ink-muted)]">
                  Selisih serah obras: {variance.selisihSerahObras ?? 0} · Cacat QC:{" "}
                  {variance.cacatQc ?? 0} · Selisih terima gudang: {variance.selisihTerimaGudang ?? 0}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg bg-[var(--agf-success-tint)] p-3 text-sm font-bold text-[var(--agf-ink)]">
              <CheckCircle2 className="h-5 w-5" style={{ color: "var(--agf-success)" }} aria-hidden="true" />
              Tidak ada selisih susut pada batch ini.
            </div>
          )}

          <div>
            <h3 className="mb-2 text-sm font-bold text-[var(--agf-ink)]">Riwayat jejak serah</h3>
            <ol className="flex flex-col gap-2">
              {[...foundBatch.jejak].reverse().map((j) => (
                <li
                  key={j.id}
                  className="rounded-lg border border-[var(--agf-border)] px-3 py-2 text-xs"
                >
                  <p className="font-bold text-[var(--agf-ink)]">
                    {j.aksi === "buat_batch" ? "Batch dibuat" : AKSI_LABEL[j.aksi]}
                    {j.qty !== null ? ` · ${j.qty} psg` : ""}
                  </p>
                  <p className="text-[var(--agf-ink-muted)]">
                    {formatWaktu(j.waktu)} WIB · {j.aktor}
                  </p>
                  {j.catatan && <p className="mt-0.5 text-[var(--agf-ink)]">{j.catatan}</p>}
                </li>
              ))}
            </ol>
          </div>
        </article>
      )}
    </div>
  );
}
