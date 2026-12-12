CREATE TABLE "batch_produksi" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "batch_produksi_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kode_batch" varchar(40) NOT NULL,
	"qr_token" varchar(40),
	"item_id" bigint NOT NULL,
	"operator_rajut" varchar(80) NOT NULL,
	"mesin" varchar(40) NOT NULL,
	"tahap" varchar(24) DEFAULT 'rajut' NOT NULL,
	"jenis_jasa" varchar(12) DEFAULT 'obras' NOT NULL,
	"pelaksana_luar" varchar(80),
	"id_serah_obras" varchar(48),
	"qty_rajut" integer NOT NULL,
	"qty_kirim_obras" integer,
	"qty_kembali_obras" integer,
	"qty_baik" integer,
	"qty_cacat" integer,
	"qty_dilepas" integer,
	"qty_diterima_gudang" integer,
	"qr_dicetak_kali" integer DEFAULT 0 NOT NULL,
	"po_masuk_id" bigint,
	"versi" integer DEFAULT 1 NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_produksi_kode_batch_unique" UNIQUE("kode_batch"),
	CONSTRAINT "batch_produksi_qr_token_unique" UNIQUE("qr_token"),
	CONSTRAINT "chk_batch_tahap" CHECK ("batch_produksi"."tahap" IN ('rajut','di_obras','kembali_obras','qr_terbit','oven','qc_selesai','dilepas','diterima_gudang')),
	CONSTRAINT "chk_batch_jenis_jasa" CHECK ("batch_produksi"."jenis_jasa" IN ('obras','makloon')),
	CONSTRAINT "chk_batch_qty_rajut_pos" CHECK ("batch_produksi"."qty_rajut" > 0),
	CONSTRAINT "chk_batch_qc_total" CHECK ("batch_produksi"."qty_baik" IS NULL OR "batch_produksi"."qty_baik" + "batch_produksi"."qty_cacat" = "batch_produksi"."qty_kembali_obras"),
	CONSTRAINT "chk_batch_lepas_le_baik" CHECK ("batch_produksi"."qty_dilepas" IS NULL OR "batch_produksi"."qty_dilepas" <= "batch_produksi"."qty_baik"),
	CONSTRAINT "chk_batch_terima_le_lepas" CHECK ("batch_produksi"."qty_diterima_gudang" IS NULL OR "batch_produksi"."qty_diterima_gudang" <= "batch_produksi"."qty_dilepas")
);
--> statement-breakpoint
CREATE TABLE "jejak_batch" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "jejak_batch_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"batch_id" bigint NOT NULL,
	"tahap" varchar(24) NOT NULL,
	"aksi" varchar(24) NOT NULL,
	"aktor_id" bigint,
	"qty" integer,
	"catatan" varchar(300),
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "penugasan_peran" DROP CONSTRAINT "chk_penugasan_peran";--> statement-breakpoint
ALTER TABLE "batch_produksi" ADD CONSTRAINT "batch_produksi_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_produksi" ADD CONSTRAINT "batch_produksi_po_masuk_id_po_masuk_id_fk" FOREIGN KEY ("po_masuk_id") REFERENCES "public"."po_masuk"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jejak_batch" ADD CONSTRAINT "jejak_batch_batch_id_batch_produksi_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batch_produksi"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jejak_batch" ADD CONSTRAINT "jejak_batch_aktor_id_pengguna_id_fk" FOREIGN KEY ("aktor_id") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_batch_tahap_diubah" ON "batch_produksi" USING btree ("tahap","diubah_at");--> statement-breakpoint
CREATE INDEX "ix_batch_item" ON "batch_produksi" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "ix_jejak_batch_batch_waktu" ON "jejak_batch" USING btree ("batch_id","waktu");--> statement-breakpoint
ALTER TABLE "penugasan_peran" ADD CONSTRAINT "chk_penugasan_peran" CHECK ("penugasan_peran"."peran" IN ('owner','sales_admin','fulfillment','warehouse','demo_tester','produksi'));