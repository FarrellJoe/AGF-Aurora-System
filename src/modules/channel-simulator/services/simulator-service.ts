import {
  assertCanRunSimulatorOnToko,
  assertHasRole,
  assertTokoAccess,
} from "@/modules/auth-access/domain/policies";
import type { AuthenticatedActor } from "@/modules/auth-access/domain/types";
import { AppError, Errors } from "@/shared/errors/app-error";
import type { IngestRunnerPort, SimulatorRepository } from "../domain/ports";
import type { SimRunRecord, StartSimulatorRunInput } from "../domain/types";

export class SimulatorService {
  constructor(
    private readonly repo: SimulatorRepository,
    private readonly ingestRunner: IngestRunnerPort,
    private readonly clock: { now: () => Date } = { now: () => new Date() },
  ) {}

  /**
   * POST /simulator/runs (PRD 6.1, 12.2.1, UAT-11).
   * - Hanya Owner dan Demo Tester.
   * - Demo Tester ditolak di toko produksi (mode_uji = false) dengan 403 FORBIDDEN_SCOPE.
   * - Pencegahan run ganda per toko: 409 RUN_IN_PROGRESS.
   */
  async startRun(
    actor: AuthenticatedActor,
    input: StartSimulatorRunInput,
  ): Promise<SimRunRecord> {
    assertHasRole(actor, ["owner", "demo_tester"]);

    const toko = await this.repo.findTokoByKanalAndKode(input.kanal, input.tokoKode);
    if (!toko || !toko.aktif) {
      throw Errors.validationFailed("Toko tidak ditemukan atau tidak aktif.", [
        { field: "toko_kode", issue: "Toko tidak aktif." },
      ]);
    }

    // UAT-11: Demo Tester di toko produksi → 403 FORBIDDEN_SCOPE
    assertCanRunSimulatorOnToko(actor, toko);

    // Pencegahan run ganda (PRD 12.2.1): 409 RUN_IN_PROGRESS
    const activeRun = await this.repo.findRunningRunByTokoId(toko.id);
    if (activeRun) {
      throw new AppError(
        409,
        "RUN_IN_PROGRESS",
        "Sinkronisasi untuk toko ini masih berjalan.",
        [{ field: "run_id", issue: activeRun.id }],
      );
    }

    const now = this.clock.now();
    const seed = input.seed ?? Math.floor(now.getTime() / 1000) % 100_000;
    const created = await this.repo.createSimRun({
      tokoId: toko.id,
      dipicuOleh: actor.penggunaId,
      skenario: input.skenario,
      seed,
      mulaiAt: now,
    });

    try {
      const summary = await this.ingestRunner.tarikPesanan({
        kanal: input.kanal,
        tokoKode: input.tokoKode,
        runId: created.id,
        skenario: input.skenario,
        jumlah: input.jumlah,
        seed,
      });

      const finished = await this.repo.completeSimRun({
        runId: created.id,
        status: "selesai",
        jumlahBaru: summary.baru,
        jumlahDuplikat: summary.duplikat,
        jumlahTinjauan: summary.tinjauan + summary.konflik,
        jumlahGagal: summary.gagal,
        selesaiAt: this.clock.now(),
      });

      await this.repo.writeAudit({
        pelakuId: actor.penggunaId,
        aksi: "simulator.run_completed",
        ref: `sim_run:${finished.id}`,
        perubahan: {
          kanal: input.kanal,
          toko_kode: input.tokoKode,
          skenario: input.skenario,
          mode_uji: toko.modeUji,
          baru: finished.jumlahBaru,
          duplikat: finished.jumlahDuplikat,
          tinjauan: finished.jumlahTinjauan,
        },
        waktu: this.clock.now(),
      });

      return finished;
    } catch (err) {
      await this.repo.completeSimRun({
        runId: created.id,
        status: "gagal",
        jumlahBaru: 0,
        jumlahDuplikat: 0,
        jumlahTinjauan: 0,
        jumlahGagal: input.jumlah,
        selesaiAt: this.clock.now(),
      });
      throw err;
    }
  }

  async getRunById(actor: AuthenticatedActor, runId: number): Promise<SimRunRecord> {
    assertHasRole(actor, ["owner", "demo_tester"]);
    const run = await this.repo.findSimRunById(runId);
    if (!run) {
      throw Errors.notFound("Riwayat run simulator tidak ditemukan.");
    }
    assertTokoAccess(actor, run.tokoId, "not_found");
    return run;
  }

  async listRuns(actor: AuthenticatedActor): Promise<SimRunRecord[]> {
    assertHasRole(actor, ["owner", "demo_tester"]);
    const isOnlyDemoTester =
      actor.peran.length > 0 && actor.peran.every((r) => r === "demo_tester");
    return this.repo.listSimRuns(actor.tokoScope, isOnlyDemoTester);
  }
}
