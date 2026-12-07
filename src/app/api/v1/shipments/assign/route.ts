import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getFulfillmentRuntime } from "@/modules/shipping-fulfillment/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const assignSchema = z
  .object({
    pesanan_ids: z.array(z.number().int().positive()).min(1).max(100),
    ekspedisi_kode: z.string().min(1).max(32),
  })
  .strict();

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "fulfillment"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }
    const body = assignSchema.parse(rawBody);

    const { service, idempotencyStore } = getFulfillmentRuntime();
    const res = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: "POST /api/v1/shipments/assign",
      payload: body,
      execute: async () => {
        const result = await service.assignShipments(actor, {
          pesananIds: body.pesanan_ids,
          ekspedisiKode: body.ekspedisi_kode,
        });
        return { statusCode: 200, body: result };
      },
    });

    return NextResponse.json(res.body, { status: res.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
