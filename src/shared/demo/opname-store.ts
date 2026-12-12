"use client";

import type {
  OpnameSession,
  StockProductItem,
} from "@/modules/inventory/domain/stock-opname";

interface OpnameStoreState {
  items: StockProductItem[];
  sessions: OpnameSession[];
  nextSessionId: number;
}

const OPNAME_STORAGE_KEY = "agf_stock_opname_demo_v1";

function createInitialOpnameState(): OpnameStoreState {
  const nowIso = new Date().toISOString();
  const items: StockProductItem[] = [
    {
      id: 101,
      sku: "AGF-EC-BK-M",
      nama: "Everyday Crew — Hitam (M)",
      kategori: "Crew socks",
      lokasiRak: "RAK-A1",
      stokSistem: 128,
      stokMinimum: 25,
      selisihTerakhir: 0,
      terakhirOpnameAt: nowIso,
    },
    {
      id: 102,
      sku: "AGF-SA-WH-L",
      nama: "Sport Ankle — Putih (L)",
      kategori: "Sport ankle",
      lokasiRak: "RAK-A2",
      stokSistem: 12,
      stokMinimum: 20,
      selisihTerakhir: 0,
      terakhirOpnameAt: nowIso,
    },
    {
      id: 103,
      sku: "AGF-DR-EM-M",
      nama: "Daily Rib — Emerald (M)",
      kategori: "Daily rib",
      lokasiRak: "RAK-B1",
      stokSistem: 45,
      stokMinimum: 15,
      selisihTerakhir: -3,
      terakhirOpnameAt: nowIso,
    },
    {
      id: 104,
      sku: "AGF-CR-NV-L",
      nama: "Everyday Crew — Navy (L)",
      kategori: "Crew socks",
      lokasiRak: "RAK-A3",
      stokSistem: 84,
      stokMinimum: 20,
      selisihTerakhir: 0,
      terakhirOpnameAt: nowIso,
    },
    {
      id: 105,
      sku: "AGF-AN-GR-M",
      nama: "Sport Ankle — Abu-abu (M)",
      kategori: "Sport ankle",
      lokasiRak: "RAK-B2",
      stokSistem: 9,
      stokMinimum: 15,
      selisihTerakhir: 0,
      terakhirOpnameAt: nowIso,
    },
    {
      id: 106,
      sku: "AGF-RB-BK-S",
      nama: "Daily Rib — Hitam (S)",
      kategori: "Daily rib",
      lokasiRak: "RAK-B3",
      stokSistem: 64,
      stokMinimum: 15,
      selisihTerakhir: 0,
      terakhirOpnameAt: nowIso,
    },
  ];

  const sessions: OpnameSession[] = [
    {
      id: 1,
      kodeSesi: "OPN-202612-001",
      lokasi: "Gudang Utama AGF",
      status: "menunggu_approval",
      dibuatOleh: "Tim Gudang",
      disetujuiOleh: null,
      catatanApproval: null,
      mulaiAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
      selesaiAt: null,
      baris: [
        {
          itemId: 101,
          sku: "AGF-EC-BK-M",
          nama: "Everyday Crew — Hitam (M)",
          lokasiRak: "RAK-A1",
          stokSistem: 128,
          stokFisik: 128,
          selisih: 0,
          catatan: "Cocok",
        },
        {
          itemId: 102,
          sku: "AGF-SA-WH-L",
          nama: "Sport Ankle — Putih (L)",
          lokasiRak: "RAK-A2",
          stokSistem: 12,
          stokFisik: 12,
          selisih: 0,
          catatan: "Stok menipis, perlu restock",
        },
        {
          itemId: 103,
          sku: "AGF-DR-EM-M",
          nama: "Daily Rib — Emerald (M)",
          lokasiRak: "RAK-B1",
          stokSistem: 45,
          stokFisik: 42,
          selisih: -3,
          catatan: "3 pasang cacat jahitan dipisahkan",
        },
      ],
    },
  ];

  return { items, sessions, nextSessionId: 2 };
}

function loadOpnameState(): OpnameStoreState {
  if (typeof window === "undefined") return createInitialOpnameState();
  try {
    const raw = window.localStorage.getItem(OPNAME_STORAGE_KEY);
    if (!raw) {
      const init = createInitialOpnameState();
      window.localStorage.setItem(OPNAME_STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as OpnameStoreState;
  } catch {
    return createInitialOpnameState();
  }
}

function saveOpnameState(state: OpnameStoreState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(OPNAME_STORAGE_KEY, JSON.stringify(state));
}

export function opnameGetSnapshot(): {
  items: StockProductItem[];
  sessions: OpnameSession[];
} {
  const s = loadOpnameState();
  return { items: s.items, sessions: s.sessions };
}

export function opnameCreateSession(lokasi: string, dibuatOleh: string): OpnameSession {
  const state = loadOpnameState();
  const id = state.nextSessionId++;
  const kodeSesi = `OPN-202612-${String(id).padStart(3, "0")}`;

  const session: OpnameSession = {
    id,
    kodeSesi,
    lokasi: lokasi.trim() || "Gudang Utama AGF",
    status: "berjalan",
    dibuatOleh,
    disetujuiOleh: null,
    catatanApproval: null,
    mulaiAt: new Date().toISOString(),
    selesaiAt: null,
    baris: state.items.map((it) => ({
      itemId: it.id,
      sku: it.sku,
      nama: it.nama,
      lokasiRak: it.lokasiRak,
      stokSistem: it.stokSistem,
      stokFisik: null,
      selisih: null,
      catatan: "",
    })),
  };

  state.sessions.unshift(session);
  saveOpnameState(state);
  return session;
}

export function opnameUpdateLineCount(
  sessionId: number,
  itemId: number,
  stokFisik: number | null,
  catatan: string,
): OpnameSession | null {
  const state = loadOpnameState();
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session || session.status !== "berjalan") return null;

  const line = session.baris.find((b) => b.itemId === itemId);
  if (!line) return null;

  line.stokFisik = stokFisik;
  line.selisih = stokFisik === null ? null : stokFisik - line.stokSistem;
  line.catatan = catatan;
  saveOpnameState(state);
  return session;
}

export function opnameSubmitForApproval(sessionId: number): {
  ok: boolean;
  message: string;
} {
  const state = loadOpnameState();
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session || session.status !== "berjalan") {
    return { ok: false, message: "Sesi opname tidak dalam status berjalan." };
  }
  const belum = session.baris.filter((b) => b.stokFisik === null).length;
  if (belum > 0) {
    return {
      ok: false,
      message: `Masih ada ${belum} SKU yang belum diisi jumlah stok fisiknya.`,
    };
  }
  session.status = "menunggu_approval";
  saveOpnameState(state);
  return {
    ok: true,
    message: `Sesi ${session.kodeSesi} diajukan ke Owner untuk persetujuan penyesuaian stok.`,
  };
}

export function opnameDecideApproval(params: {
  sessionId: number;
  decision: "disetujui" | "ditolak";
  approverName: string;
  catatan: string;
}): { ok: boolean; message: string } {
  const state = loadOpnameState();
  const session = state.sessions.find((s) => s.id === params.sessionId);
  if (!session || session.status !== "menunggu_approval") {
    return { ok: false, message: "Sesi ini tidak sedang menunggu persetujuan." };
  }

  const nowIso = new Date().toISOString();
  session.status = params.decision;
  session.disetujuiOleh = params.approverName;
  session.catatanApproval = params.catatan.trim() || null;
  session.selesaiAt = nowIso;

  if (params.decision === "disetujui") {
    for (const line of session.baris) {
      if (line.stokFisik === null) continue;
      const item = state.items.find((i) => i.id === line.itemId);
      if (item) {
        item.stokSistem = line.stokFisik;
        item.selisihTerakhir = 0;
        item.terakhirOpnameAt = nowIso;
      }
    }
  }

  saveOpnameState(state);
  return {
    ok: true,
    message:
      params.decision === "disetujui"
        ? `Sesi ${session.kodeSesi} disetujui. Saldo stok sistem telah disesuaikan dengan hasil fisik.`
        : `Sesi ${session.kodeSesi} ditolak. Saldo stok sistem tidak diubah.`,
  };
}
