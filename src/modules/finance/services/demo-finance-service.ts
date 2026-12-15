import {
  canAccessFinanceModule,
  canManagePeriods,
  canReconcilePayoutOrBank,
  canViewHppAndMargin,
  getActiveAssignment,
} from "@/modules/auth-access/domain/portal-rbac";
import type { StaffSession } from "@/modules/auth-access/domain/types";
import { AppError, Errors } from "@/shared/errors/app-error";
import {
  buildFinanceCsvExport,
  buildFinanceOpsCsvExport,
  computeCombinedRecap,
  computeExpectedNett,
  type AccountingPeriod,
  type BankMutationEntry,
  type CombinedRecapSummary,
  type ExpenseEntry,
  type KanalKeuangan,
  type PayoutEntry,
  type PayoutOpsEntry,
  type StatusPencairan,
} from "../domain/reconciliation";

export interface FinanceWorkspaceState {
  periodeAktif: string;
  entries: PayoutEntry[];
  bankMutations: BankMutationEntry[];
  expenses: ExpenseEntry[];
  periods: AccountingPeriod[];
  nextId: number;
  nextBankId: number;
  nextExpenseId: number;
}

export interface FinanceWorkspaceDto {
  mode: "demo";
  canViewOwnerFinancials: boolean;
  canManagePeriods: boolean;
  periodeAktif: string;
  /** Hanya terisi untuk Owner (berisi HPP, Gross Profit, Margin). Undefined untuk Finance! */
  ownerCombinedRecap?: CombinedRecapSummary;
  /** Hanya terisi untuk Owner */
  ownerEntries?: PayoutEntry[];
  /** Terisi untuk Finance (tanpa HPP/margin) dan juga tersedia bagi Owner */
  opsEntries: PayoutOpsEntry[];
  bankMutations: BankMutationEntry[];
  expenses: ExpenseEntry[];
  periods: AccountingPeriod[];
  ringkasanOperasional: {
    belumCocokPayoutCount: number;
    belumCocokPayoutGross: number;
    belumCocokBankCount: number;
    totalBebanPeriode: number;
  };
}

function createInitialFinanceState(): FinanceWorkspaceState {
  const entries: PayoutEntry[] = [
    {
      id: 1,
      noPesanan: "26080169W6R3Y0",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-01",
      tanggalCair: "2026-08-06",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Paket 5 - Casual (Osiris, Mono Capito, Velocity, NBS, Pinin)",
      grossSales: 83210,
      potongan: {
        biayaAdminKomisi: -8487,
        biayaLayananDanXtra: -5659,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -2771,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 65043,
      hpp: 23600,
      kerugianHilang: 0,
      catatan: "Cair ke Saldo Penjual · Normal Order",
    },
    {
      id: 2,
      noPesanan: "260828H862ACR8",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-28",
      tanggalCair: "2026-08-31",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Navy Playground x1, Mono Sprinkles x1",
      grossSales: 61234,
      potongan: {
        biayaAdminKomisi: -6246,
        biayaLayananDanXtra: -4164,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -2039,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 47535,
      hpp: 10800,
      kerugianHilang: 0,
      catatan: "Dana Cair Bulan Ini · Saldo Penjual",
    },
    {
      id: 3,
      noPesanan: "260829SHP99102",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-29",
      tanggalCair: null,
      statusPencairan: "pending_bulan_depan",
      ringkasanItem: "Paket 3 - Casual (Velocity, Cotton Candy, TryTriangle)",
      grossSales: 112500,
      potongan: {
        biayaAdminKomisi: -11475,
        biayaLayananDanXtra: -7650,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -3750,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: -5000,
      },
      nettDiterima: 83375,
      hpp: 14000,
      kerugianHilang: 0,
      catatan: "Dana Cair Bulan Depan (pencairan awal September)",
    },
    {
      id: 4,
      noPesanan: "260830UNMATCH9",
      kanal: "shopee",
      periode: "2026-08",
      tanggalOrder: "2026-08-30",
      tanggalCair: null,
      statusPencairan: "belum_cocok",
      ringkasanItem: "Wudhu Hitam x2, Wudhu Navy x1",
      grossSales: 96000,
      potongan: {
        biayaAdminKomisi: -9792,
        biayaLayananDanXtra: -6528,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: -3200,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 75230,
      hpp: 13500,
      kerugianHilang: 0,
      catatan: "Selesai kirim · menunggu pencocokan laporan Dana Cair",
    },
    {
      id: 5,
      noPesanan: "585311876016866682",
      kanal: "tiktok_tokopedia",
      periode: "2026-08",
      tanggalOrder: "2026-08-01",
      tanggalCair: "2026-08-07",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "TryTriangle + Plain Set 1",
      grossSales: 42375,
      potongan: {
        biayaAdminKomisi: -6530,
        biayaLayananDanXtra: -2458,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: -990,
        voucherDanLainnya: 0,
      },
      nettDiterima: 31147,
      hpp: 18200,
      kerugianHilang: 0,
      catatan: "Income TikTok Bulan Ini · Selesai",
    },
    {
      id: 6,
      noPesanan: "585819195905180999",
      kanal: "tiktok_tokopedia",
      periode: "2026-08",
      tanggalOrder: "2026-08-30",
      tanggalCair: null,
      statusPencairan: "belum_cocok",
      ringkasanItem: "AGF True Black x2, Color Shape Mini x1",
      grossSales: 88000,
      potongan: {
        biayaAdminKomisi: -11200,
        biayaLayananDanXtra: -4400,
        biayaProsesPesanan: -1250,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: -990,
        voucherDanLainnya: 0,
      },
      nettDiterima: 70160,
      hpp: 12400,
      kerugianHilang: 0,
      catatan: "Selisih payout TikTok Shop menunggu alokasi Finance",
    },
    {
      id: 7,
      noPesanan: "WA-202608-001",
      kanal: "whatsapp_offline",
      periode: "2026-08",
      tanggalOrder: "2026-08-18",
      tanggalCair: "2026-08-18",
      statusPencairan: "cair_bulan_ini",
      ringkasanItem: "Velocity x4, Osiris x2 (Transfer BCA langsung)",
      grossSales: 240000,
      potongan: {
        biayaAdminKomisi: 0,
        biayaLayananDanXtra: 0,
        biayaProsesPesanan: 0,
        biayaIklanDanAms: 0,
        selisihOngkirDanSubsidi: 0,
        voucherDanLainnya: 0,
      },
      nettDiterima: 240000,
      hpp: 30800,
      kerugianHilang: 0,
      catatan: "Transfer langsung tanpa potongan marketplace",
    },
  ];

  const bankMutations: BankMutationEntry[] = [
    {
      id: 1,
      tanggal: "2026-08-06",
      rekening: "BCA Operasional AGF (****4821)",
      referensiBank: "TRSF-SHP-260806-01",
      deskripsi: "Settlement Shopee Batch 06/08",
      nominal: 65043,
      status: "cocok",
      payoutEntryId: 1,
      dicocokkanOleh: "Akun Uji Finance",
      dicocokkanPada: "2026-08-06T10:15:00.000Z",
    },
    {
      id: 2,
      tanggal: "2026-08-31",
      rekening: "BCA Operasional AGF (****4821)",
      referensiBank: "TRSF-SHP-260831-09",
      deskripsi: "Pencairan Shopee 31/08 (perlu cocokkan)",
      nominal: 75230,
      status: "belum_cocok",
      payoutEntryId: null,
      dicocokkanOleh: null,
      dicocokkanPada: null,
    },
    {
      id: 3,
      tanggal: "2026-08-31",
      rekening: "BCA Operasional AGF (****4821)",
      referensiBank: "TRSF-TTK-260831-04",
      deskripsi: "Settlement TikTok Shop 31/08 (perlu cocokkan)",
      nominal: 70160,
      status: "belum_cocok",
      payoutEntryId: null,
      dicocokkanOleh: null,
      dicocokkanPada: null,
    },
  ];

  const expenses: ExpenseEntry[] = [
    {
      id: 1,
      tanggal: "2026-08-10",
      periode: "2026-08",
      kategori: "packing",
      deskripsi: "Plastik polymailer & stiker label thermal",
      nominal: 185000,
      buktiRef: "INV-PACK-2608-01",
      dicatatOleh: "Akun Uji Finance",
      dicatatOlehAccountId: 9002,
    },
    {
      id: 2,
      tanggal: "2026-08-14",
      periode: "2026-08",
      kategori: "obras_makloon",
      deskripsi: "Pembayaran jasa obras Mitra A (48 pasang)",
      nominal: 96000,
      buktiRef: "NOTA-OBR-2608-04",
      dicatatOleh: "Akun Uji Finance",
      dicatatOlehAccountId: 9002,
    },
  ];

  const periods: AccountingPeriod[] = [
    {
      periode: "2026-08",
      label: "Agustus 2026",
      status: "terbuka",
      diubahTerakhirAt: "2026-08-01T00:00:00.000Z",
      diubahOleh: "Sistem",
      riwayat: [],
    },
    {
      periode: "2026-07",
      label: "Juli 2026",
      status: "tertutup",
      diubahTerakhirAt: "2026-08-02T11:00:00.000Z",
      diubahOleh: "Akun Uji Owner",
      riwayat: [
        {
          waktu: "2026-08-02T11:00:00.000Z",
          aksi: "tutup_periode",
          akunId: 9001,
          akunNama: "Akun Uji Owner",
          peranAktif: "owner",
          alasan: "Rekonsiliasi payout & mutasi bank Juli 2026 selesai",
          statusSebelum: "terbuka",
          statusSesudah: "tertutup",
        },
      ],
    },
  ];

  return {
    periodeAktif: "2026-08",
    entries,
    bankMutations,
    expenses,
    periods,
    nextId: 8,
    nextBankId: 4,
    nextExpenseId: 3,
  };
}

const globalForFin = globalThis as typeof globalThis & {
  __agfDemoFinanceState?: FinanceWorkspaceState;
};

function getState(): FinanceWorkspaceState {
  if (!globalForFin.__agfDemoFinanceState) {
    globalForFin.__agfDemoFinanceState = createInitialFinanceState();
  }
  return globalForFin.__agfDemoFinanceState;
}

export function resetDemoFinanceState(): FinanceWorkspaceState {
  globalForFin.__agfDemoFinanceState = createInitialFinanceState();
  return globalForFin.__agfDemoFinanceState;
}

function assertDemoMode(session: StaffSession): void {
  if (session.mode !== "demo") {
    throw new AppError(
      501,
      "LIVE_MODULE_UNAVAILABLE",
      "Backend PostgreSQL live untuk modul Keuangan belum dihubungkan. Data demo tidak ditampilkan pada sesi live.",
    );
  }
}

function stripOwnerFields(entry: PayoutEntry): PayoutOpsEntry {
  return {
    id: entry.id,
    noPesanan: entry.noPesanan,
    kanal: entry.kanal,
    periode: entry.periode,
    tanggalOrder: entry.tanggalOrder,
    tanggalCair: entry.tanggalCair,
    statusPencairan: entry.statusPencairan,
    ringkasanItem: entry.ringkasanItem,
    grossSales: entry.grossSales,
    potongan: { ...entry.potongan },
    nettDiterima: entry.nettDiterima,
    catatan: entry.catatan,
  };
}

export function getDemoFinanceWorkspace(session: StaffSession): FinanceWorkspaceDto {
  assertDemoMode(session);
  if (!canAccessFinanceModule(session)) {
    throw Errors.forbiddenRole(
      "Akses ditolak: hanya Owner dan Finance yang dapat mengakses ruang kerja Keuangan.",
    );
  }

  const state = getState();
  const isOwner = canViewHppAndMargin(session);
  const opsEntries = state.entries.map(stripOwnerFields);
  const belumCocokPayouts = opsEntries.filter((e) => e.statusPencairan === "belum_cocok");
  const belumCocokBanks = state.bankMutations.filter((b) => b.status === "belum_cocok");
  const totalBebanPeriode = state.expenses
    .filter((ex) => ex.periode === state.periodeAktif)
    .reduce((sum, ex) => sum + ex.nominal, 0);

  const dto: FinanceWorkspaceDto = {
    mode: "demo",
    canViewOwnerFinancials: isOwner,
    canManagePeriods: canManagePeriods(session),
    periodeAktif: state.periodeAktif,
    opsEntries,
    bankMutations: state.bankMutations.map((b) => ({ ...b })),
    expenses: state.expenses.map((ex) => ({ ...ex })),
    periods: state.periods.map((p) => ({ ...p, riwayat: [...p.riwayat] })),
    ringkasanOperasional: {
      belumCocokPayoutCount: belumCocokPayouts.length,
      belumCocokPayoutGross: belumCocokPayouts.reduce((acc, e) => acc + e.grossSales, 0),
      belumCocokBankCount: belumCocokBanks.length,
      totalBebanPeriode,
    },
  };

  // HPP, margin, dan Recap P/L lengkap HANYA dikirim untuk Owner!
  if (isOwner) {
    dto.ownerEntries = state.entries.map((e) => ({ ...e, potongan: { ...e.potongan } }));
    dto.ownerCombinedRecap = computeCombinedRecap(state.entries);
  }

  return dto;
}

export function updateDemoPayoutStatus(
  session: StaffSession,
  input: { id: number; statusPencairan: StatusPencairan; catatan?: string },
): FinanceWorkspaceDto {
  assertDemoMode(session);
  if (!canReconcilePayoutOrBank(session)) {
    throw Errors.forbiddenRole("Hanya Finance atau Owner yang dapat memperbarui status payout.");
  }
  const state = getState();
  const period = state.periods.find((p) => p.periode === state.periodeAktif);
  if (period && period.status === "tertutup") {
    throw Errors.conflict("Periode sudah ditutup. Hubungi Owner untuk membuka kembali periode.");
  }

  const target = state.entries.find((e) => e.id === input.id);
  if (!target) throw Errors.notFound("Entri payout tidak ditemukan.");

  target.statusPencairan = input.statusPencairan;
  target.tanggalCair =
    input.statusPencairan === "cair_bulan_ini" ? new Date().toISOString().slice(0, 10) : null;
  if (input.catatan?.trim()) {
    target.catatan = input.catatan.trim();
  }
  return getDemoFinanceWorkspace(session);
}

export function matchDemoBankMutation(
  session: StaffSession,
  input: { bankId: number; payoutEntryId: number | null },
): FinanceWorkspaceDto {
  assertDemoMode(session);
  if (!canReconcilePayoutOrBank(session)) {
    throw Errors.forbiddenRole("Hanya Finance atau Owner yang dapat mencocokkan mutasi bank.");
  }
  const state = getState();
  const bank = state.bankMutations.find((b) => b.id === input.bankId);
  if (!bank) throw Errors.notFound("Mutasi bank tidak ditemukan.");

  bank.status = "cocok";
  bank.payoutEntryId = input.payoutEntryId;
  bank.dicocokkanOleh = session.nama;
  bank.dicocokkanPada = new Date().toISOString();

  if (input.payoutEntryId !== null) {
    const payout = state.entries.find((e) => e.id === input.payoutEntryId);
    if (payout && payout.statusPencairan === "belum_cocok") {
      payout.statusPencairan = "cair_bulan_ini";
      payout.tanggalCair = bank.tanggal;
      payout.catatan = `Cocok dengan mutasi bank ${bank.referensiBank}`;
    }
  }
  return getDemoFinanceWorkspace(session);
}

export function recordDemoExpense(
  session: StaffSession,
  input: {
    kategori: ExpenseEntry["kategori"];
    deskripsi: string;
    nominal: number;
    buktiRef: string;
  },
): FinanceWorkspaceDto {
  assertDemoMode(session);
  if (!canReconcilePayoutOrBank(session)) {
    throw Errors.forbiddenRole("Hanya Finance atau Owner yang dapat membukukan beban.");
  }
  const state = getState();
  const period = state.periods.find((p) => p.periode === state.periodeAktif);
  if (period && period.status === "tertutup") {
    throw Errors.conflict("Periode aktif sedang tertutup. Tidak dapat menambah beban baru.");
  }
  if (!Number.isFinite(input.nominal) || input.nominal <= 0) {
    throw Errors.badRequest("Nominal beban harus lebih dari 0.");
  }
  if (!input.deskripsi.trim() || !input.buktiRef.trim()) {
    throw Errors.badRequest("Deskripsi dan nomor bukti beban wajib diisi.");
  }

  state.expenses.unshift({
    id: state.nextExpenseId++,
    tanggal: new Date().toISOString().slice(0, 10),
    periode: state.periodeAktif,
    kategori: input.kategori,
    deskripsi: input.deskripsi.trim(),
    nominal: Math.round(input.nominal),
    buktiRef: input.buktiRef.trim(),
    dicatatOleh: session.nama,
    dicatatOlehAccountId: session.accountId,
  });

  return getDemoFinanceWorkspace(session);
}

export function toggleDemoPeriodStatus(
  session: StaffSession,
  input: { periode: string; alasan: string },
): FinanceWorkspaceDto {
  assertDemoMode(session);
  if (!canManagePeriods(session)) {
    throw Errors.forbiddenRole("Hanya peran Owner yang berwenang menutup atau membuka periode.");
  }
  if (!input.alasan || input.alasan.trim().length < 5) {
    throw Errors.badRequest("Alasan tutup/buka periode wajib diisi (minimal 5 karakter).");
  }
  const state = getState();
  const period = state.periods.find((p) => p.periode === input.periode);
  if (!period) throw Errors.notFound("Periode tidak ditemukan.");

  const active = getActiveAssignment(session)!;
  const now = new Date().toISOString();
  const sebelum = period.status;
  const sesudah = sebelum === "terbuka" ? "tertutup" : "terbuka";
  period.status = sesudah;
  period.diubahTerakhirAt = now;
  period.diubahOleh = session.nama;
  period.riwayat.unshift({
    waktu: now,
    aksi: sesudah === "tertutup" ? "tutup_periode" : "buka_periode",
    akunId: session.accountId,
    akunNama: session.nama,
    peranAktif: active.peran,
    alasan: input.alasan.trim(),
    statusSebelum: sebelum,
    statusSesudah: sesudah,
  });

  return getDemoFinanceWorkspace(session);
}

export function addDemoDirectSale(
  session: StaffSession,
  input: {
    kanal: KanalKeuangan;
    ringkasanItem: string;
    grossSales: number;
    hpp?: number;
    catatan: string;
  },
): FinanceWorkspaceDto {
  assertDemoMode(session);
  if (!canReconcilePayoutOrBank(session)) {
    throw Errors.forbiddenRole("Hanya Finance atau Owner yang dapat mencatat penjualan langsung.");
  }
  const state = getState();
  const isOwner = canViewHppAndMargin(session);
  const today = new Date().toISOString().slice(0, 10);
  const entry: PayoutEntry = {
    id: state.nextId++,
    noPesanan: `${input.kanal === "toco" ? "TOCO" : "WA"}-202608-${String(state.nextId).padStart(3, "0")}`,
    kanal: input.kanal,
    periode: state.periodeAktif,
    tanggalOrder: today,
    tanggalCair: today,
    statusPencairan: "cair_bulan_ini",
    ringkasanItem: input.ringkasanItem.trim() || "Penjualan langsung",
    grossSales: Math.max(0, Math.round(input.grossSales)),
    potongan: {
      biayaAdminKomisi: 0,
      biayaLayananDanXtra: 0,
      biayaProsesPesanan: 0,
      biayaIklanDanAms: 0,
      selisihOngkirDanSubsidi: 0,
      voucherDanLainnya: 0,
    },
    nettDiterima: 0,
    hpp: isOwner ? Math.max(0, Math.round(input.hpp ?? 0)) : 0,
    kerugianHilang: 0,
    catatan: input.catatan.trim() || "Transfer langsung",
  };
  entry.nettDiterima = computeExpectedNett(entry);
  state.entries.unshift(entry);
  return getDemoFinanceWorkspace(session);
}

export function exportDemoFinanceCsv(session: StaffSession): {
  filename: string;
  csv: string;
} {
  assertDemoMode(session);
  if (!canAccessFinanceModule(session)) {
    throw Errors.forbiddenRole("Anda tidak berhak mengekspor data keuangan.");
  }
  const state = getState();
  if (canViewHppAndMargin(session)) {
    return {
      filename: `AGF-Recap-PL-Owner-${state.periodeAktif}.csv`,
      csv: buildFinanceCsvExport(state.entries),
    };
  }
  // Finance mendapat ekspor operasional TANPA HPP / Gross Profit / Margin!
  return {
    filename: `AGF-Rekonsiliasi-Payout-${state.periodeAktif}.csv`,
    csv: buildFinanceOpsCsvExport(state.entries.map(stripOwnerFields)),
  };
}

export function getDemoFinanceStatsForPortal(session: StaffSession): {
  belumCocokPayoutCount: number;
  belumCocokBankCount: number;
  periodeTerbukaCount: number;
} {
  if (session.mode !== "demo" || !canAccessFinanceModule(session)) {
    return { belumCocokPayoutCount: 0, belumCocokBankCount: 0, periodeTerbukaCount: 0 };
  }
  const state = getState();
  return {
    belumCocokPayoutCount: state.entries.filter((e) => e.statusPencairan === "belum_cocok").length,
    belumCocokBankCount: state.bankMutations.filter((b) => b.status === "belum_cocok").length,
    periodeTerbukaCount: state.periods.filter((p) => p.status === "terbuka").length,
  };
}
