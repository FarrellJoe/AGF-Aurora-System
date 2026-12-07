CREATE TABLE "audit" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pelaku_id" bigint,
	"aksi" varchar(60) NOT NULL,
	"ref" varchar(80) NOT NULL,
	"perubahan" jsonb NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ekspedisi" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ekspedisi_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kode" varchar(32) NOT NULL,
	"nama" varchar(80) NOT NULL,
	"jenis" varchar(16) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "ekspedisi_kode_unique" UNIQUE("kode"),
	CONSTRAINT "chk_ekspedisi_jenis" CHECK ("ekspedisi"."jenis" IN ('reguler','instant','sameday'))
);
--> statement-breakpoint
CREATE TABLE "idempotency_keys" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "idempotency_keys_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"key" varchar(128) NOT NULL,
	"endpoint" varchar(120) NOT NULL,
	"payload_hash" char(64) NOT NULL,
	"status_code" integer NOT NULL,
	"response_body" jsonb NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idempotency_keys_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "login_attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"login" varchar(120) NOT NULL,
	"gagal_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengguna" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pengguna_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"login" varchar(120) NOT NULL,
	"nama" varchar(120) DEFAULT '' NOT NULL,
	"hash_sandi" varchar(255) NOT NULL,
	"status" varchar(16) DEFAULT 'aktif' NOT NULL,
	CONSTRAINT "pengguna_login_unique" UNIQUE("login"),
	CONSTRAINT "chk_pengguna_status" CHECK ("pengguna"."status" IN ('aktif','nonaktif','terkunci'))
);
--> statement-breakpoint
CREATE TABLE "penugasan_peran" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "penugasan_peran_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pengguna_id" bigint NOT NULL,
	"peran" varchar(32) NOT NULL,
	"toko_id" bigint,
	CONSTRAINT "uq_penugasan_pengguna_peran_toko" UNIQUE("pengguna_id","peran","toko_id"),
	CONSTRAINT "chk_penugasan_peran" CHECK ("penugasan_peran"."peran" IN ('owner','sales_admin','fulfillment','warehouse','demo_tester'))
);
--> statement-breakpoint
CREATE TABLE "sesi" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sesi_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pengguna_id" bigint NOT NULL,
	"refresh_hash" char(64) NOT NULL,
	"kedaluwarsa_at" timestamp with time zone NOT NULL,
	"dicabut_at" timestamp with time zone,
	CONSTRAINT "sesi_refresh_hash_unique" UNIQUE("refresh_hash")
);
--> statement-breakpoint
CREATE TABLE "toko" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "toko_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kanal" varchar(20) NOT NULL,
	"kode_toko" varchar(60) NOT NULL,
	"nama" varchar(120) NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"mode_uji" boolean DEFAULT false NOT NULL,
	CONSTRAINT "uq_toko_kanal_kode" UNIQUE("kanal","kode_toko"),
	CONSTRAINT "chk_toko_kanal" CHECK ("toko"."kanal" IN ('shopee','tiktok','tokopedia','wa'))
);
--> statement-breakpoint
ALTER TABLE "audit" ADD CONSTRAINT "audit_pelaku_id_pengguna_id_fk" FOREIGN KEY ("pelaku_id") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penugasan_peran" ADD CONSTRAINT "penugasan_peran_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penugasan_peran" ADD CONSTRAINT "penugasan_peran_toko_id_toko_id_fk" FOREIGN KEY ("toko_id") REFERENCES "public"."toko"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi" ADD CONSTRAINT "sesi_pengguna_id_pengguna_id_fk" FOREIGN KEY ("pengguna_id") REFERENCES "public"."pengguna"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_audit_waktu" ON "audit" USING btree ("waktu");--> statement-breakpoint
CREATE INDEX "ix_idempotency_dibuat" ON "idempotency_keys" USING btree ("dibuat_at");--> statement-breakpoint
CREATE INDEX "ix_login_attempts_login_waktu" ON "login_attempts" USING btree ("login","gagal_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_penugasan_global_peran" ON "penugasan_peran" USING btree ("pengguna_id","peran") WHERE "penugasan_peran"."toko_id" IS NULL;--> statement-breakpoint
CREATE INDEX "ix_sesi_pengguna" ON "sesi" USING btree ("pengguna_id");