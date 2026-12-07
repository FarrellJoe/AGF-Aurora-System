import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getFulfillmentRuntime } from "@/modules/shipping-fulfillment/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ shipment_id: string }> },
): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "fulfillment"],
    });

    const { shipment_id } = await context.params;
    const shipmentId = Number(shipment_id);
    if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
      throw Errors.validationFailed("ID pengiriman tidak valid.");
    }

    const { service, idempotencyStore } = getFulfillmentRuntime();
    const res = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: `POST /api/v1/shipments/${shipmentId}/packing`,
      payload: { shipmentId },
      execute: async () => {
        const result = await service.confirmPacking(actor, shipmentId);
        return { statusCode: 200, body: result };
      },
    });

    return NextResponse.json(res.body, { status: res.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
