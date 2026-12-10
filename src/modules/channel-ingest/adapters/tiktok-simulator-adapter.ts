import { z } from "zod";
import type { NormalizedChannelOrder } from "../domain/entities";
import type { ChannelOrderSource, FetchPayloadRequest } from "../domain/ports";
import {
  createSeededRng,
  pickFrom,
  SAMPLE_BUYER_NAMES,
  SAMPLE_CITIES,
  SAMPLE_KNOWN_LISTINGS,
  SAMPLE_NON_SHOPEE_FAST_COURIERS,
  SAMPLE_NON_SHOPEE_REGULAR_COURIERS,
} from "./simulator-utils";

const tiktokPayloadSchema = z.object({
  order_id: z.string().min(1),
  status: z.string().min(1),
  create_time_iso: z.string().datetime(),
  paid_time_iso: z.string().datetime().nullable(),
  rts_sla_iso: z.string().datetime().nullable(),
  shipping_provider: z.string(),
  payment: z.object({
    method: z.string(),
    total_amount: z.number().nonnegative(),
  }),
  recipient_info: z.object({
    recipient_name: z.string().min(1),
    phone_number: z.string().min(1),
    detail_address: z.string().min(1),
    district_city: z.string().min(1),
  }),
  line_items: z
    .array(
      z.object({
        seller_sku: z.string().min(1),
        quantity: z.number().int().positive(),
        sale_price: z.number().nonnegative(),
      }),
    )
    .min(1),
});

type TikTokRawOrder = z.infer<typeof tiktokPayloadSchema>;

function mapTikTokStatus(skenario: FetchPayloadRequest["skenario"]): string {
  switch (skenario) {
    case "batal":
      return "CANCELED";
    case "belum_dibayar":
      return "AWAITING_PAYMENT";
    default:
      return "AWAITING_SHIPMENT";
  }
}

export class TikTokSimulatorAdapter implements ChannelOrderSource {
  readonly kanal = "tiktok" as const;

  async ambilPayload(request: FetchPayloadRequest): Promise<NormalizedChannelOrder[]> {
    const rng = createSeededRng(request.seed + 202);
    const results: NormalizedChannelOrder[] = [];

    for (let i = 0; i < request.jumlah; i++) {
      const seq = String(i + 1).padStart(4, "0");
      const idPrefix =
        request.skenario === "normal" ||
        request.skenario === "duplikat" ||
        request.skenario === "konflik_payload"
          ? "TTK"
          : `TTK-${request.skenario.slice(0, 3).toUpperCase()}`;
      const orderId = `${idPrefix}-${request.seed}-${seq}`;

      const known = pickFrom(rng, SAMPLE_KNOWN_LISTINGS);
      const sellerSku =
        request.skenario === "sku_tak_dikenal"
          ? `TTK-UNKNOWN-${request.seed}-${seq}`
          : `TTK-${known.listingId}`;
      const qty = Math.floor(rng() * 2) + 1;
      const salePrice =
        request.skenario === "konflik_payload" ? known.harga + 15000 : known.harga;

      const createDate = new Date(request.referenceTime.getTime() - (i + 1) * 60_000);
      const isUnpaid = request.skenario === "belum_dibayar";
      const paidDate = isUnpaid ? null : new Date(createDate.getTime() + 180_000);
      const slaDate =
        request.skenario === "instant_sameday"
          ? new Date(request.referenceTime.getTime() - 3 * 3600_000)
          : new Date(createDate.getTime() + 2 * 86400_000);

      const buyer = pickFrom(rng, SAMPLE_BUYER_NAMES);
      const city = pickFrom(rng, SAMPLE_CITIES);
      const courier =
        request.skenario === "instant_sameday"
          ? pickFrom(rng, SAMPLE_NON_SHOPEE_FAST_COURIERS)
          : pickFrom(rng, SAMPLE_NON_SHOPEE_REGULAR_COURIERS);

      const raw: TikTokRawOrder = tiktokPayloadSchema.parse({
        order_id: orderId,
        status: mapTikTokStatus(request.skenario),
        create_time_iso: createDate.toISOString(),
        paid_time_iso: paidDate ? paidDate.toISOString() : null,
        rts_sla_iso: slaDate.toISOString(),
        shipping_provider: courier,
        payment: {
          method: isUnpaid ? "pending" : "prepaid",
          total_amount: salePrice * qty,
        },
        recipient_info: {
          recipient_name: buyer,
          phone_number: `0813${String(10000000 + ((request.seed * 83 + i * 29) % 89999999))}`,
          detail_address: `Jl. Simulasi TikTok No. ${i + 1}, ${city}`,
          district_city: city,
        },
        line_items: [
          {
            seller_sku: sellerSku,
            quantity: qty,
            sale_price: salePrice,
          },
        ],
      });

      results.push(this.translateToNormalized(raw));
    }

    return results;
  }

  private translateToNormalized(raw: TikTokRawOrder): NormalizedChannelOrder {
    return {
      idAsal: raw.order_id,
      statusKanal: raw.status,
      waktuOrder: new Date(raw.create_time_iso),
      waktuBayar: raw.paid_time_iso ? new Date(raw.paid_time_iso) : null,
      batasKirim: raw.rts_sla_iso ? new Date(raw.rts_sla_iso) : null,
      ekspedisiKanal: raw.shipping_provider,
      metodeBayar: raw.payment.method,
      total: raw.payment.total_amount,
      penerima: {
        nama: raw.recipient_info.recipient_name,
        hp: raw.recipient_info.phone_number,
        alamat: raw.recipient_info.detail_address,
        kota: raw.recipient_info.district_city,
      },
      baris: raw.line_items.map((line) => ({
        listingIdAsal: line.seller_sku,
        qty: line.quantity,
        harga: line.sale_price,
      })),
      rawPayload: raw as unknown as Record<string, unknown>,
    };
  }
}
