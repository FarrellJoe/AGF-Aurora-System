import { z } from "zod";
import type { NormalizedChannelOrder } from "../domain/entities";
import type { ChannelOrderSource, FetchPayloadRequest } from "../domain/ports";
import {
  createSeededRng,
  pickFrom,
  SAMPLE_BUYER_NAMES,
  SAMPLE_CITIES,
  SAMPLE_FAST_COURIERS,
  SAMPLE_KNOWN_LISTINGS,
  SAMPLE_REGULAR_COURIERS,
} from "./simulator-utils";

const shopeePayloadSchema = z.object({
  order_sn: z.string().min(1),
  order_status: z.string().min(1),
  create_time: z.number().int(),
  pay_time: z.number().int().nullable(),
  ship_by_date: z.number().int().nullable(),
  shipping_carrier: z.string(),
  payment_method: z.string(),
  total_amount: z.number().nonnegative(),
  recipient_address: z.object({
    name: z.string().min(1),
    phone: z.string().min(1),
    full_address: z.string().min(1),
    city: z.string().min(1),
  }),
  item_list: z
    .array(
      z.object({
        model_sku: z.string().min(1),
        model_quantity_purchased: z.number().int().positive(),
        model_discounted_price: z.number().nonnegative(),
      }),
    )
    .min(1),
});

type ShopeeRawOrder = z.infer<typeof shopeePayloadSchema>;

function mapShopeeStatus(skenario: FetchPayloadRequest["skenario"]): string {
  switch (skenario) {
    case "batal":
      return "CANCELLED";
    case "belum_dibayar":
      return "UNPAID";
    default:
      return "READY_TO_SHIP";
  }
}

export class ShopeeSimulatorAdapter implements ChannelOrderSource {
  readonly kanal = "shopee" as const;

  async ambilPayload(request: FetchPayloadRequest): Promise<NormalizedChannelOrder[]> {
    const rng = createSeededRng(request.seed + 101);
    const results: NormalizedChannelOrder[] = [];

    for (let i = 0; i < request.jumlah; i++) {
      const seq = String(i + 1).padStart(4, "0");
      // Skenario konflik_payload dan duplikat memakai pola ID asal yang sama dengan normal untuk seed sama
      const idPrefix =
        request.skenario === "normal" ||
        request.skenario === "duplikat" ||
        request.skenario === "konflik_payload"
          ? "SHP"
          : `SHP-${request.skenario.slice(0, 3).toUpperCase()}`;
      const orderSn = `${idPrefix}-${request.seed}-${seq}`;

      const known = pickFrom(rng, SAMPLE_KNOWN_LISTINGS);
      const listingSku =
        request.skenario === "sku_tak_dikenal"
          ? `SHP-UNKNOWN-${request.seed}-${seq}`
          : `SHP-${known.listingId}`;
      const qty = (Math.floor(rng() * 2) + 1);
      const unitPrice =
        request.skenario === "konflik_payload" ? known.harga + 15000 : known.harga;
      const totalAmount = unitPrice * qty;

      const baseMs = request.referenceTime.getTime() - (i + 1) * 60_000;
      const createTimeSec = Math.floor(baseMs / 1000);
      const isUnpaid = request.skenario === "belum_dibayar";
      const payTimeSec = isUnpaid ? null : createTimeSec + 180;
      const shipBySec =
        request.skenario === "instant_sameday"
          ? Math.floor((request.referenceTime.getTime() - 3 * 3600_000) / 1000)
          : createTimeSec + 2 * 86400;

      const buyer = pickFrom(rng, SAMPLE_BUYER_NAMES);
      const city = pickFrom(rng, SAMPLE_CITIES);
      const courier =
        request.skenario === "instant_sameday"
          ? pickFrom(rng, SAMPLE_FAST_COURIERS)
          : pickFrom(rng, SAMPLE_REGULAR_COURIERS);

      const raw: ShopeeRawOrder = shopeePayloadSchema.parse({
        order_sn: orderSn,
        order_status: mapShopeeStatus(request.skenario),
        create_time: createTimeSec,
        pay_time: payTimeSec,
        ship_by_date: shipBySec,
        shipping_carrier: courier,
        payment_method: isUnpaid ? "pending" : "prepaid",
        total_amount: totalAmount,
        recipient_address: {
          name: buyer,
          phone: `0812${String(10000000 + ((request.seed * 97 + i * 31) % 89999999))}`,
          full_address: `Jl. Simulasi Shopee No. ${i + 1}, ${city}`,
          city,
        },
        item_list: [
          {
            model_sku: listingSku,
            model_quantity_purchased: qty,
            model_discounted_price: unitPrice,
          },
        ],
      });

      results.push(this.translateToNormalized(raw));
    }

    return results;
  }

  private translateToNormalized(raw: ShopeeRawOrder): NormalizedChannelOrder {
    return {
      idAsal: raw.order_sn,
      statusKanal: raw.order_status,
      waktuOrder: new Date(raw.create_time * 1000),
      waktuBayar: raw.pay_time !== null ? new Date(raw.pay_time * 1000) : null,
      batasKirim: raw.ship_by_date !== null ? new Date(raw.ship_by_date * 1000) : null,
      ekspedisiKanal: raw.shipping_carrier,
      metodeBayar: raw.payment_method,
      total: raw.total_amount,
      penerima: {
        nama: raw.recipient_address.name,
        hp: raw.recipient_address.phone,
        alamat: raw.recipient_address.full_address,
        kota: raw.recipient_address.city,
      },
      baris: raw.item_list.map((item) => ({
        listingIdAsal: item.model_sku,
        qty: item.model_quantity_purchased,
        harga: item.model_discounted_price,
      })),
      rawPayload: raw as unknown as Record<string, unknown>,
    };
  }
}
