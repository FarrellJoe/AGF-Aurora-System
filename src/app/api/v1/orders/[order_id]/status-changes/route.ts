import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { STATUS_PESANAN_LIST } from "@/modules/channel-ingest/domain/order-status";
import { getFulfillmentRuntime } from "@/modules/shipping-fulfillment/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const statusChangeSchema = z
  .object({
    ke_status: z.enum(STATUS_PESANAN_LIST),
    alasan: z.string().max(200).default(""),
    versi: z.number().int().positive(),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ order_id: string }> },
): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token);

    const { order_id } = await context.params;
    const orderId = Number(order_id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw Errors.validationFailed("ID pesanan tidak valid.");
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }
    const body = statusChangeSchema.parse(rawBody);

    const { service, idempotencyStore } = getFulfillmentRuntime();
    const res = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: `POST /api/v1/orders/${orderId}/status-changes`,
      payload: body,
      execute: async () => {
        const result = await service.changeOrderStatus(actor, {
          orderId,
          keStatus: body.ke_status,
          alasan: body.alasan,
          versi: body.versi,
        });
        return { statusCode: 200, body: result };
      },
    });

    return NextResponse.json(res.body, { status: res.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
