import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getOrderRuntime } from "@/modules/order-management/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const returnSchema = z
  .object({
    pesanan_id: z.number().int().positive(),
    alasan: z.string().min(3, "Alasan retur minimal 3 karakter.").max(200),
    versi: z.number().int().positive(),
  })
  .strict();

export async function POST(request: NextRequest): Promise<NextResponse> {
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
    const body = returnSchema.parse(rawBody);

    const { service, idempotencyStore } = getOrderRuntime();
    const res = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: "POST /api/v1/returns",
      payload: body,
      execute: async () => {
        const ticket = await service.createReturnTicket(actor, {
          pesananId: body.pesanan_id,
          alasan: body.alasan,
          versi: body.versi,
        });
        return { statusCode: 201, body: ticket };
      },
    });

    return NextResponse.json(res.body, { status: res.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
