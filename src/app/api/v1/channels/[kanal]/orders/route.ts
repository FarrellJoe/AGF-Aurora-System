import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  KANAL_SIMULASI_LIST,
  type KanalSimulasi,
} from "@/modules/channel-ingest/domain/entities";
import { getIngestRuntime } from "@/modules/channel-ingest/services/factory";
import { getEnv } from "@/shared/config/env";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";
import { verifyIngestRequestAuth } from "@/shared/security/hmac";

const ingestBodySchema = z
  .object({
    run_id: z.number().int().positive().nullable().optional(),
    toko_kode: z.string().min(1).max(60),
    pesanan: z
      .object({
        id_asal: z.string().min(1).max(80),
        status_kanal: z.string().min(1).max(60),
        waktu_order: z.string().datetime({ offset: true }),
        waktu_bayar: z.string().datetime({ offset: true }).nullable().optional(),
        batas_kirim: z.string().datetime({ offset: true }).nullable().optional(),
        ekspedisi_kanal: z.string().max(64).nullable().optional(),
        metode_bayar: z.string().min(1).max(16),
        total: z.number().nonnegative(),
        penerima: z
          .object({
            nama: z.string().min(1),
            hp: z.string().min(1),
            alamat: z.string().min(1),
            kota: z.string().min(1).max(80),
          })
          .strict(),
        baris: z
          .array(
            z
              .object({
                listing_id_asal: z.string().min(1).max(80),
                qty: z.number().int().positive(),
                harga: z.number().nonnegative(),
              })
              .strict(),
          )
          .min(1),
      })
      .strict(),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ kanal: string }> },
): Promise<NextResponse> {
  try {
    const { kanal: rawKanal } = await context.params;
    if (!KANAL_SIMULASI_LIST.includes(rawKanal as KanalSimulasi)) {
      throw Errors.validationFailed("Kanal tidak didukung.", [
        { field: "kanal", issue: "Gunakan shopee, tiktok, atau tokopedia." },
      ]);
    }
    const kanal = rawKanal as KanalSimulasi;

    const rawBody = await request.text();
    const env = getEnv();

    verifyIngestRequestAuth({
      authorizationHeader: request.headers.get("authorization"),
      signatureHeader: request.headers.get("x-signature"),
      timestampHeader: request.headers.get("x-timestamp"),
      rawBody,
      expectedServiceToken: env.INGEST_SERVICE_TOKEN,
      hmacSecret: env.INGEST_HMAC_SECRET,
      now: new Date(),
    });

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }

    const body = ingestBodySchema.parse(parsedJson);
    const { ingestService, idempotencyStore } = getIngestRuntime();
    const tokoId = await ingestService.resolveActiveTokoId(kanal, body.toko_kode);

    const idempotentResult = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: `POST /api/v1/channels/${kanal}/orders`,
      payload: body,
      execute: async () => {
        const res = await ingestService.ingestPayload({
          kanal,
          tokoId,
          runId: body.run_id ?? null,
          order: {
            idAsal: body.pesanan.id_asal,
            statusKanal: body.pesanan.status_kanal,
            waktuOrder: new Date(body.pesanan.waktu_order),
            waktuBayar: body.pesanan.waktu_bayar
              ? new Date(body.pesanan.waktu_bayar)
              : null,
            batasKirim: body.pesanan.batas_kirim
              ? new Date(body.pesanan.batas_kirim)
              : null,
            ekspedisiKanal: body.pesanan.ekspedisi_kanal ?? null,
            metodeBayar: body.pesanan.metode_bayar,
            total: body.pesanan.total,
            penerima: body.pesanan.penerima,
            baris: body.pesanan.baris.map((b) => ({
              listingIdAsal: b.listing_id_asal,
              qty: b.qty,
              harga: b.harga,
            })),
            rawPayload: body.pesanan as unknown as Record<string, unknown>,
          },
        });

        const statusCode =
          res.hasil === "baru" ? 201 : res.hasil === "duplikat" ? 200 : 202;

        return {
          statusCode,
          body: {
            hasil: res.hasil,
            pesanan_id: res.pesananId,
            status: res.status,
            baris_tinjauan: res.barisTinjauan,
            ...(res.alasan ? { alasan: res.alasan } : {}),
            payload_hash: res.payloadHash,
          },
        };
      },
    });

    return NextResponse.json(idempotentResult.body, {
      status: idempotentResult.statusCode,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
