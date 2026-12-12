CREATE TABLE "rekonsiliasi_payout" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "rekonsiliasi_payout_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"no_pesanan" varchar(64) NOT NULL,
	"kanal" varchar(24) NOT NULL,
	"periode" varchar(7) NOT NULL,
	"tanggal_order" varchar(10) NOT NULL,
	"tanggal_cair" varchar(10),
	"status_pencairan" varchar(32) DEFAULT 'belum_cocok' NOT NULL,
	"ringkasan_item" varchar(240) NOT NULL,
	"gross_sales" numeric(16, 2) NOT NULL,
	"biaya_admin_komisi" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"biaya_layanan_dan_xtra" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"biaya_proses_pesanan" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"biaya_iklan_dan_ams" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"selisih_ongkir_dan_subsidi" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"voucher_dan_lainnya" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"nett_diterima" numeric(16, 2) NOT NULL,
	"hpp" numeric(16, 2) NOT NULL,
	"kerugian_hilang" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"catatan" varchar(300) DEFAULT '' NOT NULL,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	"diubah_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rekonsiliasi_payout_no_pesanan_unique" UNIQUE("no_pesanan"),
	CONSTRAINT "chk_rekonsiliasi_kanal" CHECK ("rekonsiliasi_payout"."kanal" IN ('shopee','tiktok_tokopedia','whatsapp_offline','toco')),
	CONSTRAINT "chk_rekonsiliasi_status" CHECK ("rekonsiliasi_payout"."status_pencairan" IN ('cair_bulan_ini','pending_bulan_depan','belum_cocok','hilang_tanpa_kompensasi'))
);
--> statement-breakpoint
CREATE INDEX "ix_rekonsiliasi_periode_kanal" ON "rekonsiliasi_payout" USING btree ("periode","kanal");--> statement-breakpoint
CREATE INDEX "ix_rekonsiliasi_status" ON "rekonsiliasi_payout" USING btree ("status_pencairan");