CREATE TABLE "baris_opname" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "baris_opname_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"sesi_id" bigint NOT NULL,
	"item_id" bigint NOT NULL,
	"stok_sistem" integer NOT NULL,
	"stok_fisik" integer,
	"selisih" integer,
	"catatan" varchar(200),
	CONSTRAINT "uq_baris_opname_sesi_item" UNIQUE("sesi_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "sesi_opname" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sesi_opname_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kode_sesi" varchar(40) NOT NULL,
	"lokasi" varchar(80) NOT NULL,
	"status" varchar(24) DEFAULT 'berjalan' NOT NULL,
	"dibuat_oleh" bigint NOT NULL,
	"disetujui_oleh" bigint,
	"catatan_approval" varchar(300),
	"mulai_at" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai_at" timestamp with time zone,
	CONSTRAINT "sesi_opname_kode_sesi_unique" UNIQUE("kode_sesi"),
	CONSTRAINT "chk_sesi_opname_status" CHECK ("sesi_opname"."status" IN ('berjalan','menunggu_approval','disetujui','ditolak'))
);
--> statement-breakpoint
CREATE TABLE "stok_gudang" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stok_gudang_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"item_id" bigint NOT NULL,
	"lokasi_rak" varchar(40) NOT NULL,
	"stok_sistem" integer DEFAULT 0 NOT NULL,
	"stok_minimum" integer DEFAULT 15 NOT NULL,
	"diubah_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stok_gudang_item_id_unique" UNIQUE("item_id"),
	CONSTRAINT "chk_stok_sistem_nonneg" CHECK ("stok_gudang"."stok_sistem" >= 0)
);
--> statement-breakpoint
ALTER TABLE "baris_opname" ADD CONSTRAINT "baris_opname_sesi_id_sesi_opname_id_fk" FOREIGN KEY ("sesi_id") REFERENCES "public"."sesi_opname"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "baris_opname" ADD CONSTRAINT "baris_opname_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi_opname" ADD CONSTRAINT "sesi_opname_dibuat_oleh_pengguna_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."pengguna"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi_opname" ADD CONSTRAINT "sesi_opname_disetujui_oleh_pengguna_id_fk" FOREIGN KEY ("disetujui_oleh") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD CONSTRAINT "stok_gudang_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_baris_opname_sesi" ON "baris_opname" USING btree ("sesi_id");