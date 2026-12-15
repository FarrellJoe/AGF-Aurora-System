import { getDemoFinanceStatsForPortal } from "@/modules/finance/services/demo-finance-service";
import { getDemoInventoryStatsForPortal } from "@/modules/inventory/services/demo-inventory-service";
import { getDemoReturnStatsForPortal } from "@/modules/order-management/services/demo-return-service";
import { getDemoProductionStatsForPortal } from "@/modules/production/services/demo-production-service";
import {
  getActiveAssignment,
  getNavigationForSession,
  type PortalNavItem,
} from "../domain/portal-rbac";
import type { Peran, StaffSession, ZonaKode } from "../domain/types";

export interface PortalTaskItem {
  id: string;
  judul: string;
  masalah: string;
  jumlah: number | null;
  satuan: string;
  urgensi: "tinggi" | "sedang" | "info";
  tindakanLabel: string;
  href: string;
}

export interface PortalWorkspaceSummary {
  mode: "demo" | "live";
  peranAktif: Peran;
  labelPeran: string;
  zonaKode: ZonaKode | null;
  zonaLabel: string | null;
  headingBeranda: string;
  catatanCakupan: string;
  /** True jika data modul operasional memang tersedia pada mode aktif */
  dataTersedia: boolean;
  pesanData?: string;
  tasks: PortalTaskItem[];
  navigation: PortalNavItem[];
}

export function buildPortalWorkspaceSummary(
  session: StaffSession,
): PortalWorkspaceSummary {
  const active = getActiveAssignment(session)!;
  const navigation = getNavigationForSession(session);
  const role = active.peran;

  // Pada sesi LIVE, jangan pernah menyajikan angka sintetis demo sebagai data live.
  if (session.mode === "live") {
    return {
      mode: "live",
      peranAktif: role,
      labelPeran: active.labelPeran,
      zonaKode: active.zonaKode,
      zonaLabel: active.zonaLabel,
      headingBeranda: headingForRole(role),
      catatanCakupan: scopeFooterForRole(role, active.zonaKode),
      dataTersedia: false,
      pesanData:
        "Sesi live terautentikasi. Antrean operasional dari PostgreSQL untuk modul Stok, Produksi, Retur, dan Keuangan belum terhubung (Tahap 13) — tidak menampilkan angka demo.",
      tasks: [],
      navigation,
    };
  }

  const inv = getDemoInventoryStatsForPortal(session);
  const prod = getDemoProductionStatsForPortal(session);
  const fin = getDemoFinanceStatsForPortal(session);
  const ret = getDemoReturnStatsForPortal(session);

  const tasks: PortalTaskItem[] = [];

  switch (role) {
    case "owner":
      tasks.push(
        {
          id: "owner-koreksi-stok",
          judul: "Koreksi stok",
          masalah:
            inv.pendingApprovals > 0
              ? `${inv.pendingApprovals} pengajuan selisih opname menunggu keputusan Owner.`
              : "Tidak ada pengajuan koreksi stok yang menunggu keputusan.",
          jumlah: inv.pendingApprovals,
          satuan: "pengajuan",
          urgensi: inv.pendingApprovals > 0 ? "tinggi" : "info",
          tindakanLabel: "Tinjau pengajuan",
          href: "/staf/stok-opname?tab=approval",
        },
        {
          id: "owner-refund",
          judul: "Refund menunggu keputusan",
          masalah:
            ret.menungguKeputusanOwner > 0
              ? `${ret.menungguKeputusanOwner} kasus retur pasca-QC menunggu keputusan nilai refund.`
              : "Tidak ada refund yang menunggu keputusan saat ini.",
          jumlah: ret.menungguKeputusanOwner,
          satuan: "kasus",
          urgensi: ret.menungguKeputusanOwner > 0 ? "tinggi" : "info",
          tindakanLabel: "Tinjau refund",
          href: "/staf/retur?filter=menunggu_keputusan",
        },
        {
          id: "owner-periode",
          judul: "Tutup periode",
          masalah:
            fin.periodeTerbukaCount > 0
              ? `${fin.periodeTerbukaCount} periode aktif terbuka untuk peninjauan closing & P/L.`
              : "Semua periode aktif sudah ditutup.",
          jumlah: fin.periodeTerbukaCount,
          satuan: "periode",
          urgensi: fin.periodeTerbukaCount > 0 ? "sedang" : "info",
          tindakanLabel: "Tinjau periode",
          href: "/staf/keuangan?tab=periode",
        },
      );
      break;

    case "finance":
      tasks.push(
        {
          id: "fin-payout",
          judul: "Selisih payout",
          masalah:
            fin.belumCocokPayoutCount > 0
              ? `${fin.belumCocokPayoutCount} payout marketplace belum cocok dengan laporan cair.`
              : "Semua payout marketplace sudah cocok.",
          jumlah: fin.belumCocokPayoutCount,
          satuan: "order",
          urgensi: fin.belumCocokPayoutCount > 0 ? "tinggi" : "info",
          tindakanLabel: "Cocokkan payout",
          href: "/staf/keuangan?tab=rekonsiliasi&status=belum_cocok",
        },
        {
          id: "fin-bank",
          judul: "Mutasi bank",
          masalah:
            fin.belumCocokBankCount > 0
              ? `${fin.belumCocokBankCount} mutasi rekening masuk menunggu pencocokan transaksi.`
              : "Semua mutasi rekening sudah tercocokkan.",
          jumlah: fin.belumCocokBankCount,
          satuan: "mutasi",
          urgensi: fin.belumCocokBankCount > 0 ? "tinggi" : "info",
          tindakanLabel: "Cocokkan transaksi",
          href: "/staf/keuangan?tab=bank",
        },
        {
          id: "fin-refund",
          judul: "Refund sudah disetujui",
          masalah:
            ret.siapDibayarFinance > 0
              ? `${ret.siapDibayarFinance} refund telah disetujui Owner dan siap diproses transfer.`
              : "Tidak ada refund disetujui yang menunggu pembayaran.",
          jumlah: ret.siapDibayarFinance,
          satuan: "refund",
          urgensi: ret.siapDibayarFinance > 0 ? "sedang" : "info",
          tindakanLabel: "Proses refund",
          href: "/staf/retur?filter=siap_bayar",
        },
      );
      break;

    case "warehouse": {
      const isAgfJadi = active.zonaKode === "AGF-JADI";
      tasks.push({
        id: "wh-opname",
        judul: inv.draftSessions > 0 ? "Lanjutkan opname aktif" : "Opname stok zona",
        masalah:
          inv.draftSessions > 0
            ? `${inv.draftSessions} sesi hitung fisik berstatus draft di zona ${active.zonaKode ?? "-"}.`
            : `${inv.lowOrMinusCount} SKU perlu pantauan stok di zona ${active.zonaKode ?? "-"}.`,
        jumlah: inv.draftSessions,
        satuan: "sesi draft",
        urgensi: inv.draftSessions > 0 ? "tinggi" : "sedang",
        tindakanLabel: inv.draftSessions > 0 ? "Lanjutkan opname" : "Buka opname",
        href: "/staf/stok-opname?tab=sesi",
      });

      if (isAgfJadi) {
        tasks.push(
          {
            id: "wh-terima-batch",
            judul: "Batch menunggu diterima",
            masalah:
              prod.menungguTerimaGudang > 0
                ? `${prod.menungguTerimaGudang} batch sudah dilepas Finishing dan menunggu konfirmasi terima Gudang.`
                : "Tidak ada batch yang menunggu penerimaan Gudang.",
            jumlah: prod.menungguTerimaGudang,
            satuan: "batch",
            urgensi: prod.menungguTerimaGudang > 0 ? "tinggi" : "info",
            tindakanLabel: "Terima batch",
            href: "/staf/produksi?tahap=dilepas",
          },
          {
            id: "wh-retur-fisik",
            judul: "Retur fisik & disposisi",
            masalah:
              ret.menungguTerimaAtauDisposisiGudang > 0
                ? `${ret.menungguTerimaAtauDisposisiGudang} retur menunggu penerimaan fisik atau disposisi pasca-QC.`
                : "Tidak ada retur fisik yang menunggu tindakan Gudang.",
            jumlah: ret.menungguTerimaAtauDisposisiGudang,
            satuan: "retur",
            urgensi: ret.menungguTerimaAtauDisposisiGudang > 0 ? "sedang" : "info",
            tindakanLabel: "Kelola retur fisik",
            href: "/staf/retur?filter=gudang",
          },
        );
      }

      tasks.push({
        id: "wh-status-pengajuan",
        judul: "Status pengajuan selisih",
        masalah:
          inv.pendingApprovals > 0
            ? `${inv.pendingApprovals} pengajuan koreksi stok sedang menunggu keputusan Owner.`
            : "Belum ada pengajuan koreksi stok yang menunggu.",
        jumlah: inv.pendingApprovals,
        satuan: "pengajuan",
        urgensi: inv.pendingApprovals > 0 ? "sedang" : "info",
        tindakanLabel: "Lihat status",
        href: "/staf/stok-opname?tab=approval",
      });
      break;
    }

    case "operator_rajut":
      tasks.push({
        id: "rajut-serah",
        judul: "Batch siap serah ke obras/makloon",
        masalah:
          prod.menungguRajutSerah > 0
            ? `${prod.menungguRajutSerah} batch rajut menunggu pencatatan serah ke obras/makloon.`
            : "Semua batch rajut sudah diserahkan ke obras.",
        jumlah: prod.menungguRajutSerah,
        satuan: "batch",
        urgensi: prod.menungguRajutSerah > 0 ? "tinggi" : "info",
        tindakanLabel: "Catat serah obras",
        href: "/staf/produksi?tahap=rajut",
      });
      break;

    case "finishing":
      tasks.push({
        id: "finishing-antrean",
        judul: "Batch menunggu proses finishing & QR",
        masalah:
          prod.menungguFinishing > 0
            ? `${prod.menungguFinishing} batch memerlukan terima obras, terbit QR sebelum oven, atau pelepasan ke AGF.`
            : "Tidak ada batch menunggu finishing saat ini.",
        jumlah: prod.menungguFinishing,
        satuan: "batch",
        urgensi: prod.menungguFinishing > 0 ? "tinggi" : "info",
        tindakanLabel: "Proses batch",
        href: "/staf/produksi?tahap=kembali_obras",
      });
      break;

    case "qc":
      tasks.push(
        {
          id: "qc-batch",
          judul: "Batch selesai oven menunggu inspeksi",
          masalah:
            prod.menungguQc > 0
              ? `${prod.menungguQc} batch selesai oven menunggu klasifikasi baik/cacat.`
              : "Tidak ada batch produksi menunggu QC.",
          jumlah: prod.menungguQc,
          satuan: "batch",
          urgensi: prod.menungguQc > 0 ? "tinggi" : "info",
          tindakanLabel: "Inspeksi batch",
          href: "/staf/produksi?tahap=oven",
        },
        {
          id: "qc-retur",
          judul: "Barang retur menunggu penilaian QC",
          masalah:
            ret.menungguInspeksiQc > 0
              ? `${ret.menungguInspeksiQc} paket retur di karantina menunggu pemeriksaan kelayakan.`
              : "Tidak ada barang retur menunggu QC.",
          jumlah: ret.menungguInspeksiQc,
          satuan: "retur",
          urgensi: ret.menungguInspeksiQc > 0 ? "tinggi" : "info",
          tindakanLabel: "Periksa retur",
          href: "/staf/retur?filter=qc",
        },
      );
      break;

    case "sales_admin":
      tasks.push(
        {
          id: "sales-tinjauan",
          judul: "Antrean tinjauan SKU kanal",
          masalah: "Periksa dan petakan SKU kanal yang belum dikenali agar pesanan tidak tertahan.",
          jumlah: null,
          satuan: "item",
          urgensi: "tinggi",
          tindakanLabel: "Buka tinjauan SKU",
          href: "/staf/tinjauan",
        },
        {
          id: "sales-pesanan",
          judul: "Pesanan kanal perlu diproses",
          masalah: "Tinjau pesanan Shopee, TikTok Shop, dan Tokopedia yang perlu penanganan admin.",
          jumlah: null,
          satuan: "pesanan",
          urgensi: "sedang",
          tindakanLabel: "Lihat pesanan",
          href: "/staf/pesanan",
        },
      );
      break;

    case "customer_service":
      tasks.push({
        id: "cs-retur",
        judul: "Permohonan retur menunggu tinjauan CS",
        masalah:
          ret.menungguTinjauanCs > 0
            ? `${ret.menungguTinjauanCs} permohonan retur pelanggan menunggu verifikasi bukti & tindak lanjut.`
            : "Tidak ada permohonan retur baru untuk ditinjau.",
        jumlah: ret.menungguTinjauanCs,
        satuan: "permohonan",
        urgensi: ret.menungguTinjauanCs > 0 ? "tinggi" : "info",
        tindakanLabel: "Tinjau permohonan",
        href: "/staf/retur?filter=cs",
      });
      break;

    case "fulfillment":
      tasks.push(
        {
          id: "fulfill-scan",
          judul: "Scan resi & konfirmasi serah kurir",
          masalah: "Pindai QR resi paket untuk memperbarui status packing hingga serah fisik ke kurir.",
          jumlah: null,
          satuan: "paket",
          urgensi: "tinggi",
          tindakanLabel: "Buka scan resi",
          href: "/staf/scan",
        },
        {
          id: "fulfill-pesanan",
          judul: "Pesanan siap atur pengiriman",
          masalah: "Cocokkan item, buat resi, dan siapkan paket sesuai batas kirim.",
          jumlah: null,
          satuan: "pesanan",
          urgensi: "sedang",
          tindakanLabel: "Lihat pesanan",
          href: "/staf/pesanan",
        },
      );
      break;

    case "demo_tester":
      tasks.push({
        id: "tester-sim",
        judul: "Jalankan skenario simulator kanal",
        masalah: "Gunakan toko uji (mode uji) untuk menguji ingest, duplikat, dan konflik payload.",
        jumlah: null,
        satuan: "skenario",
        urgensi: "tinggi",
        tindakanLabel: "Buka simulator",
        href: "/staf/simulator",
      });
      break;

    default:
      break;
  }

  return {
    mode: "demo",
    peranAktif: role,
    labelPeran: active.labelPeran,
    zonaKode: active.zonaKode,
    zonaLabel: active.zonaLabel,
    headingBeranda: headingForRole(role),
    catatanCakupan: scopeFooterForRole(role, active.zonaKode),
    dataTersedia: true,
    tasks,
    navigation,
  };
}

function headingForRole(role: Peran): string {
  switch (role) {
    case "owner":
      return "Antrean keputusan";
    case "finance":
      return "Antrean rekonsiliasi";
    case "warehouse":
      return "Tugas hari ini";
    case "operator_rajut":
      return "Tugas rajut & serah obras";
    case "finishing":
      return "Tugas finishing & QR batch";
    case "qc":
      return "Antrean inspeksi mutu";
    case "sales_admin":
      return "Antrean kanal & SKU";
    case "customer_service":
      return "Antrean layanan & retur";
    case "fulfillment":
      return "Antrean pengiriman";
    case "demo_tester":
      return "Ruang simulator uji";
    default:
      return "Ringkasan tugas";
  }
}

function scopeFooterForRole(role: Peran, zona: ZonaKode | null): string {
  switch (role) {
    case "owner":
      return "HPP, margin, dan laporan lengkap · keputusan koreksi stok, refund, dan tutup periode";
    case "finance":
      return "Hanya transaksi operasional yang ditugaskan · tanpa HPP, margin, atau persetujuan refund";
    case "warehouse":
      return `Zona aktif: ${zona ?? "Belum ditugaskan"} · saldo buku hanya berubah setelah persetujuan Owner`;
    case "operator_rajut":
      return "Buat batch & catat serah ke obras/makloon · tidak menjalankan QC atau terima Gudang";
    case "finishing":
      return "Terima obras, terbitkan QR sebelum oven, dan lepas barang terkemas · terima Gudang terpisah";
    case "qc":
      return "Inspeksi baik/cacat batch & retur · tidak memutuskan nilai refund atau penerimaan stok";
    case "sales_admin":
      return "Pemetaan SKU & pengecualian order kanal · bukan pelaksana pengiriman atau refund";
    case "customer_service":
      return "Tinjau permohonan retur & layanan pelanggan · tidak menyetujui atau membayar refund";
    case "fulfillment":
      return "Siapkan paket, terbitkan resi, dan konfirmasi serah kurir · data pelanggan seperlunya";
    case "demo_tester":
      return "Khusus toko uji (mode uji) · terisolasi dari data produksi live";
    default:
      return "Cakupan dibatasi sesuai penugasan aktif";
  }
}
