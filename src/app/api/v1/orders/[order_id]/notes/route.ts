import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getOrderRuntime } from "@/modules/order-management/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const noteBodySchema = z
  .object({
    isi: z.string().min(1, "Catatan wajib diisi.").max(500, "Maksimal 500 karakter."),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ order_id: string }> },
): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "sales_admin", "fulfillment"],
    });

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
    const body = noteBodySchema.parse(rawBody);

    const { service, idempotencyStore } = getOrderRuntime();
    const result = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: `POST /api/v1/orders/${orderId}/notes`,
      payload: body,
      execute: async () => {
        const created = await service.addNote(actor, orderId, body.isi);
        return { statusCode: 201, body: created };
      },
    });

    return NextResponse.json(result.body, { status: result.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
