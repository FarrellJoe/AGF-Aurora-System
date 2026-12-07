import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getSkuMappingRuntime } from "@/modules/sku-mapping/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const upsertSchema = z
  .object({
    toko_id: z.number().int().positive(),
    listing_id_asal: z.string().min(1).max(80),
    item_sku: z.string().min(1).max(40),
    aktif: z.boolean().optional(),
  })
  .strict();

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "sales_admin"],
    });

    const { service } = getSkuMappingRuntime();
    const data = await service.listMappings(actor);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "sales_admin"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }
    const body = upsertSchema.parse(rawBody);

    const { service, idempotencyStore } = getSkuMappingRuntime();
    const result = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: "PUT /api/v1/sku-mappings",
      payload: body,
      execute: async () => {
        const upserted = await service.upsertMapping(actor, {
          tokoId: body.toko_id,
          listingIdAsal: body.listing_id_asal,
          itemSku: body.item_sku,
          aktif: body.aktif,
        });
        return { statusCode: 200, body: upserted };
      },
    });

    return NextResponse.json(result.body, { status: result.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
