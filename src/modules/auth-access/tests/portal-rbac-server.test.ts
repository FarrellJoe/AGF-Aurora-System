import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as simulatorGatePost } from "@/app/api/v1/staf/simulator/route";
import {
  DEMO_ACCOUNTS,
  canAccessStafRoute,
  getNavigationForSession,
} from "../domain/portal-rbac";
import type { StaffSession } from "../domain/types";
import { buildPortalWorkspaceSummary } from "../services/portal-summary-service";
import {
  authenticateDemoAccount,
  signStaffSessionToken,
  switchSessionAssignment,
} from "../services/staff-session-service";
import { STAFF_SESSION_COOKIE_NAME } from "../services/http-auth";
import { Argon2PasswordHasher } from "../adapters/argon2-hasher";
import { JoseTokenSigner } from "../adapters/jwt-signer";
import { AuthService } from "../services/auth-service";
import type { AuditWriter, AuthRepository, Clock } from "../domain/ports";
import {
  createDemoOpnameSession,
  decideDemoOpnameSession,
  getDemoInventoryWorkspace,
  resetDemoInventoryState,
  submitDemoOpnameSession,
  updateDemoOpnameLine,
} from "@/modules/inventory/services/demo-inventory-service";
import {
  exportDemoFinanceCsv,
  getDemoFinanceWorkspace,
  resetDemoFinanceState,
  toggleDemoPeriodStatus,
} from "@/modules/finance/services/demo-finance-service";
import {
  getDemoProductionWorkspace,
  resetDemoProductionState,
  runDemoBatchAction,
} from "@/modules/production/services/demo-production-service";
import {
  getDemoReturnWorkspace,
  resetDemoReturnState,
  runDemoReturnAction,
} from "@/modules/order-management/services/demo-return-service";

function demoSessionById(id: string): StaffSession {
  const acc = DEMO_ACCOUNTS.find((a) => a.id === id);
  if (!acc) throw new Error(`Demo account ${id} tidak ditemukan`);
  return authenticateDemoAccount(acc.email, acc.password);
}

describe("portal staf · otorisasi server, pemisahan demo/live, dan alur prioritas", () => {
  beforeEach(() => {
    resetDemoInventoryState();
    resetDemoProductionState();
    resetDemoFinanceState();
    resetDemoReturnState();
  });

  it("menolak akun demo pada layanan login LIVE (isolasi demo vs live)", async () => {
    const emptyRepo: AuthRepository & AuditWriter = {
      findPenggunaByLogin: async () => null,
      findPenggunaById: async () => null,
      findPenugasanByPenggunaId: async () => [],
      findRecentFailedLogins: async () => [],
      recordFailedLogin: async () => {},
      clearFailedLogins: async () => {},
      createSesi: async () => {
        throw new Error("not used");
      },
      findSesiByRefreshHash: async () => null,
      revokeSesiById: async () => {},
      revokeAllSesiForPengguna: async () => {},
      listTokoByScope: async () => [],
      findTokoById: async () => null,
      write: async () => {},
    };
    const clock: Clock = { now: () => new Date("2026-12-15T01:00:00Z") };
    const authService = new AuthService({
      repo: emptyRepo,
      audit: emptyRepo,
      hasher: new Argon2PasswordHasher(),
      signer: new JoseTokenSigner({
        secret: "test-secret-minimal-32-karakter-panjangnya",
        issuer: "test",
        accessTtlSeconds: 900,
      }),
      clock,
      refreshTokenTtlDays: 7,
    });

    await expect(
      authService.login("owner.demo@agf.test", "DemoOwner!2026"),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN_SCOPE",
    });

    await expect(
      authService.login("gudang.agf.demo@agf.test", "DemoGudang!2026"),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN_SCOPE",
    });
  });

  it("menu dan rute hanya menampilkan modul yang berhak; Gudang tidak melihat Keuangan atau zona lain", () => {
    const gudangAgf = demoSessionById("demo-gudang-agf");
    const finance = demoSessionById("demo-finance");
    const tester = demoSessionById("demo-tester");

    // Gudang tidak melihat Keuangan atau Simulator
    const navGudang = getNavigationForSession(gudangAgf).map((n) => n.href);
    expect(navGudang).toContain("/staf/stok-opname");
    expect(navGudang).not.toContain("/staf/keuangan");
    expect(navGudang).not.toContain("/staf/simulator");
    expect(canAccessStafRoute(gudangAgf, "/staf/keuangan")).toBe(false);

    // Server menolak Gudang membuka Keuangan
    expect(() => getDemoFinanceWorkspace(gudangAgf)).toThrowError(/Akses ditolak/);

    // Server menolak Gudang AGF-JADI membaca zona AUR-WIP
    expect(() => getDemoInventoryWorkspace(gudangAgf, "AUR-WIP")).toThrowError(/zona AUR-WIP/);

    // Payload Gudang AGF-JADI hanya berisi item AGF-JADI dan TIDAK mengandung field HPP
    const invGudang = getDemoInventoryWorkspace(gudangAgf);
    expect(invGudang.canViewHpp).toBe(false);
    expect(invGudang.items.every((i) => i.zonaKode === "AGF-JADI")).toBe(true);
    expect(invGudang.items.every((i) => !("hpp" in i))).toBe(true);

    // Finance hanya melihat Keuangan & Retur (tanpa Stok/Produksi/Simulator)
    const navFin = getNavigationForSession(finance).map((n) => n.href);
    expect(navFin).toContain("/staf/keuangan");
    expect(navFin).not.toContain("/staf/stok-opname");
    expect(navFin).not.toContain("/staf/produksi");

    // Penguji hanya melihat Simulator
    const navTester = getNavigationForSession(tester).map((n) => n.href);
    expect(navTester).toEqual(["/staf/portal", "/staf/simulator"]);
  });

  it("beranda Owner adalah Antrean keputusan (tanpa payout operasional), Finance adalah Antrean rekonsiliasi", () => {
    const owner = demoSessionById("demo-owner");
    const finance = demoSessionById("demo-finance");
    const gudang = demoSessionById("demo-gudang-agf");

    const ownerSummary = buildPortalWorkspaceSummary(owner);
    expect(ownerSummary.headingBeranda).toBe("Antrean keputusan");
    expect(ownerSummary.tasks.map((t) => t.id)).toEqual([
      "owner-koreksi-stok",
      "owner-refund",
      "owner-periode",
    ]);

    const finSummary = buildPortalWorkspaceSummary(finance);
    expect(finSummary.headingBeranda).toBe("Antrean rekonsiliasi");
    expect(finSummary.tasks.map((t) => t.id)).toEqual([
      "fin-payout",
      "fin-bank",
      "fin-refund",
    ]);

    const whSummary = buildPortalWorkspaceSummary(gudang);
    expect(whSummary.headingBeranda).toBe("Tugas hari ini");
    expect(whSummary.zonaKode).toBe("AGF-JADI");
  });

  it("UC-11 & UC-12A/B: pengaju tidak bisa menyetujui koreksi sendiri meski berganti peran ke Owner; approval berulang tidak menambah mutasi kedua", () => {
    const rangkapGudang = demoSessionById("demo-rangkap");
    const ownerLain = demoSessionById("demo-owner");

    // 1. Akun rangkap membuat sesi di zona AGF-JADI sebagai Gudang
    const created = createDemoOpnameSession(rangkapGudang, {
      zonaKode: "AGF-JADI",
      lokasi: "Rak Uji Pemisahan",
    });
    const sessionId = created.sessionId;
    const itemBefore = created.workspace.items.find((i) => i.id === 1)!;
    const saldoAwal = itemBefore.stokSistem;

    // 2. Ubah hitungan fisik (+2) & ajukan dengan alasan + bukti
    updateDemoOpnameLine(rangkapGudang, {
      sessionId,
      itemId: 1,
      stokFisik: saldoAwal + 2,
      catatan: "Selisih +2 saat hitung uji",
    });
    const afterSubmit = submitDemoOpnameSession(rangkapGudang, {
      sessionId,
      alasanPengajuan: "Hasil hitung ulang Rak A1 berbeda 2 pasang",
      buktiRef: "FOTO-UJI-01.jpg",
    });

    // Saldo buku TETAP selama menunggu approval!
    expect(afterSubmit.items.find((i) => i.id === 1)!.stokSistem).toBe(saldoAwal);

    // 3. Akun yang sama berganti peran dari Gudang ke Owner (accountId tetap sama!)
    const rangkapAsOwner = switchSessionAssignment(rangkapGudang, "asg-rangkap-owner");
    expect(rangkapAsOwner.accountId).toBe(rangkapGudang.accountId);

    // Mencoba menyetujui pengajuannya sendiri → DITOLAK server (403 SELF_APPROVAL_FORBIDDEN)
    expect(() =>
      decideDemoOpnameSession(rangkapAsOwner, {
        sessionId,
        decision: "disetujui",
        alasan: "Mencoba meloloskan koreksi sendiri",
      }),
    ).toThrowError(/Pemisahan petugas/);

    // Saldo tetap belum berubah
    expect(getDemoInventoryWorkspace(ownerLain).items.find((i) => i.id === 1)!.stokSistem).toBe(
      saldoAwal,
    );

    // 4. Owner dari akun BERBEDA menyetujui dengan alasan
    const afterApprove = decideDemoOpnameSession(ownerLain, {
      sessionId,
      decision: "disetujui",
      alasan: "Bukti foto terverifikasi, setujui koreksi +2",
    });
    expect(afterApprove.items.find((i) => i.id === 1)!.stokSistem).toBe(saldoAwal + 2);
    const mutationsForSession = afterApprove.mutations.filter((m) =>
      m.sumberRef.startsWith(`OPN-202608-004:`),
    );
    expect(mutationsForSession).toHaveLength(1);

    // 5. Persetujuan berulang DITOLAK (409 ALREADY_DECIDED) dan tidak menambah mutasi kedua
    expect(() =>
      decideDemoOpnameSession(ownerLain, {
        sessionId,
        decision: "disetujui",
        alasan: "Coba setujui dua kali",
      }),
    ).toThrowError(/sudah berstatus/);
    expect(
      getDemoInventoryWorkspace(ownerLain).mutations.filter((m) =>
        m.sumberRef.startsWith(`OPN-202608-004:`),
      ),
    ).toHaveLength(1);
  });

  it("Finance tidak menerima HPP/margin di API maupun CSV export dan tidak boleh menutup periode", () => {
    const finance = demoSessionById("demo-finance");
    const owner = demoSessionById("demo-owner");

    const finDto = getDemoFinanceWorkspace(finance);
    expect(finDto.canViewOwnerFinancials).toBe(false);
    expect(finDto.ownerCombinedRecap).toBeUndefined();
    expect(finDto.ownerEntries).toBeUndefined();
    expect(finDto.opsEntries.every((e) => !("hpp" in e))).toBe(true);

    // CSV Finance tidak memuat kolom HPP / Gross Profit
    const finCsv = exportDemoFinanceCsv(finance);
    expect(finCsv.csv).not.toContain("HPP");
    expect(finCsv.csv).not.toContain("Gross Profit");

    // CSV Owner memuat kolom HPP & Gross Profit
    const ownerCsv = exportDemoFinanceCsv(owner);
    expect(ownerCsv.csv).toContain("HPP");
    expect(ownerCsv.csv).toContain("Gross Profit");

    // Finance ditolak menutup periode
    expect(() =>
      toggleDemoPeriodStatus(finance, {
        periode: "2026-08",
        alasan: "Coba tutup periode sebagai Finance",
      }),
    ).toThrowError(/Owner/);
  });

  it("UC-19 & UC-20A/B: Finance hanya bisa memproses refund yang sudah disetujui Owner", () => {
    const finance = demoSessionById("demo-finance");
    const owner = demoSessionById("demo-owner");

    // Kasus #1 berstatus `menunggu_keputusan_owner` → Finance DITOLAK memprosesnya!
    expect(() =>
      runDemoReturnAction(finance, {
        id: 1,
        action: "finance_proses_refund",
        referensiTransfer: "TRF-ILEGAL-01",
      }),
    ).toThrowError(/Disetujui Owner/);

    // Finance juga ditolak menyetujui refund
    expect(() =>
      runDemoReturnAction(finance, {
        id: 1,
        action: "owner_putuskan_refund",
        keputusan: "disetujui",
        nominalDisetujui: 45000,
        alasan: "Coba setujui sendiri",
      }),
    ).toThrowError(/tidak berwenang/);

    // Kasus #2 sudah `disetujui_owner` → Finance berhasil membayar dengan referensi transfer
    const afterPay = runDemoReturnAction(finance, {
      id: 2,
      action: "finance_proses_refund",
      referensiTransfer: "TRF-BCA-202608-002",
    });
    const case2 = afterPay.cases.find((c) => c.id === 2)!;
    expect(case2.statusDana).toBe("selesai_dibayar");
    expect(case2.referensiTransfer).toBe("TRF-BCA-202608-002");

    // Owner memutuskan kasus #1 → baru setelah itu Finance bisa membayarnya
    runDemoReturnAction(owner, {
      id: 1,
      action: "owner_putuskan_refund",
      keputusan: "disetujui",
      nominalDisetujui: 45000,
      alasan: "Disetujui sebagian 1 pasang cacat sesuai QC",
    });
    const afterPay1 = runDemoReturnAction(finance, {
      id: 1,
      action: "finance_proses_refund",
      referensiTransfer: "TRF-BCA-202608-001",
    });
    expect(afterPay1.cases.find((c) => c.id === 1)!.statusDana).toBe("selesai_dibayar");

    // Pastikan workspace Finance tidak membocorkan kasus yang masih mentah
    const finReturns = getDemoReturnWorkspace(finance);
    expect(finReturns.cases.every((c) => c.statusDana !== "menunggu_inspeksi")).toBe(true);
  });

  it("Produksi: menegakkan pemisahan Rajut → Finishing → QC → Finishing → Gudang dan tanpa HPP untuk non-Owner", () => {
    const rajut = demoSessionById("demo-rajut");
    const finishing = demoSessionById("demo-finishing");
    const qc = demoSessionById("demo-qc");
    const gudangAgf = demoSessionById("demo-gudang-agf");
    const gudangAurora = demoSessionById("demo-gudang-aurora");

    // Non-owner tidak menerima HPP di payload produksi
    const prodFin = getDemoProductionWorkspace(finishing);
    expect(prodFin.canViewHpp).toBe(false);
    expect(prodFin.batches.every((b) => !("hpp" in b))).toBe(true);

    // Batch #2 berstatus `dilepas` → Rajut, Finishing, QC, dan Gudang AUR-WIP ditolak terima gudang
    for (const s of [rajut, finishing, qc, gudangAurora]) {
      expect(() =>
        runDemoBatchAction(s, {
          batchId: 2,
          aksi: "terima_gudang",
          data: { qty: 22 },
        }),
      ).toThrow();
    }

    // Gudang AGF-JADI berhasil mengonfirmasi terima batch #2 dan menambah stok
    const beforeStok = getDemoInventoryWorkspace(gudangAgf).items.find((i) => i.id === 14)!
      .stokSistem;
    const res = runDemoBatchAction(gudangAgf, {
      batchId: 2,
      aksi: "terima_gudang",
      data: { qty: 22 },
      catatan: "Diterima utuh di Rak D1",
    });
    expect(res.batch.tahap).toBe("diterima_gudang");
    const afterStok = getDemoInventoryWorkspace(gudangAgf).items.find((i) => i.id === 14)!
      .stokSistem;
    expect(afterStok).toBe(beforeStok + 22);
  });

  it("Sesi LIVE tidak pernah disajikan data demo sintetis", () => {
    const liveSession: StaffSession = {
      accountId: 1,
      login: "staff.live@agf.id",
      nama: "Staf Live",
      mode: "live",
      activeAssignmentId: "live-1-owner",
      assignments: [
        {
          id: "live-1-owner",
          peran: "owner",
          labelPeran: "Owner",
          zonaKode: null,
          zonaLabel: "Semua zona",
          tokoScope: null,
          aktif: true,
        },
      ],
    };

    const summary = buildPortalWorkspaceSummary(liveSession);
    expect(summary.dataTersedia).toBe(false);
    expect(summary.tasks).toEqual([]);

    expect(() => getDemoInventoryWorkspace(liveSession)).toThrowError(/LIVE_MODULE_UNAVAILABLE|belum dihubungkan/);
    expect(() => getDemoFinanceWorkspace(liveSession)).toThrowError(/belum dihubungkan/);
  });

  it("Simulator menolak toko non-uji (live) di server", async () => {
    const tester = demoSessionById("demo-tester");
    const signed = await signStaffSessionToken(tester);

    const badReq = new NextRequest("http://localhost:3001/api/v1/staf/simulator", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `${STAFF_SESSION_COOKIE_NAME}=${signed.token}`,
      },
      body: JSON.stringify({
        kanal: "shopee",
        toko_kode: "agf-official-shopee",
        skenario: "normal",
        jumlah: 5,
      }),
    });
    const badRes = await simulatorGatePost(badReq);
    expect(badRes.status).toBe(403);

    const okReq = new NextRequest("http://localhost:3001/api/v1/staf/simulator", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `${STAFF_SESSION_COOKIE_NAME}=${signed.token}`,
      },
      body: JSON.stringify({
        kanal: "shopee",
        toko_kode: "agf-sim-shopee",
        skenario: "normal",
        jumlah: 5,
      }),
    });
    const okRes = await simulatorGatePost(okReq);
    expect(okRes.status).toBe(200);
  });
});
