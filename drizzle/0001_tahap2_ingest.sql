CREATE TABLE "antrean_tinjauan" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "antrean_tinjauan_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"baris_id" bigint,
	"pesanan_id" bigint NOT NULL,
	"alasan" varchar(40) NOT NULL,
	"status" varchar(16) DEFAULT 'terbuka' NOT NULL,
	"diselesaikan_oleh" bigint,
	"diselesaikan_at" timestamp with time zone,
	CONSTRAINT "chk_tinjauan_alasan" CHECK ("antrean_tinjauan"."alasan" IN ('sku_tak_dikenal','konflik_payload','status_tak_dikenal','harga_tidak_valid')),
	CONSTRAINT "chk_tinjauan_status" CHECK ("antrean_tinjauan"."status" IN ('terbuka','selesai'))
);
--> statement-breakpoint
CREATE TABLE "baris_pesanan" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "baris_pesanan_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pesanan_id" bigint NOT NULL,
	"item_id" bigint,
	"listing_id_asal" varchar(80) NOT NULL,
	"qty" integer NOT NULL,
	"harga" numeric(16, 2) NOT NULL,
	"status_pemetaan" varchar(16) NOT NULL,
	CONSTRAINT "chk_baris_qty_pos" CHECK ("baris_pesanan"."qty" > 0),
	CONSTRAINT "chk_baris_harga_nonneg" CHECK ("baris_pesanan"."harga" >= 0),
	CONSTRAINT "chk_baris_status_pemetaan" CHECK ("baris_pesanan"."status_pemetaan" IN ('terpetakan','tinjauan'))
);
--> statement-breakpoint
CREATE TABLE "catatan_pesanan" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "catatan_pesanan_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pesanan_id" bigint NOT NULL,
	"penulis_id" bigint NOT NULL,
	"isi" varchar(500) NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingest_event" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ingest_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"run_id" bigint,
	"toko_id" bigint NOT NULL,
	"id_asal" varchar(80) NOT NULL,
	"payload_hash" char(64) NOT NULL,
	"payload" jsonb NOT NULL,
	"hasil" varchar(16) NOT NULL,
	"diterima_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_ingest_event_toko_asal_hash" UNIQUE("toko_id","id_asal","payload_hash"),
	CONSTRAINT "chk_ingest_event_hasil" CHECK ("ingest_event"."hasil" IN ('baru','duplikat','konflik','tinjauan','gagal'))
);
--> statement-breakpoint
CREATE TABLE "item" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "item_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"sku" varchar(40) NOT NULL,
	"nama" varchar(120) NOT NULL,
	CONSTRAINT "item_sku_unique" UNIQUE("sku")
);
--> statement-breakpoint
CREATE TABLE "pemetaan_status_kanal" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pemetaan_status_kanal_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kanal" varchar(20) NOT NULL,
	"status_kanal" varchar(60) NOT NULL,
	"status_internal" varchar(24) NOT NULL,
	CONSTRAINT "uq_pemetaan_status_kanal" UNIQUE("kanal","status_kanal"),
	CONSTRAINT "chk_pemetaan_kanal" CHECK ("pemetaan_status_kanal"."kanal" IN ('shopee','tiktok','tokopedia','wa')),
	CONSTRAINT "chk_pemetaan_status_internal" CHECK ("pemetaan_status_kanal"."status_internal" IN ('belum_dibayar','diproses_admin','menunggu_diresi','sudah_diresi','menunggu_pickup','dikirim','selesai','retur','dibatalkan'))
);
--> statement-breakpoint
CREATE TABLE "pesanan" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pesanan_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"toko_id" bigint NOT NULL,
	"sim_run_id" bigint,
	"id_asal" varchar(80) NOT NULL,
	"status" varchar(24) NOT NULL,
	"nama_penerima_enc" "bytea" NOT NULL,
	"hp_enc" "bytea" NOT NULL,
	"alamat_enc" "bytea" NOT NULL,
	"nama_penerima_bidx" text[] DEFAULT '{}'::text[] NOT NULL,
	"kota" varchar(80) NOT NULL,
	"ekspedisi_diminta" varchar(32),
	"total" numeric(16, 2) NOT NULL,
	"metode_bayar" varchar(16) NOT NULL,
	"waktu_order" timestamp with time zone NOT NULL,
	"waktu_bayar" timestamp with time zone,
	"batas_kirim" timestamp with time zone,
	"versi" integer DEFAULT 1 NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_pesanan_toko_id_asal" UNIQUE("toko_id","id_asal"),
	CONSTRAINT "chk_pesanan_status" CHECK ("pesanan"."status" IN ('belum_dibayar','diproses_admin','menunggu_diresi','sudah_diresi','menunggu_pickup','dikirim','selesai','retur','dibatalkan'))
);
--> statement-breakpoint
CREATE TABLE "sim_run" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sim_run_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"toko_id" bigint NOT NULL,
	"dipicu_oleh" bigint NOT NULL,
	"skenario" varchar(40) NOT NULL,
	"seed" integer NOT NULL,
	"jumlah_baru" integer DEFAULT 0 NOT NULL,
	"jumlah_duplikat" integer DEFAULT 0 NOT NULL,
	"jumlah_tinjauan" integer DEFAULT 0 NOT NULL,
	"jumlah_gagal" integer DEFAULT 0 NOT NULL,
	"status" varchar(16) DEFAULT 'berjalan' NOT NULL,
	"mulai_at" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai_at" timestamp with time zone,
	CONSTRAINT "chk_sim_run_status" CHECK ("sim_run"."status" IN ('berjalan','selesai','gagal'))
);
--> statement-breakpoint
CREATE TABLE "sku_mapping" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sku_mapping_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"toko_id" bigint NOT NULL,
	"listing_id_asal" varchar(80) NOT NULL,
	"item_id" bigint NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "uq_sku_mapping_toko_listing" UNIQUE("toko_id","listing_id_asal")
);
--> statement-breakpoint
CREATE TABLE "status_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "status_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pesanan_id" bigint NOT NULL,
	"pelaku_id" bigint,
	"dari_status" varchar(24),
	"ke_status" varchar(24) NOT NULL,
	"sumber" varchar(16) NOT NULL,
	"alasan" varchar(200),
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_status_log_sumber" CHECK ("status_log"."sumber" IN ('staf','simulator','sistem'))
);
--> statement-breakpoint
ALTER TABLE "antrean_tinjauan" ADD CONSTRAINT "antrean_tinjauan_baris_id_baris_pesanan_id_fk" FOREIGN KEY ("baris_id") REFERENCES "public"."baris_pesanan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "antrean_tinjauan" ADD CONSTRAINT "antrean_tinjauan_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "antrean_tinjauan" ADD CONSTRAINT "antrean_tinjauan_diselesaikan_oleh_pengguna_id_fk" FOREIGN KEY ("diselesaikan_oleh") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_pesanan" ADD CONSTRAINT "baris_pesanan_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_pesanan" ADD CONSTRAINT "baris_pesanan_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catatan_pesanan" ADD CONSTRAINT "catatan_pesanan_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catatan_pesanan" ADD CONSTRAINT "catatan_pesanan_penulis_id_pengguna_id_fk" FOREIGN KEY ("penulis_id") REFERENCES "public"."pengguna"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingest_event" ADD CONSTRAINT "ingest_event_run_id_sim_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."sim_run"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingest_event" ADD CONSTRAINT "ingest_event_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesanan" ADD CONSTRAINT "pesanan_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesanan" ADD CONSTRAINT "pesanan_sim_run_id_sim_run_id_fk" FOREIGN KEY ("sim_run_id") REFERENCES "public"."sim_run"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sim_run" ADD CONSTRAINT "sim_run_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sim_run" ADD CONSTRAINT "sim_run_dipicu_oleh_pengguna_id_fk" FOREIGN KEY ("dipicu_oleh") REFERENCES "public"."pengguna"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sku_mapping" ADD CONSTRAINT "sku_mapping_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sku_mapping" ADD CONSTRAINT "sku_mapping_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "status_log" ADD CONSTRAINT "status_log_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "status_log" ADD CONSTRAINT "status_log_pelaku_id_pengguna_id_fk" FOREIGN KEY ("pelaku_id") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_tinjauan_terbuka" ON "antrean_tinjauan" USING btree ("baris_id") WHERE "antrean_tinjauan"."status" = 'terbuka';--> statement-breakpoint
CREATE UNIQUE INDEX "uq_tinjauan_pesanan_terbuka" ON "antrean_tinjauan" USING btree ("pesanan_id","alasan") WHERE "antrean_tinjauan"."baris_id" IS NULL AND "antrean_tinjauan"."status" = 'terbuka';--> statement-breakpoint
CREATE INDEX "ix_baris_pesanan_induk" ON "baris_pesanan" USING btree ("pesanan_id");--> statement-breakpoint
CREATE INDEX "ix_catatan_pesanan_induk" ON "catatan_pesanan" USING btree ("pesanan_id");--> statement-breakpoint
CREATE INDEX "ix_pesanan_toko_waktu" ON "pesanan" USING btree ("toko_id","waktu_order" DESC);--> statement-breakpoint
CREATE INDEX "ix_pesanan_status_batas" ON "pesanan" USING btree ("status","batas_kirim");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_sim_run_berjalan_toko" ON "sim_run" USING btree ("toko_id") WHERE "sim_run"."status" = 'berjalan';--> statement-breakpoint
CREATE INDEX "ix_status_log_pesanan" ON "status_log" USING btree ("pesanan_id","waktu");