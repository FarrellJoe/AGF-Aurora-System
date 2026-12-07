CREATE TABLE "pengiriman" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pengiriman_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pesanan_id" bigint NOT NULL,
	"ekspedisi_id" bigint NOT NULL,
	"resi" varchar(40) NOT NULL,
	"status" varchar(20) NOT NULL,
	"resi_terbit_at" timestamp with time zone,
	"pickup_at" timestamp with time zone,
	"selesai_at" timestamp with time zone,
	CONSTRAINT "pengiriman_pesanan_id_unique" UNIQUE("pesanan_id"),
	CONSTRAINT "pengiriman_resi_unique" UNIQUE("resi"),
	CONSTRAINT "chk_pengiriman_status" CHECK ("pengiriman"."status" IN ('menunggu_diresi','sudah_diresi','menunggu_pickup','dikirim','selesai','retur'))
);
--> statement-breakpoint
CREATE TABLE "tiket_retur" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tiket_retur_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pesanan_id" bigint NOT NULL,
	"alasan" varchar(200) NOT NULL,
	"status" varchar(20) DEFAULT 'terbuka' NOT NULL,
	"dibuat_oleh" bigint,
	"dibuat_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_tiket_retur_status" CHECK ("tiket_retur"."status" IN ('terbuka','diproses','selesai'))
);
--> statement-breakpoint
ALTER TABLE "pengiriman" ADD CONSTRAINT "pengiriman_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengiriman" ADD CONSTRAINT "pengiriman_ekspedisi_id_ekspedisi_id_fk" FOREIGN KEY ("ekspedisi_id") REFERENCES "public"."ekspedisi"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tiket_retur" ADD CONSTRAINT "tiket_retur_pesanan_id_pesanan_id_fk" FOREIGN KEY ("pesanan_id") REFERENCES "public"."pesanan"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tiket_retur" ADD CONSTRAINT "tiket_retur_dibuat_oleh_pengguna_id_fk" FOREIGN KEY ("dibuat_oleh") REFERENCES "public"."pengguna"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_pengiriman_resi" ON "pengiriman" USING btree ("resi");--> statement-breakpoint
CREATE INDEX "ix_tiket_retur_pesanan" ON "tiket_retur" USING btree ("pesanan_id");