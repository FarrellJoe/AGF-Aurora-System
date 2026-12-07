import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getFulfillmentRuntime } from "@/modules/shipping-fulfillment/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const scanSchema = z
  .object({
    kode: z.string().min(1).max(80),
    lokasi: z.string().max(80).optional(),
    scanned_at: z.string().datetime({ offset: true }).optional(),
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
    const body = scanSchema.parse(rawBody);

    const { service } = getFulfillmentRuntime();
    const result = await service.scanResiQr(actor, {
      kode: body.kode,
      lokasi: body.lokasi,
      scannedAt: body.scanned_at,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
