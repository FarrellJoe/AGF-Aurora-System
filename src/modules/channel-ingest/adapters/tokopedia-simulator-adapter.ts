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

const tokopediaPayloadSchema = z.object({
  invoice_ref_num: z.string().min(1),
  order_status: z.string().min(1),
  ordered_at: z.string().datetime(),
  paid_at: z.string().datetime().nullable(),
  shipping_deadline: z.string().datetime().nullable(),
  logistics_name: z.string(),
  payment_type: z.string(),
  amt_ttl_product_price: z.number().nonnegative(),
  recipient: z.object({
    name: z.string().min(1),
    phone: z.string().min(1),
    address_full: z.string().min(1),
    city_name: z.string().min(1),
  }),
  products: z
    .array(
      z.object({
        sku: z.string().min(1),
        quantity: z.number().int().positive(),
        price: z.number().nonnegative(),
      }),
    )
    .min(1),
});

type TokopediaRawOrder = z.infer<typeof tokopediaPayloadSchema>;

function mapTokopediaStatus(skenario: FetchPayloadRequest["skenario"]): string {
  switch (skenario) {
    case "batal":
      return "ORDER_REJECTED";
    case "belum_dibayar":
      return "WAITING_PAYMENT";
    default:
      return "ORDER_CONFIRMED";
  }
}

export class TokopediaSimulatorAdapter implements ChannelOrderSource {
  readonly kanal = "tokopedia" as const;

  async ambilPayload(request: FetchPayloadRequest): Promise<NormalizedChannelOrder[]> {
    const rng = createSeededRng(request.seed + 303);
    const results: NormalizedChannelOrder[] = [];

    for (let i = 0; i < request.jumlah; i++) {
      const seq = String(i + 1).padStart(4, "0");
      const idPrefix =
        request.skenario === "normal" ||
        request.skenario === "duplikat" ||
        request.skenario === "konflik_payload"
          ? "TKP"
          : `TKP-${request.skenario.slice(0, 3).toUpperCase()}`;
      const invoiceRef = `${idPrefix}-${request.seed}-${seq}`;

      const known = pickFrom(rng, SAMPLE_KNOWN_LISTINGS);
      const sku =
        request.skenario === "sku_tak_dikenal"
          ? `TKP-UNKNOWN-${request.seed}-${seq}`
          : `TKP-${known.listingId}`;
      const qty = Math.floor(rng() * 2) + 1;
      const price =
        request.skenario === "konflik_payload" ? known.harga + 15000 : known.harga;

      const orderedAt = new Date(request.referenceTime.getTime() - (i + 1) * 60_000);
      const isUnpaid = request.skenario === "belum_dibayar";
      const paidAt = isUnpaid ? null : new Date(orderedAt.getTime() + 180_000);
      const deadline =
        request.skenario === "instant_sameday"
          ? new Date(request.referenceTime.getTime() - 3 * 3600_000)
          : new Date(orderedAt.getTime() + 2 * 86400_000);

      const buyer = pickFrom(rng, SAMPLE_BUYER_NAMES);
      const city = pickFrom(rng, SAMPLE_CITIES);
      const courier =
        request.skenario === "instant_sameday"
          ? pickFrom(rng, SAMPLE_NON_SHOPEE_FAST_COURIERS)
          : pickFrom(rng, SAMPLE_NON_SHOPEE_REGULAR_COURIERS);

      const raw: TokopediaRawOrder = tokopediaPayloadSchema.parse({
        invoice_ref_num: invoiceRef,
        order_status: mapTokopediaStatus(request.skenario),
        ordered_at: orderedAt.toISOString(),
        paid_at: paidAt ? paidAt.toISOString() : null,
        shipping_deadline: deadline.toISOString(),
        logistics_name: courier,
        payment_type: isUnpaid ? "pending" : "prepaid",
        amt_ttl_product_price: price * qty,
        recipient: {
          name: buyer,
          phone: `0815${String(10000000 + ((request.seed * 71 + i * 23) % 89999999))}`,
          address_full: `Jl. Simulasi Tokopedia No. ${i + 1}, ${city}`,
          city_name: city,
        },
        products: [
          {
            sku,
            quantity: qty,
            price,
          },
        ],
      });

      results.push(this.translateToNormalized(raw));
    }

    return results;
  }

  private translateToNormalized(raw: TokopediaRawOrder): NormalizedChannelOrder {
    return {
      idAsal: raw.invoice_ref_num,
      statusKanal: raw.order_status,
      waktuOrder: new Date(raw.ordered_at),
      waktuBayar: raw.paid_at ? new Date(raw.paid_at) : null,
      batasKirim: raw.shipping_deadline ? new Date(raw.shipping_deadline) : null,
      ekspedisiKanal: raw.logistics_name,
      metodeBayar: raw.payment_type,
      total: raw.amt_ttl_product_price,
      penerima: {
        nama: raw.recipient.name,
        hp: raw.recipient.phone,
        alamat: raw.recipient.address_full,
        kota: raw.recipient.city_name,
      },
      baris: raw.products.map((prod) => ({
        listingIdAsal: prod.sku,
        qty: prod.quantity,
        harga: prod.price,
      })),
      rawPayload: raw as unknown as Record<string, unknown>,
    };
  }
}
