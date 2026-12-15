"use client";

import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { AlertCircle, Camera, CameraOff, CheckCircle2, QrCode } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useStaffSession } from "@/shared/auth/role-session";
import { demoScanResi } from "@/shared/demo/demo-store";

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = window.sessionStorage.getItem("agf_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface ScanFeedback {
  type: "success" | "error";
  title: string;
  detail: string;
}

export default function ScanResiMobilePage() {
  const [kode, setKode] = useState("");
  const [lokasi, setLokasi] = useState("meja_packing_1");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const { session } = useStaffSession();
  const isLiveSession = session?.mode === "live";

  useEffect(() => {
    return () => {
      controlsRef.current?.stop();
    };
  }, []);

  async function submitScanCode(rawCode: string) {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      setFeedback({
        type: "error",
        title: "Kode QR belum diisi",
        detail: "Pindai atau masukkan kode QR resi (contoh: AGF-RSI-GSD-7F3C9A2B).",
      });
      return;
    }

    setSubmitting(true);
    try {
      let handledByApi = false;
      try {
        const res = await fetch("/api/v1/shipments/scan", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            kode: trimmed,
            lokasi,
            scanned_at: new Date().toISOString(),
          }),
        });
        if (res.status !== 401 && res.status < 500) {
          handledByApi = true;
          const json = (await res.json()) as {
            pesanan_id?: number;
            perubahan?: boolean;
            error?: { code?: string; message?: string };
          };
          if (res.ok) {
            setFeedback({
              type: "success",
              title: json.perubahan
                ? `Pesanan #${json.pesanan_id} berubah ke Sudah Diresi`
                : `Pesanan #${json.pesanan_id} sudah dipindai sebelumnya`,
              detail: json.perubahan
                ? "Status diperbarui otomatis. Lanjutkan ke proses packing."
                : "Scan ulang bersifat idempoten; status tidak berubah.",
            });
            setKode("");
          } else {
            setFeedback({
              type: "error",
              title:
                json.error?.code === "WRONG_CODE_TYPE"
                  ? "Kode ini bukan QR resi"
                  : "Gagal memindai resi",
              detail:
                json.error?.message ??
                "Pastikan Anda memindai QR resi (AGF-RSI-...), bukan QR batch produksi.",
            });
          }
        }
      } catch {
        handledByApi = false;
      }

      if (!handledByApi) {
        if (isLiveSession) {
          setFeedback({
            type: "error",
            title: "Gagal terhubung ke server live",
            detail: "Pemindaian resi tidak dialihkan ke data demo pada sesi live.",
          });
          return;
        }
        const demoRes = demoScanResi(trimmed);
        if (demoRes.ok) {
          setFeedback({
            type: "success",
            title: demoRes.data.perubahan
              ? `Pesanan #${demoRes.data.pesanan_id} berubah ke Sudah Diresi`
              : `Pesanan #${demoRes.data.pesanan_id} sudah dipindai sebelumnya`,
            detail: demoRes.data.perubahan
              ? "Status diperbarui otomatis. Lanjutkan ke proses packing."
              : "Scan ulang bersifat idempoten; status tidak berubah (UAT-08).",
          });
          setKode("");
        } else {
          setFeedback({
            type: "error",
            title:
              demoRes.code === "WRONG_CODE_TYPE"
                ? "Kode ini bukan QR resi"
                : "Resi tidak ditemukan",
            detail: demoRes.message,
          });
        }
      }
    } finally {
      setSubmitting(false);
    }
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
            void submitScanCode(text);
          }
        },
      );
      controlsRef.current = controls;
    } catch {
      setCameraActive(false);
      setFeedback({
        type: "error",
        title: "Kamera tidak tersedia",
        detail: "Izinkan akses kamera browser atau gunakan input kode QR secara manual.",
      });
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await submitScanCode(kode);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink-muted)]">
          AGF / E-Commerce / <span className="font-bold text-[var(--agf-ink)]">Scan resi</span>
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[var(--agf-ink)]">
          Scan QR resi
        </h1>
        <p className="mt-1 text-base text-[var(--agf-ink-muted)]">
          Dirancang untuk penggunaan satu tangan di HP. Menerima QR resi (AGF-RSI-) dan
          menolak QR batch produksi (AGF-BCH-).
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs"
      >
        <div>
          <label
            htmlFor="scan-kode-input"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Kode QR resi
          </label>
          <input
            id="scan-kode-input"
            type="text"
            autoFocus
            value={kode}
            onChange={(e) => setKode(e.target.value)}
            placeholder="AGF-RSI-GSD-7F3C9A2B"
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          />
        </div>

        <div>
          <label
            htmlFor="scan-lokasi-input"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Lokasi meja packing
          </label>
          <input
            id="scan-lokasi-input"
            type="text"
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
        >
          <QrCode className="h-5 w-5" aria-hidden="true" />
          <span>{submitting ? "Memproses…" : "Konfirmasi scan resi"}</span>
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-6 text-base font-bold text-[var(--agf-ink)] hover:bg-[var(--agf-canvas)]"
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-5 w-5" aria-hidden="true" />
              <span>Tutup kamera</span>
            </>
          ) : (
            <>
              <Camera className="h-5 w-5" aria-hidden="true" />
              <span>Pindai lewat kamera HP</span>
            </>
          )}
        </button>

        <video
          ref={videoRef}
          aria-label="Pratinjau kamera pemindai QR resi"
          className={
            cameraActive
              ? "h-64 w-full rounded-lg border border-[var(--agf-border)] object-cover"
              : "hidden"
          }
        />

        {/* Tombol uji cepat prototype (UAT-08 & UAT-09) */}
        <div className="flex flex-col gap-2 border-t border-[var(--agf-border)] pt-3">
          <p className="text-sm font-bold text-[var(--agf-ink-muted)]">
            Uji cepat prototype:
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setKode("AGF-RSI-GSD-7F3C9A2B")}
              className="min-h-[36px] rounded-full bg-[var(--agf-success-tint)] px-3 text-sm font-bold text-[var(--agf-ink)]"
            >
              Isi QR resi valid
            </button>
            <button
              type="button"
              onClick={() => setKode("AGF-BCH-20261207-01")}
              className="min-h-[36px] rounded-full bg-[var(--agf-error-tint)] px-3 text-sm font-bold text-[var(--agf-ink)]"
            >
              Isi QR batch (ditolak)
            </button>
          </div>
        </div>
      </form>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-xl border p-4 ${
            feedback.type === "error"
              ? "border-[var(--agf-error)] bg-[var(--agf-error-tint)]"
              : "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle
              className="mt-0.5 h-6 w-6 shrink-0 text-[var(--agf-error)]"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-[var(--agf-success)]"
              aria-hidden="true"
            />
          )}
          <div>
            <p className="text-base font-bold text-[var(--agf-ink)]">{feedback.title}</p>
            <p className="mt-1 text-sm text-[var(--agf-ink)]">{feedback.detail}</p>
          </div>
        </div>
      )}
    </div>
  );
}
