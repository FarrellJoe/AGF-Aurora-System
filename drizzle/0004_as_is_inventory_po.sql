CREATE TABLE "pengeluaran_promosi" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pengeluaran_promosi_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"tanggal" varchar(20) NOT NULL,
	"no" integer NOT NULL,
	"deskripsi" varchar(200) NOT NULL,
	"item_id" bigint NOT NULL,
	"kategori" varchar(60) NOT NULL,
	"hpp" numeric(16, 2) NOT NULL,
	"qty" integer NOT NULL,
	"total" numeric(16, 2) NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_promosi_qty_pos" CHECK ("pengeluaran_promosi"."qty" > 0)
);
--> statement-breakpoint
CREATE TABLE "po_masuk" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "po_masuk_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"tanggal" varchar(20) NOT NULL,
	"no_batch" integer NOT NULL,
	"catatan" varchar(200) NOT NULL,
	"vendor" varchar(60) DEFAULT 'Aurora' NOT NULL,
	"item_id" bigint NOT NULL,
	"kategori" varchar(60) NOT NULL,
	"hpp" numeric(16, 2) NOT NULL,
	"qty" integer NOT NULL,
	"total" numeric(16, 2) NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_po_masuk_qty_pos" CHECK ("po_masuk"."qty" > 0)
);
--> statement-breakpoint
ALTER TABLE "stok_gudang" DROP CONSTRAINT "chk_stok_sistem_nonneg";--> statement-breakpoint
ALTER TABLE "stok_gudang" ALTER COLUMN "stok_minimum" SET DEFAULT 10;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "seri" varchar(60) DEFAULT 'CASUAL SERIES' NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "kategori" varchar(60) DEFAULT 'Casual Motif' NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "vendor" varchar(60) DEFAULT 'Aurora' NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "hpp" numeric(16, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "harga_normal" numeric(16, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "stok_awal" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "masuk_po" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "keluar_shopee" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "keluar_tiktok_tokped" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "keluar_wa_offline" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "keluar_toco" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "keluar_promosi" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stok_gudang" ADD COLUMN "adjustment" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "pengeluaran_promosi" ADD CONSTRAINT "pengeluaran_promosi_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "po_masuk" ADD CONSTRAINT "po_masuk_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_promosi_item" ON "pengeluaran_promosi" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "ix_po_masuk_tanggal" ON "po_masuk" USING btree ("tanggal");--> statement-breakpoint
CREATE INDEX "ix_po_masuk_item" ON "po_masuk" USING btree ("item_id");