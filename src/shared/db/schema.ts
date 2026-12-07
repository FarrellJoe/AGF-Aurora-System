import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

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
      sql`${table.peran} IN ('owner','sales_admin','fulfillment','warehouse','demo_tester')`,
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
