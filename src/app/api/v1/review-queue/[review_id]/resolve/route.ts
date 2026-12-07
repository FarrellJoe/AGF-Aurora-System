import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getSkuMappingRuntime } from "@/modules/sku-mapping/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const resolveBodySchema = z
  .object({
    item_sku: z.string().min(1).max(40),
    simpan_pemetaan: z.boolean().default(true),
    versi: z.number().int().positive(),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ review_id: string }> },
): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "sales_admin"],
    });

    const { review_id } = await context.params;
    const reviewId = Number(review_id);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      throw Errors.validationFailed("ID tinjauan tidak valid.");
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }
    const body = resolveBodySchema.parse(rawBody);

    const { service, idempotencyStore } = getSkuMappingRuntime();
    const result = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: `POST /api/v1/review-queue/${reviewId}/resolve`,
      payload: body,
      execute: async () => {
        const res = await service.resolveReview(actor, {
          reviewId,
          itemSku: body.item_sku,
          simpanPemetaan: body.simpan_pemetaan,
          versi: body.versi,
        });
        return {
          statusCode: 200,
          body: {
            review_id: res.reviewId,
            status: res.status,
            pemetaan_id: res.pemetaanId,
            pesanan_diperbarui: res.pesananDiperbarui,
            pesanan_status: res.pesananStatus,
          },
        };
      },
    });

    return NextResponse.json(result.body, { status: result.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
