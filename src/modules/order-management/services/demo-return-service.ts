import {
  canAccessReturnsModule,
  canPerformReturnAction,
  getActiveAssignment,
} from "@/modules/auth-access/domain/portal-rbac";
import type { StaffSession } from "@/modules/auth-access/domain/types";
import { postDemoStockInboundMutation } from "@/modules/inventory/services/demo-inventory-service";
import { AppError, Errors } from "@/shared/errors/app-error";
import {
  canFinancePayRefund,
  canOwnerDecideRefund,
  type ReturnCase,
} from "../domain/return-refund";

export interface ReturnWorkspaceState {
  cases: ReturnCase[];
  nextId: number;
}

export interface ReturnWorkspaceDto {
  mode: "demo";
  cases: ReturnCase[];
  permissions: {
    canCsReview: boolean;
    canGudangReceive: boolean;
    canQcInspect: boolean;
    canGudangDispose: boolean;
    canOwnerDecide: boolean;
    canFinancePay: boolean;
  };
}

function createInitialReturnState(): ReturnWorkspaceState {
  const cases: ReturnCase[] = [
    {
      id: 1,
      kodeRetur: "RTR-202608-001",
      noPesanan: "260825SHP77120",
      kanal: "shopee",
      namaPelangganMask: "Ri** *******",
      itemId: 13,
      sku: "CSL-VLC",
      namaArtikel: "Velocity",
      qtyDiminta: 2,
      nominalDiminta: 90000,
      alasanPelanggan: "Jahitan karet 1 pasang longgar saat diterima",
      fotoBuktiRef: "PRIV-RTR-001-FOTO.jpg",
      dibuatPada: "2026-08-27T04:15:00.000Z",
      statusFisik: "diinspeksi_qc",
      statusDana: "menunggu_keputusan_owner",
      catatanCs: "Bukti foto sesuai, pelanggan sudah mengirim paket balik.",
      ditinjauCsOleh: "Akun Uji CS",
      qtyDiterimaFisik: 2,
      diterimaGudangOleh: "Akun Uji Gudang AGF",
      diterimaGudangPada: "2026-08-28T03:00:00.000Z",
      qtyLayakJual: 1,
      qtyCacat: 1,
      catatanQc: "1 pasang masih utuh layak jual; 1 pasang karet longgar masuk cacat.",
      diinspeksiQcOleh: "Akun Uji QC",
      disposisiDibukukan: false,
      disposisiOleh: null,
      disposisiPada: null,
      nominalDisetujui: null,
      alasanKeputusanOwner: null,
      diputuskanOwnerAccountId: null,
      diputuskanOwnerOleh: null,
      diputuskanOwnerPada: null,
      referensiTransfer: null,
      diprosesFinanceOleh: null,
      diprosesFinancePada: null,
      audit: [],
    },
    {
      id: 2,
      kodeRetur: "RTR-202608-002",
      noPesanan: "WEB-202608-014",
      kanal: "website",
      namaPelangganMask: "De** *****",
      itemId: 22,
      sku: "WDH-HTM",
      namaArtikel: "Wudhu Hitam",
      qtyDiminta: 1,
      nominalDiminta: 40000,
      alasanPelanggan: "Salah kirim warna dari pesanan awal",
      fotoBuktiRef: "PRIV-RTR-002-FOTO.jpg",
      dibuatPada: "2026-08-26T06:20:00.000Z",
      statusFisik: "disposisi_selesai",
      statusDana: "disetujui_owner",
      catatanCs: "Terkonfirmasi salah kirim warna.",
      ditinjauCsOleh: "Akun Uji CS",
      qtyDiterimaFisik: 1,
      diterimaGudangOleh: "Akun Uji Gudang AGF",
      diterimaGudangPada: "2026-08-27T02:10:00.000Z",
      qtyLayakJual: 1,
      qtyCacat: 0,
      catatanQc: "Barang utuh, segel rapi, layak masuk stok jual.",
      diinspeksiQcOleh: "Akun Uji QC",
      disposisiDibukukan: true,
      disposisiOleh: "Akun Uji Gudang AGF",
      disposisiPada: "2026-08-27T05:00:00.000Z",
      nominalDisetujui: 40000,
      alasanKeputusanOwner: "Barang kembali utuh 1 pasang dan QC layak jual — refund penuh disetujui.",
      diputuskanOwnerAccountId: 9001,
      diputuskanOwnerOleh: "Akun Uji Owner",
      diputuskanOwnerPada: "2026-08-27T07:00:00.000Z",
      referensiTransfer: null,
      diprosesFinanceOleh: null,
      diprosesFinancePada: null,
      audit: [],
    },
    {
      id: 3,
      kodeRetur: "RTR-202608-003",
      noPesanan: "585819195905180691",
      kanal: "tiktok",
      namaPelangganMask: "An** *****",
      itemId: 1,
      sku: "ANK-CSM",
      namaArtikel: "Color Shape Mini",
      qtyDiminta: 1,
      nominalDiminta: 40000,
      alasanPelanggan: "Kemasan luar sobek saat pengiriman",
      fotoBuktiRef: "PRIV-RTR-003-FOTO.jpg",
      dibuatPada: "2026-08-29T08:00:00.000Z",
      statusFisik: "diajukan",
      statusDana: "menunggu_inspeksi",
      catatanCs: null,
      ditinjauCsOleh: null,
      qtyDiterimaFisik: null,
      diterimaGudangOleh: null,
      diterimaGudangPada: null,
      qtyLayakJual: null,
      qtyCacat: null,
      catatanQc: null,
      diinspeksiQcOleh: null,
      disposisiDibukukan: false,
      disposisiOleh: null,
      disposisiPada: null,
      nominalDisetujui: null,
      alasanKeputusanOwner: null,
      diputuskanOwnerAccountId: null,
      diputuskanOwnerOleh: null,
      diputuskanOwnerPada: null,
      referensiTransfer: null,
      diprosesFinanceOleh: null,
      diprosesFinancePada: null,
      audit: [],
    },
    {
      id: 4,
      kodeRetur: "RTR-202608-004",
      noPesanan: "260828GYA9CMU5",
      kanal: "shopee",
      namaPelangganMask: "Fa** ******",
      itemId: 4,
      sku: "ANK-PNM",
      namaArtikel: "Pinin Mini",
      qtyDiminta: 2,
      nominalDiminta: 80000,
      alasanPelanggan: "Paket balik sudah diterima karantina, menunggu inspeksi QC",
      fotoBuktiRef: "PRIV-RTR-004-FOTO.jpg",
      dibuatPada: "2026-08-28T09:00:00.000Z",
      statusFisik: "diterima_gudang",
      statusDana: "menunggu_inspeksi",
      catatanCs: "Paket sudah dikirim balik dengan resi retur.",
      ditinjauCsOleh: "Akun Uji CS",
      qtyDiterimaFisik: 2,
      diterimaGudangOleh: "Akun Uji Gudang AGF",
      diterimaGudangPada: "2026-08-29T03:30:00.000Z",
      qtyLayakJual: null,
      qtyCacat: null,
      catatanQc: null,
      diinspeksiQcOleh: null,
      disposisiDibukukan: false,
      disposisiOleh: null,
      disposisiPada: null,
      nominalDisetujui: null,
      alasanKeputusanOwner: null,
      diputuskanOwnerAccountId: null,
      diputuskanOwnerOleh: null,
      diputuskanOwnerPada: null,
      referensiTransfer: null,
      diprosesFinanceOleh: null,
      diprosesFinancePada: null,
      audit: [],
    },
  ];
  return { cases, nextId: 5 };
}

const globalForRet = globalThis as typeof globalThis & {
  __agfDemoReturnState?: ReturnWorkspaceState;
};

function getState(): ReturnWorkspaceState {
  if (!globalForRet.__agfDemoReturnState) {
    globalForRet.__agfDemoReturnState = createInitialReturnState();
  }
  return globalForRet.__agfDemoReturnState;
}

export function resetDemoReturnState(): ReturnWorkspaceState {
  globalForRet.__agfDemoReturnState = createInitialReturnState();
  return globalForRet.__agfDemoReturnState;
}

function assertDemoMode(session: StaffSession): void {
  if (session.mode !== "demo") {
    throw new AppError(
      501,
      "LIVE_MODULE_UNAVAILABLE",
      "Backend PostgreSQL live untuk alur Retur & Refund belum dihubungkan. Data demo tidak ditampilkan pada sesi live.",
    );
  }
}

export function getDemoReturnWorkspace(session: StaffSession): ReturnWorkspaceDto {
  assertDemoMode(session);
  if (!canAccessReturnsModule(session)) {
    throw Errors.forbiddenRole("Peran aktif Anda tidak memiliki akses ke modul Retur & Refund.");
  }
  const active = getActiveAssignment(session)!;
  const state = getState();

  // Finance hanya menerima kasus yang sudah diputuskan / siap dibayar (tidak membuka permohonan mentah)
  const visibleCases =
    active.peran === "finance"
      ? state.cases.filter(
          (c) =>
            c.statusDana === "disetujui_owner" ||
            c.statusDana === "selesai_dibayar" ||
            c.statusDana === "ditahan_klarifikasi",
        )
      : state.cases;

  return {
    mode: "demo",
    cases: visibleCases.map((c) => ({ ...c, audit: [...c.audit] })),
    permissions: {
      canCsReview: canPerformReturnAction(session, "cs_tinjau"),
      canGudangReceive: canPerformReturnAction(session, "gudang_terima_fisik"),
      canQcInspect: canPerformReturnAction(session, "qc_inspeksi"),
      canGudangDispose: canPerformReturnAction(session, "gudang_disposisi"),
      canOwnerDecide: canPerformReturnAction(session, "owner_putuskan_refund"),
      canFinancePay: canPerformReturnAction(session, "finance_proses_refund"),
    },
  };
}

export function runDemoReturnAction(
  session: StaffSession,
  input:
    | { id: number; action: "cs_tinjau"; lanjutTerimaBarang: boolean; catatan: string }
    | { id: number; action: "gudang_terima_fisik"; qtyDiterima: number; catatan: string }
    | { id: number; action: "qc_inspeksi"; qtyLayakJual: number; qtyCacat: number; catatan: string }
    | { id: number; action: "gudang_disposisi"; catatan?: string }
    | {
        id: number;
        action: "owner_putuskan_refund";
        keputusan: "disetujui" | "ditolak" | "ditahan";
        nominalDisetujui: number;
        alasan: string;
      }
    | { id: number; action: "finance_proses_refund"; referensiTransfer: string; catatan?: string },
): ReturnWorkspaceDto {
  assertDemoMode(session);
  if (!canPerformReturnAction(session, input.action)) {
    throw Errors.forbiddenRole(
      `Peran aktif "${getActiveAssignment(session)?.labelPeran ?? "-"}" tidak berwenang menjalankan aksi "${input.action}".`,
    );
  }

  const state = getState();
  const rc = state.cases.find((c) => c.id === input.id);
  if (!rc) throw Errors.notFound("Kasus retur tidak ditemukan.");

  const active = getActiveAssignment(session)!;
  const now = new Date().toISOString();
  const before = {
    statusFisik: rc.statusFisik,
    statusDana: rc.statusDana,
    nominalDisetujui: rc.nominalDisetujui,
  };

  switch (input.action) {
    case "cs_tinjau": {
      if (rc.statusFisik !== "diajukan") {
        throw Errors.conflict("Permohonan ini sudah ditinjau oleh CS.");
      }
      if (!input.catatan.trim()) {
        throw Errors.badRequest("Catatan tinjauan CS wajib diisi.");
      }
      rc.statusFisik = input.lanjutTerimaBarang ? "menunggu_barang" : "ditolak_cs";
      rc.catatanCs = input.catatan.trim();
      rc.ditinjauCsOleh = session.nama;
      // CS tidak pernah menyetujui atau membayar refund!
      break;
    }
    case "gudang_terima_fisik": {
      if (rc.statusFisik !== "menunggu_barang" && rc.statusFisik !== "diajukan") {
        throw Errors.conflict("Barang fisik retur sudah diterima sebelumnya.");
      }
      if (!Number.isInteger(input.qtyDiterima) || input.qtyDiterima < 0) {
        throw Errors.badRequest("Jumlah fisik diterima harus bilangan bulat ≥ 0.");
      }
      rc.statusFisik = "diterima_gudang";
      rc.qtyDiterimaFisik = input.qtyDiterima;
      rc.diterimaGudangOleh = session.nama;
      rc.diterimaGudangPada = now;
      // UC-19B: Masuk karantina, TIDAK menambah stok jual sampai QC & disposisi!
      break;
    }
    case "qc_inspeksi": {
      if (rc.statusFisik !== "diterima_gudang") {
        throw Errors.conflict("Inspeksi QC hanya dapat dilakukan setelah barang diterima karantina Gudang.");
      }
      const received = rc.qtyDiterimaFisik ?? 0;
      if (
        !Number.isInteger(input.qtyLayakJual) ||
        !Number.isInteger(input.qtyCacat) ||
        input.qtyLayakJual < 0 ||
        input.qtyCacat < 0 ||
        input.qtyLayakJual + input.qtyCacat !== received
      ) {
        throw Errors.badRequest(
          `Jumlah layak jual + cacat harus sama dengan jumlah fisik diterima (${received}).`,
        );
      }
      rc.statusFisik = "diinspeksi_qc";
      rc.qtyLayakJual = input.qtyLayakJual;
      rc.qtyCacat = input.qtyCacat;
      rc.catatanQc = input.catatan.trim() || "Hasil pemeriksaan fisik QC dicatat.";
      rc.diinspeksiQcOleh = session.nama;
      // Setelah QC selesai, status dana beralih menunggu keputusan Owner (QC tidak memutuskan nilai refund)
      if (rc.statusDana === "menunggu_inspeksi") {
        rc.statusDana = "menunggu_keputusan_owner";
      }
      break;
    }
    case "gudang_disposisi": {
      if (rc.statusFisik !== "diinspeksi_qc" || rc.disposisiDibukukan) {
        throw Errors.conflict("Disposisi hanya dapat dijalankan sekali setelah QC selesai.");
      }
      const layak = rc.qtyLayakJual ?? 0;
      if (layak > 0) {
        postDemoStockInboundMutation({
          sumberRef: `RETUR-DISPOSISI:${rc.id}`,
          itemId: rc.itemId,
          qty: layak,
          jenis: "disposisi_retur",
          catatan: `Disposisi retur ${rc.kodeRetur} (+${layak} psg layak jual hasil QC)`,
          akunId: session.accountId,
          akunNama: session.nama,
          peranAktif: active.peran,
        });
      }
      rc.statusFisik = "disposisi_selesai";
      rc.disposisiDibukukan = true;
      rc.disposisiOleh = session.nama;
      rc.disposisiPada = now;
      break;
    }
    case "owner_putuskan_refund": {
      if (!canOwnerDecideRefund(rc)) {
        throw Errors.conflict(
          "Keputusan refund belum dapat diproses sebelum inspeksi fisik QC selesai atau sudah dibayar.",
        );
      }
      if (!input.alasan || input.alasan.trim().length < 5) {
        throw Errors.badRequest("Alasan keputusan refund oleh Owner wajib diisi (minimal 5 karakter).");
      }
      if (
        input.keputusan === "disetujui" &&
        (!Number.isFinite(input.nominalDisetujui) ||
          input.nominalDisetujui <= 0 ||
          input.nominalDisetujui > rc.nominalDiminta)
      ) {
        throw Errors.badRequest(
          `Nominal refund disetujui harus antara Rp1 hingga Rp${rc.nominalDiminta.toLocaleString("id-ID")}.`,
        );
      }
      rc.statusDana =
        input.keputusan === "disetujui"
          ? "disetujui_owner"
          : input.keputusan === "ditolak"
            ? "ditolak_owner"
            : "ditahan_klarifikasi";
      rc.nominalDisetujui =
        input.keputusan === "disetujui" ? Math.round(input.nominalDisetujui) : 0;
      rc.alasanKeputusanOwner = input.alasan.trim();
      rc.diputuskanOwnerAccountId = session.accountId;
      rc.diputuskanOwnerOleh = session.nama;
      rc.diputuskanOwnerPada = now;
      break;
    }
    case "finance_proses_refund": {
      // UC-20B: Finance HANYA boleh memproses refund yang sudah disetujui Owner!
      if (!canFinancePayRefund(rc)) {
        throw new AppError(
          403,
          "REFUND_NOT_APPROVED",
          "Finance hanya dapat memproses pembayaran refund yang sudah berstatus Disetujui Owner.",
        );
      }
      if (!input.referensiTransfer || input.referensiTransfer.trim().length < 4) {
        throw Errors.badRequest("Referensi bukti transfer dana wajib diisi.");
      }
      rc.statusDana = "selesai_dibayar";
      rc.referensiTransfer = input.referensiTransfer.trim();
      rc.diprosesFinanceOleh = session.nama;
      rc.diprosesFinancePada = now;
      break;
    }
  }

  rc.audit.unshift({
    id: `AUD-RTR-${Date.now()}-${rc.id}`,
    waktu: now,
    akunId: session.accountId,
    akunNama: session.nama,
    peranAktif: active.peran,
    aksi: input.action,
    alasan:
      "alasan" in input
        ? input.alasan
        : "catatan" in input && input.catatan
          ? input.catatan
          : input.action,
    buktiRef:
      input.action === "finance_proses_refund" ? input.referensiTransfer : rc.fotoBuktiRef,
    nilaiSebelum: before,
    nilaiSesudah: {
      statusFisik: rc.statusFisik,
      statusDana: rc.statusDana,
      nominalDisetujui: rc.nominalDisetujui,
      referensiTransfer: rc.referensiTransfer,
    },
  });

  return getDemoReturnWorkspace(session);
}

export function getDemoReturnStatsForPortal(session: StaffSession): {
  menungguTinjauanCs: number;
  menungguTerimaAtauDisposisiGudang: number;
  menungguInspeksiQc: number;
  menungguKeputusanOwner: number;
  siapDibayarFinance: number;
} {
  if (session.mode !== "demo" || !canAccessReturnsModule(session)) {
    return {
      menungguTinjauanCs: 0,
      menungguTerimaAtauDisposisiGudang: 0,
      menungguInspeksiQc: 0,
      menungguKeputusanOwner: 0,
      siapDibayarFinance: 0,
    };
  }
  const cases = getState().cases;
  return {
    menungguTinjauanCs: cases.filter((c) => c.statusFisik === "diajukan").length,
    menungguTerimaAtauDisposisiGudang: cases.filter(
      (c) =>
        c.statusFisik === "menunggu_barang" ||
        (c.statusFisik === "diinspeksi_qc" && !c.disposisiDibukukan),
    ).length,
    menungguInspeksiQc: cases.filter((c) => c.statusFisik === "diterima_gudang").length,
    menungguKeputusanOwner: cases.filter((c) => c.statusDana === "menunggu_keputusan_owner")
      .length,
    siapDibayarFinance: cases.filter((c) => c.statusDana === "disetujui_owner").length,
  };
}
