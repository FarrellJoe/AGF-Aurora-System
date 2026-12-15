"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, FlaskConical, Play } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ChannelBadge } from "@/components/ui/channel-badge";
import type {
  KanalSimulasi,
  SimSkenario,
} from "@/modules/channel-ingest/domain/entities";
import { demoListRuns, demoRunSimulator } from "@/shared/demo/demo-store";

const KANAL_OPTIONS: readonly KanalSimulasi[] = ["shopee", "tiktok", "tokopedia"];
const SKENARIO_OPTIONS: readonly SimSkenario[] = [
  "normal",
  "duplikat",
  "sku_tak_dikenal",
  "batal",
  "belum_dibayar",
  "instant_sameday",
  "konflik_payload",
];

interface SimRunRow {
  id: number;
  kanal: string;
  tokoKode: string;
  skenario: string;
  seed: number;
  jumlahBaru: number;
  jumlahDuplikat: number;
  jumlahTinjauan: number;
  jumlahGagal: number;
  status: string;
  mulaiAt: string;
}

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = window.sessionStorage.getItem("agf_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function SimulatorKanalPage() {
  const [kanal, setKanal] = useState<KanalSimulasi>("shopee");
  const [tokoKode, setTokoKode] = useState("agf-sim-shopee");
  const [skenario, setSkenario] = useState<SimSkenario>("normal");
  const [jumlah, setJumlah] = useState(5);
  const [seed, setSeed] = useState("42");
  const [running, setRunning] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const runsQuery = useQuery<{ data: SimRunRow[] }>({
    queryKey: ["simulator-runs"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/v1/simulator/runs", { headers: getAuthHeaders() });
        if (res.ok) {
          setIsDemoMode(false);
          return (await res.json()) as { data: SimRunRow[] };
        }
      } catch {
        // fallback ke demo store
      }
      setIsDemoMode(true);
      return { data: demoListRuns() };
    },
  });

  function handleKanalChange(nextKanal: KanalSimulasi) {
    setKanal(nextKanal);
    setTokoKode(`agf-sim-${nextKanal}`);
  }

  async function handleRun(e: FormEvent) {
    e.preventDefault();
    if (running) return;
    setRunning(true);
    setFeedback(null);

    try {
      // Validasi izin & batas toko uji di server terlebih dahulu
      const gateRes = await fetch("/api/v1/staf/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kanal,
          toko_kode: tokoKode.trim(),
          skenario,
          jumlah: Number(jumlah),
          ...(seed.trim() ? { seed: Number(seed) } : {}),
        }),
      });
      if (!gateRes.ok) {
        const gateErr = (await gateRes.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setFeedback({
          ok: false,
          message:
            gateErr?.error?.message ??
            "Simulator ditolak oleh server. Pastikan hanya menggunakan toko uji.",
        });
        return;
      }

      if (isDemoMode) {
        const run = demoRunSimulator({
          kanal,
          tokoKode: tokoKode.trim(),
          skenario,
          jumlah: Number(jumlah),
          seed: seed.trim() ? Number(seed) : 42,
        });
        setFeedback({
          ok: true,
          message: `Run #${run.id} selesai: ${run.jumlahBaru} baru, ${run.jumlahDuplikat} duplikat, ${run.jumlahTinjauan} tinjauan.`,
        });
        await runsQuery.refetch();
        return;
      }

      const res = await fetch("/api/v1/simulator/runs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          kanal,
          toko_kode: tokoKode.trim(),
          skenario,
          jumlah: Number(jumlah),
          ...(seed.trim() ? { seed: Number(seed) } : {}),
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        run_id?: number;
        jumlah_baru?: number;
        jumlah_duplikat?: number;
        jumlah_tinjauan?: number;
        error?: { message?: string };
      } | null;

      if (res.ok) {
        setFeedback({
          ok: true,
          message: `Run #${json?.run_id} selesai: ${json?.jumlah_baru ?? 0} baru, ${json?.jumlah_duplikat ?? 0} duplikat, ${json?.jumlah_tinjauan ?? 0} tinjauan.`,
        });
        await runsQuery.refetch();
      } else {
        setFeedback({
          ok: false,
          message: json?.error?.message ?? "Gagal menjalankan simulator.",
        });
      }
    } finally {
      setRunning(false);
    }
  }

  const runs = runsQuery.data?.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-[var(--agf-ink-muted)]">
          AGF / E-Commerce / <span className="font-bold text-[var(--agf-ink)]">Simulator kanal</span>
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-[var(--agf-ink)]">
          Simulator kanal pesanan
        </h1>
        <p className="mt-1 text-base text-[var(--agf-ink-muted)]">
          Hasilkan pesanan uji dari Shopee, TikTok, dan Tokopedia secara deterministik
          (hanya peran Owner dan Demo Tester).
        </p>
      </div>

      <form
        onSubmit={handleRun}
        className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs md:grid-cols-2 lg:grid-cols-3"
      >
        <div>
          <label
            htmlFor="sim-kanal"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Kanal marketplace
          </label>
          <select
            id="sim-kanal"
            value={kanal}
            onChange={(e) => handleKanalChange(e.target.value as KanalSimulasi)}
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          >
            {KANAL_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {k.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sim-toko"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Kode toko simulasi
          </label>
          <input
            id="sim-toko"
            type="text"
            value={tokoKode}
            onChange={(e) => setTokoKode(e.target.value)}
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          />
        </div>

        <div>
          <label
            htmlFor="sim-skenario"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Skenario uji
          </label>
          <select
            id="sim-skenario"
            value={skenario}
            onChange={(e) => setSkenario(e.target.value as SimSkenario)}
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          >
            {SKENARIO_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sim-jumlah"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Jumlah pesanan (1–500)
          </label>
          <input
            id="sim-jumlah"
            type="number"
            min={1}
            max={500}
            value={jumlah}
            onChange={(e) => setJumlah(Number(e.target.value))}
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          />
        </div>

        <div>
          <label
            htmlFor="sim-seed"
            className="mb-1 block text-sm font-bold text-[var(--agf-ink)]"
          >
            Seed deterministik (opsional)
          </label>
          <input
            id="sim-seed"
            type="number"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            className="h-14 w-full rounded-lg border border-[var(--agf-border)] bg-[var(--agf-surface)] px-4 text-base text-[var(--agf-ink)]"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={running}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--agf-cta)] px-6 text-base font-bold text-[var(--agf-ink)] transition-colors hover:bg-[var(--agf-cta-hover)] hover:text-white disabled:opacity-50"
          >
            <Play className="h-5 w-5" aria-hidden="true" />
            <span>{running ? "Menyinkronkan…" : "Jalankan simulasi"}</span>
          </button>
        </div>
      </form>

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`flex items-center gap-3 rounded-xl border p-4 ${
            feedback.ok
              ? "border-[var(--agf-success)] bg-[var(--agf-success-tint)]"
              : "border-[var(--agf-error)] bg-[var(--agf-error-tint)]"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2
              className="h-6 w-6 shrink-0 text-[var(--agf-success)]"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="h-6 w-6 shrink-0 text-[var(--agf-error)]"
              aria-hidden="true"
            />
          )}
          <p className="text-base font-bold text-[var(--agf-ink)]">{feedback.message}</p>
        </div>
      )}

      <section className="rounded-xl border border-[var(--agf-border)] bg-[var(--agf-surface)] p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-6 w-6 text-[var(--agf-ink)]" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-[var(--agf-ink)]">
            Riwayat run simulator
          </h2>
        </div>

        {runs.length === 0 ? (
          <p className="mt-4 text-base text-[var(--agf-ink-muted)]">
            Belum ada riwayat run simulator. Jalankan skenario di atas untuk memulai.
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {runs.map((run) => (
              <div
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--agf-border)] bg-[var(--agf-canvas)]/60 p-4"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <ChannelBadge kanal={run.kanal} size="sm" />
                    <p className="text-base font-bold text-[var(--agf-ink)]">
                      Run #{run.id} · {run.tokoKode}
                    </p>
                  </div>
                  <p className="text-sm text-[var(--agf-ink-muted)]">
                    Skenario: {run.skenario} · Seed: {run.seed}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-success)] px-3.5 text-sm font-bold text-[var(--agf-ink)]">
                    Baru: {run.jumlahBaru}
                  </span>
                  <span className="inline-flex h-9 items-center rounded-full border border-[var(--agf-border)] bg-[var(--agf-surface)] px-3.5 text-sm font-bold text-[var(--agf-ink)]">
                    Duplikat: {run.jumlahDuplikat}
                  </span>
                  <span className="inline-flex h-9 items-center rounded-full bg-[var(--agf-warning)] px-3.5 text-sm font-bold text-[var(--agf-ink)]">
                    Tinjauan: {run.jumlahTinjauan}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
