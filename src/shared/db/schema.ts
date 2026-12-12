import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const toko = pgTable(
  "toko",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    kanal: varchar("kanal", { length: 20 }).notNull(),
    kodeToko: varchar("kode_toko", { length: 60 }).notNull(),
    nama: varchar("nama", { length: 120 }).notNull(),
    aktif: boolean("aktif").notNull().default(true),
    modeUji: boolean("mode_uji").notNull().default(false),
  },
  (table) => [
    unique("uq_toko_kanal_kode").on(table.kanal, table.kodeToko),
    check("chk_toko_kanal", sql`${table.kanal} IN ('shopee','tiktok','tokopedia','wa')`),
  ],
);

export const ekspedisi = pgTable(
  "ekspedisi",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    kode: varchar("kode", { length: 32 }).notNull().unique(),
    nama: varchar("nama", { length: 80 }).notNull(),
    jenis: varchar("jenis", { length: 16 }).notNull(),
    aktif: boolean("aktif").notNull().default(true),
  },
  (table) => [
    check("chk_ekspedisi_jenis", sql`${table.jenis} IN ('reguler','instant','sameday')`),
  ],
);

export const pengguna = pgTable(
  "pengguna",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    login: varchar("login", { length: 120 }).notNull().unique(),
    nama: varchar("nama", { length: 120 }).notNull().default(""),
    hashSandi: varchar("hash_sandi", { length: 255 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("aktif"),
  },
  (table) => [
    check("chk_pengguna_status", sql`${table.status} IN ('aktif','nonaktif','terkunci')`),
  ],
);

export const penugasanPeran = pgTable(
  "penugasan_peran",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    penggunaId: bigint("pengguna_id", { mode: "number" })
      .notNull()
      .references(() => pengguna.id, { onDelete: "cascade" }),
    peran: varchar("peran", { length: 32 }).notNull(),
    tokoId: bigint("toko_id", { mode: "number" }).references(() => toko.id, {
      onDelete: "cascade",
    }),
  },
  (table) => [
    unique("uq_penugasan_pengguna_peran_toko").on(
      table.penggunaId,
      table.peran,
      table.tokoId,
    ),
    uniqueIndex("uq_penugasan_global_peran")
      .on(table.penggunaId, table.peran)
      .where(sql`${table.tokoId} IS NULL`),
    check(
      "chk_penugasan_peran",
      sql`${table.peran} IN ('owner','sales_admin','fulfillment','warehouse','demo_tester','produksi')`,
    ),
  ],
);

export const sesi = pgTable(
  "sesi",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    penggunaId: bigint("pengguna_id", { mode: "number" })
      .notNull()
      .references(() => pengguna.id, { onDelete: "cascade" }),
    refreshHash: char("refresh_hash", { length: 64 }).notNull().unique(),
    kedaluwarsaAt: timestamp("kedaluwarsa_at", { withTimezone: true }).notNull(),
    dicabutAt: timestamp("dicabut_at", { withTimezone: true }),
  },
  (table) => [index("ix_sesi_pengguna").on(table.penggunaId)],
);

export const audit = pgTable(
  "audit",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pelakuId: bigint("pelaku_id", { mode: "number" }).references(() => pengguna.id, {
      onDelete: "set null",
    }),
    aksi: varchar("aksi", { length: 60 }).notNull(),
    ref: varchar("ref", { length: 80 }).notNull(),
    perubahan: jsonb("perubahan").notNull(),
    waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ix_audit_waktu").on(table.waktu)],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    login: varchar("login", { length: 120 }).notNull(),
    gagalAt: timestamp("gagal_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ix_login_attempts_login_waktu").on(table.login, table.gagalAt)],
);

export const idempotencyKeys = pgTable(
  "idempotency_keys",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    key: varchar("key", { length: 128 }).notNull().unique(),
    endpoint: varchar("endpoint", { length: 120 }).notNull(),
    payloadHash: char("payload_hash", { length: 64 }).notNull(),
    statusCode: integer("status_code").notNull(),
    responseBody: jsonb("response_body").notNull(),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ix_idempotency_dibuat").on(table.dibuatAt)],
);

// === Tahap 2 · Ingest, Deduplikasi, dan Pemetaan SKU ===

export const item = pgTable("item", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  sku: varchar("sku", { length: 40 }).notNull().unique(),
  nama: varchar("nama", { length: 120 }).notNull(),
});

export const skuMapping = pgTable(
  "sku_mapping",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    tokoId: bigint("toko_id", { mode: "number" })
      .notNull()
      .references(() => toko.id, { onDelete: "cascade" }),
    listingIdAsal: varchar("listing_id_asal", { length: 80 }).notNull(),
    itemId: bigint("item_id", { mode: "number" })
      .notNull()
      .references(() => item.id, { onDelete: "restrict" }),
    aktif: boolean("aktif").notNull().default(true),
  },
  (table) => [
    unique("uq_sku_mapping_toko_listing").on(table.tokoId, table.listingIdAsal),
  ],
);

export const pemetaanStatusKanal = pgTable(
  "pemetaan_status_kanal",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    kanal: varchar("kanal", { length: 20 }).notNull(),
    statusKanal: varchar("status_kanal", { length: 60 }).notNull(),
    statusInternal: varchar("status_internal", { length: 24 }).notNull(),
  },
  (table) => [
    unique("uq_pemetaan_status_kanal").on(table.kanal, table.statusKanal),
    check(
      "chk_pemetaan_kanal",
      sql`${table.kanal} IN ('shopee','tiktok','tokopedia','wa')`,
    ),
    check(
      "chk_pemetaan_status_internal",
      sql`${table.statusInternal} IN ('belum_dibayar','diproses_admin','menunggu_diresi','sudah_diresi','menunggu_pickup','dikirim','selesai','retur','dibatalkan')`,
    ),
  ],
);

export const simRun = pgTable(
  "sim_run",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    tokoId: bigint("toko_id", { mode: "number" })
      .notNull()
      .references(() => toko.id, { onDelete: "restrict" }),
    dipicuOleh: bigint("dipicu_oleh", { mode: "number" })
      .notNull()
      .references(() => pengguna.id, { onDelete: "restrict" }),
    skenario: varchar("skenario", { length: 40 }).notNull(),
    seed: integer("seed").notNull(),
    jumlahBaru: integer("jumlah_baru").notNull().default(0),
    jumlahDuplikat: integer("jumlah_duplikat").notNull().default(0),
    jumlahTinjauan: integer("jumlah_tinjauan").notNull().default(0),
    jumlahGagal: integer("jumlah_gagal").notNull().default(0),
    status: varchar("status", { length: 16 }).notNull().default("berjalan"),
    mulaiAt: timestamp("mulai_at", { withTimezone: true }).notNull().defaultNow(),
    selesaiAt: timestamp("selesai_at", { withTimezone: true }),
  },
  (table) => [
    check("chk_sim_run_status", sql`${table.status} IN ('berjalan','selesai','gagal')`),
    uniqueIndex("uq_sim_run_berjalan_toko")
      .on(table.tokoId)
      .where(sql`${table.status} = 'berjalan'`),
  ],
);

export const ingestEvent = pgTable(
  "ingest_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    runId: bigint("run_id", { mode: "number" }).references(() => simRun.id, {
      onDelete: "set null",
    }),
    tokoId: bigint("toko_id", { mode: "number" })
      .notNull()
      .references(() => toko.id, { onDelete: "restrict" }),
    idAsal: varchar("id_asal", { length: 80 }).notNull(),
    payloadHash: char("payload_hash", { length: 64 }).notNull(),
    payload: jsonb("payload").notNull(),
    hasil: varchar("hasil", { length: 16 }).notNull(),
    diterimaAt: timestamp("diterima_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("uq_ingest_event_toko_asal_hash").on(
      table.tokoId,
      table.idAsal,
      table.payloadHash,
    ),
    check(
      "chk_ingest_event_hasil",
      sql`${table.hasil} IN ('baru','duplikat','konflik','tinjauan','gagal')`,
    ),
  ],
);

export const pesanan = pgTable(
  "pesanan",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    tokoId: bigint("toko_id", { mode: "number" })
      .notNull()
      .references(() => toko.id, { onDelete: "restrict" }),
    simRunId: bigint("sim_run_id", { mode: "number" }).references(() => simRun.id, {
      onDelete: "set null",
    }),
    idAsal: varchar("id_asal", { length: 80 }).notNull(),
    status: varchar("status", { length: 24 }).notNull(),
    namaPenerimaEnc: bytea("nama_penerima_enc").notNull(),
    hpEnc: bytea("hp_enc").notNull(),
    alamatEnc: bytea("alamat_enc").notNull(),
    namaPenerimaBidx: text("nama_penerima_bidx")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    kota: varchar("kota", { length: 80 }).notNull(),
    ekspedisiDiminta: varchar("ekspedisi_diminta", { length: 32 }),
    total: numeric("total", { precision: 16, scale: 2 }).notNull(),
    metodeBayar: varchar("metode_bayar", { length: 16 }).notNull(),
    waktuOrder: timestamp("waktu_order", { withTimezone: true }).notNull(),
    waktuBayar: timestamp("waktu_bayar", { withTimezone: true }),
    batasKirim: timestamp("batas_kirim", { withTimezone: true }),
    versi: integer("versi").notNull().default(1),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
    diubahAt: timestamp("diubah_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("uq_pesanan_toko_id_asal").on(table.tokoId, table.idAsal),
    check(
      "chk_pesanan_status",
      sql`${table.status} IN ('belum_dibayar','diproses_admin','menunggu_diresi','sudah_diresi','menunggu_pickup','dikirim','selesai','retur','dibatalkan')`,
    ),
    index("ix_pesanan_toko_waktu").on(table.tokoId, sql`${table.waktuOrder} DESC`),
    index("ix_pesanan_status_batas").on(table.status, table.batasKirim),
  ],
);

export const barisPesanan = pgTable(
  "baris_pesanan",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pesananId: bigint("pesanan_id", { mode: "number" })
      .notNull()
      .references(() => pesanan.id, { onDelete: "cascade" }),
    itemId: bigint("item_id", { mode: "number" }).references(() => item.id, {
      onDelete: "restrict",
    }),
    listingIdAsal: varchar("listing_id_asal", { length: 80 }).notNull(),
    qty: integer("qty").notNull(),
    harga: numeric("harga", { precision: 16, scale: 2 }).notNull(),
    statusPemetaan: varchar("status_pemetaan", { length: 16 }).notNull(),
  },
  (table) => [
    check("chk_baris_qty_pos", sql`${table.qty} > 0`),
    check("chk_baris_harga_nonneg", sql`${table.harga} >= 0`),
    check(
      "chk_baris_status_pemetaan",
      sql`${table.statusPemetaan} IN ('terpetakan','tinjauan')`,
    ),
    index("ix_baris_pesanan_induk").on(table.pesananId),
  ],
);

export const statusLog = pgTable(
  "status_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pesananId: bigint("pesanan_id", { mode: "number" })
      .notNull()
      .references(() => pesanan.id, { onDelete: "restrict" }),
    pelakuId: bigint("pelaku_id", { mode: "number" }).references(() => pengguna.id, {
      onDelete: "set null",
    }),
    dariStatus: varchar("dari_status", { length: 24 }),
    keStatus: varchar("ke_status", { length: 24 }).notNull(),
    sumber: varchar("sumber", { length: 16 }).notNull(),
    alasan: varchar("alasan", { length: 200 }),
    waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "chk_status_log_sumber",
      sql`${table.sumber} IN ('staf','simulator','sistem')`,
    ),
    index("ix_status_log_pesanan").on(table.pesananId, table.waktu),
  ],
);

export const antreanTinjauan = pgTable(
  "antrean_tinjauan",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    barisId: bigint("baris_id", { mode: "number" }).references(() => barisPesanan.id, {
      onDelete: "cascade",
    }),
    pesananId: bigint("pesanan_id", { mode: "number" })
      .notNull()
      .references(() => pesanan.id, { onDelete: "cascade" }),
    alasan: varchar("alasan", { length: 40 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("terbuka"),
    diselesaikanOleh: bigint("diselesaikan_oleh", { mode: "number" }).references(
      () => pengguna.id,
      { onDelete: "set null" },
    ),
    diselesaikanAt: timestamp("diselesaikan_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "chk_tinjauan_alasan",
      sql`${table.alasan} IN ('sku_tak_dikenal','konflik_payload','status_tak_dikenal','harga_tidak_valid')`,
    ),
    check("chk_tinjauan_status", sql`${table.status} IN ('terbuka','selesai')`),
    uniqueIndex("uq_tinjauan_terbuka")
      .on(table.barisId)
      .where(sql`${table.status} = 'terbuka'`),
    uniqueIndex("uq_tinjauan_pesanan_terbuka")
      .on(table.pesananId, table.alasan)
      .where(sql`${table.barisId} IS NULL AND ${table.status} = 'terbuka'`),
  ],
);

export const catatanPesanan = pgTable(
  "catatan_pesanan",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pesananId: bigint("pesanan_id", { mode: "number" })
      .notNull()
      .references(() => pesanan.id, { onDelete: "cascade" }),
    penulisId: bigint("penulis_id", { mode: "number" })
      .notNull()
      .references(() => pengguna.id, { onDelete: "restrict" }),
    isi: varchar("isi", { length: 500 }).notNull(),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ix_catatan_pesanan_induk").on(table.pesananId)],
);

// === Tahap 4 · Fulfillment (Pengiriman & Retur Ringkas) ===

export const pengiriman = pgTable(
  "pengiriman",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pesananId: bigint("pesanan_id", { mode: "number" })
      .notNull()
      .unique()
      .references(() => pesanan.id, { onDelete: "restrict" }),
    ekspedisiId: bigint("ekspedisi_id", { mode: "number" })
      .notNull()
      .references(() => ekspedisi.id, { onDelete: "restrict" }),
    resi: varchar("resi", { length: 40 }).notNull().unique(),
    status: varchar("status", { length: 20 }).notNull(),
    resiTerbitAt: timestamp("resi_terbit_at", { withTimezone: true }),
    pickupAt: timestamp("pickup_at", { withTimezone: true }),
    selesaiAt: timestamp("selesai_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "chk_pengiriman_status",
      sql`${table.status} IN ('menunggu_diresi','sudah_diresi','menunggu_pickup','dikirim','selesai','retur')`,
    ),
    index("ix_pengiriman_resi").on(table.resi),
  ],
);

export const tiketRetur = pgTable(
  "tiket_retur",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pesananId: bigint("pesanan_id", { mode: "number" })
      .notNull()
      .references(() => pesanan.id, { onDelete: "restrict" }),
    alasan: varchar("alasan", { length: 200 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("terbuka"),
    dibuatOleh: bigint("dibuat_oleh", { mode: "number" }).references(() => pengguna.id, {
      onDelete: "set null",
    }),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("chk_tiket_retur_status", sql`${table.status} IN ('terbuka','diproses','selesai')`),
    index("ix_tiket_retur_pesanan").on(table.pesananId),
  ],
);

// === Modul Stok Opname, Kartu Stok AS-IS & Produksi (PO) ===

export const stokGudang = pgTable("stok_gudang", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  itemId: bigint("item_id", { mode: "number" })
    .notNull()
    .unique()
    .references(() => item.id, { onDelete: "restrict" }),
  seri: varchar("seri", { length: 60 }).notNull().default("CASUAL SERIES"),
  kategori: varchar("kategori", { length: 60 }).notNull().default("Casual Motif"),
  vendor: varchar("vendor", { length: 60 }).notNull().default("Aurora"),
  lokasiRak: varchar("lokasi_rak", { length: 40 }).notNull(),
  hpp: numeric("hpp", { precision: 16, scale: 2 }).notNull().default("0.00"),
  hargaNormal: numeric("harga_normal", { precision: 16, scale: 2 }).notNull().default("0.00"),
  stokAwal: integer("stok_awal").notNull().default(0),
  masukPo: integer("masuk_po").notNull().default(0),
  keluarShopee: integer("keluar_shopee").notNull().default(0),
  keluarTiktokTokped: integer("keluar_tiktok_tokped").notNull().default(0),
  keluarWaOffline: integer("keluar_wa_offline").notNull().default(0),
  keluarToco: integer("keluar_toco").notNull().default(0),
  keluarPromosi: integer("keluar_promosi").notNull().default(0),
  adjustment: integer("adjustment").notNull().default(0),
  stokSistem: integer("stok_sistem").notNull().default(0),
  stokMinimum: integer("stok_minimum").notNull().default(10),
  diubahAt: timestamp("diubah_at", { withTimezone: true }).notNull().defaultNow(),
});

export const poMasuk = pgTable(
  "po_masuk",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    tanggal: varchar("tanggal", { length: 20 }).notNull(),
    noBatch: integer("no_batch").notNull(),
    catatan: varchar("catatan", { length: 200 }).notNull(),
    vendor: varchar("vendor", { length: 60 }).notNull().default("Aurora"),
    itemId: bigint("item_id", { mode: "number" })
      .notNull()
      .references(() => item.id, { onDelete: "restrict" }),
    kategori: varchar("kategori", { length: 60 }).notNull(),
    hpp: numeric("hpp", { precision: 16, scale: 2 }).notNull(),
    qty: integer("qty").notNull(),
    total: numeric("total", { precision: 16, scale: 2 }).notNull(),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("chk_po_masuk_qty_pos", sql`${table.qty} > 0`),
    index("ix_po_masuk_tanggal").on(table.tanggal),
    index("ix_po_masuk_item").on(table.itemId),
  ],
);

export const pengeluaranPromosi = pgTable(
  "pengeluaran_promosi",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    tanggal: varchar("tanggal", { length: 20 }).notNull(),
    no: integer("no").notNull(),
    deskripsi: varchar("deskripsi", { length: 200 }).notNull(),
    itemId: bigint("item_id", { mode: "number" })
      .notNull()
      .references(() => item.id, { onDelete: "restrict" }),
    kategori: varchar("kategori", { length: 60 }).notNull(),
    hpp: numeric("hpp", { precision: 16, scale: 2 }).notNull(),
    qty: integer("qty").notNull(),
    total: numeric("total", { precision: 16, scale: 2 }).notNull(),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("chk_promosi_qty_pos", sql`${table.qty} > 0`),
    index("ix_promosi_item").on(table.itemId),
  ],
);

export const sesiOpname = pgTable(
  "sesi_opname",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    kodeSesi: varchar("kode_sesi", { length: 40 }).notNull().unique(),
    lokasi: varchar("lokasi", { length: 80 }).notNull(),
    status: varchar("status", { length: 24 }).notNull().default("berjalan"),
    dibuatOleh: bigint("dibuat_oleh", { mode: "number" })
      .notNull()
      .references(() => pengguna.id, { onDelete: "restrict" }),
    disetujuiOleh: bigint("disetujui_oleh", { mode: "number" }).references(
      () => pengguna.id,
      { onDelete: "set null" },
    ),
    catatanApproval: varchar("catatan_approval", { length: 300 }),
    mulaiAt: timestamp("mulai_at", { withTimezone: true }).notNull().defaultNow(),
    selesaiAt: timestamp("selesai_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "chk_sesi_opname_status",
      sql`${table.status} IN ('berjalan','menunggu_approval','disetujui','ditolak')`,
    ),
  ],
);

export const barisOpname = pgTable(
  "baris_opname",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    sesiId: bigint("sesi_id", { mode: "number" })
      .notNull()
      .references(() => sesiOpname.id, { onDelete: "cascade" }),
    itemId: bigint("item_id", { mode: "number" })
      .notNull()
      .references(() => item.id, { onDelete: "restrict" }),
    stokSistem: integer("stok_sistem").notNull(),
    stokFisik: integer("stok_fisik"),
    selisih: integer("selisih"),
    catatan: varchar("catatan", { length: 200 }),
  },
  (table) => [
    unique("uq_baris_opname_sesi_item").on(table.sesiId, table.itemId),
    index("ix_baris_opname_sesi").on(table.sesiId),
  ],
);


// === Modul Produksi & Tracker QR Batch (Aurora → AGF) ===

export const batchProduksi = pgTable(
  "batch_produksi",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    kodeBatch: varchar("kode_batch", { length: 40 }).notNull().unique(),
    qrToken: varchar("qr_token", { length: 40 }).unique(),
    itemId: bigint("item_id", { mode: "number" })
      .notNull()
      .references(() => item.id, { onDelete: "restrict" }),
    operatorRajut: varchar("operator_rajut", { length: 80 }).notNull(),
    mesin: varchar("mesin", { length: 40 }).notNull(),
    tahap: varchar("tahap", { length: 24 }).notNull().default("rajut"),
    jenisJasa: varchar("jenis_jasa", { length: 12 }).notNull().default("obras"),
    pelaksanaLuar: varchar("pelaksana_luar", { length: 80 }),
    idSerahObras: varchar("id_serah_obras", { length: 48 }),
    qtyRajut: integer("qty_rajut").notNull(),
    qtyKirimObras: integer("qty_kirim_obras"),
    qtyKembaliObras: integer("qty_kembali_obras"),
    qtyBaik: integer("qty_baik"),
    qtyCacat: integer("qty_cacat"),
    qtyDilepas: integer("qty_dilepas"),
    qtyDiterimaGudang: integer("qty_diterima_gudang"),
    qrDicetakKali: integer("qr_dicetak_kali").notNull().default(0),
    poMasukId: bigint("po_masuk_id", { mode: "number" }).references(() => poMasuk.id, {
      onDelete: "set null",
    }),
    versi: integer("versi").notNull().default(1),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
    diubahAt: timestamp("diubah_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "chk_batch_tahap",
      sql`${table.tahap} IN ('rajut','di_obras','kembali_obras','qr_terbit','oven','qc_selesai','dilepas','diterima_gudang')`,
    ),
    check("chk_batch_jenis_jasa", sql`${table.jenisJasa} IN ('obras','makloon')`),
    check("chk_batch_qty_rajut_pos", sql`${table.qtyRajut} > 0`),
    check(
      "chk_batch_qc_total",
      sql`${table.qtyBaik} IS NULL OR ${table.qtyBaik} + ${table.qtyCacat} = ${table.qtyKembaliObras}`,
    ),
    check(
      "chk_batch_lepas_le_baik",
      sql`${table.qtyDilepas} IS NULL OR ${table.qtyDilepas} <= ${table.qtyBaik}`,
    ),
    check(
      "chk_batch_terima_le_lepas",
      sql`${table.qtyDiterimaGudang} IS NULL OR ${table.qtyDiterimaGudang} <= ${table.qtyDilepas}`,
    ),
    index("ix_batch_tahap_diubah").on(table.tahap, table.diubahAt),
    index("ix_batch_item").on(table.itemId),
  ],
);

export const jejakBatch = pgTable(
  "jejak_batch",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    batchId: bigint("batch_id", { mode: "number" })
      .notNull()
      .references(() => batchProduksi.id, { onDelete: "restrict" }),
    tahap: varchar("tahap", { length: 24 }).notNull(),
    aksi: varchar("aksi", { length: 24 }).notNull(),
    aktorId: bigint("aktor_id", { mode: "number" }).references(() => pengguna.id, {
      onDelete: "set null",
    }),
    qty: integer("qty"),
    catatan: varchar("catatan", { length: 300 }),
    waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ix_jejak_batch_batch_waktu").on(table.batchId, table.waktu)],
);


// === Modul Keuangan & Rekonsiliasi Payout (Khusus Owner) ===

export const rekonsiliasiPayout = pgTable(
  "rekonsiliasi_payout",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    noPesanan: varchar("no_pesanan", { length: 64 }).notNull().unique(),
    kanal: varchar("kanal", { length: 24 }).notNull(),
    periode: varchar("periode", { length: 7 }).notNull(),
    tanggalOrder: varchar("tanggal_order", { length: 10 }).notNull(),
    tanggalCair: varchar("tanggal_cair", { length: 10 }),
    statusPencairan: varchar("status_pencairan", { length: 32 }).notNull().default("belum_cocok"),
    ringkasanItem: varchar("ringkasan_item", { length: 240 }).notNull(),
    grossSales: numeric("gross_sales", { precision: 16, scale: 2 }).notNull(),
    biayaAdminKomisi: numeric("biaya_admin_komisi", { precision: 16, scale: 2 }).notNull().default("0.00"),
    biayaLayananDanXtra: numeric("biaya_layanan_dan_xtra", { precision: 16, scale: 2 }).notNull().default("0.00"),
    biayaProsesPesanan: numeric("biaya_proses_pesanan", { precision: 16, scale: 2 }).notNull().default("0.00"),
    biayaIklanDanAms: numeric("biaya_iklan_dan_ams", { precision: 16, scale: 2 }).notNull().default("0.00"),
    selisihOngkirDanSubsidi: numeric("selisih_ongkir_dan_subsidi", { precision: 16, scale: 2 }).notNull().default("0.00"),
    voucherDanLainnya: numeric("voucher_dan_lainnya", { precision: 16, scale: 2 }).notNull().default("0.00"),
    nettDiterima: numeric("nett_diterima", { precision: 16, scale: 2 }).notNull(),
    hpp: numeric("hpp", { precision: 16, scale: 2 }).notNull(),
    kerugianHilang: numeric("kerugian_hilang", { precision: 16, scale: 2 }).notNull().default("0.00"),
    catatan: varchar("catatan", { length: 300 }).notNull().default(""),
    dibuatAt: timestamp("dibuat_at", { withTimezone: true }).notNull().defaultNow(),
    diubahAt: timestamp("diubah_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "chk_rekonsiliasi_kanal",
      sql`${table.kanal} IN ('shopee','tiktok_tokopedia','whatsapp_offline','toco')`,
    ),
    check(
      "chk_rekonsiliasi_status",
      sql`${table.statusPencairan} IN ('cair_bulan_ini','pending_bulan_depan','belum_cocok','hilang_tanpa_kompensasi')`,
    ),
    index("ix_rekonsiliasi_periode_kanal").on(table.periode, table.kanal),
    index("ix_rekonsiliasi_status").on(table.statusPencairan),
  ],
);
