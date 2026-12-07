import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { STATUS_PESANAN_LIST } from "@/modules/channel-ingest/domain/order-status";
import { getOrderRuntime } from "@/modules/order-management/services/factory";
import { errorResponse } from "@/shared/http/response";

const querySchema = z.object({
  status: z.enum(STATUS_PESANAN_LIST).optional(),
  kanal: z.string().optional(),
  toko: z.string().max(60).optional(),
  ekspedisi: z.string().max(64).optional(),
  batas: z.enum(["kurang_24_jam", "sudah_lewat", "ada_catatan"]).optional(),
  q: z.string().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token);

    const sp = request.nextUrl.searchParams;
    const parsed = querySchema.parse({
      status: sp.get("status") || undefined,
      kanal: sp.get("kanal") || undefined,
      toko: sp.get("toko") || undefined,
      ekspedisi: sp.get("ekspedisi") || undefined,
      batas: sp.get("batas") || undefined,
      q: sp.get("q") || undefined,
      limit: sp.get("limit") || undefined,
      cursor: sp.get("cursor") || undefined,
    });

    const kanalList = parsed.kanal
      ? parsed.kanal
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : undefined;

    const { service } = getOrderRuntime();
    const result = await service.listOrders(actor, {
      status: parsed.status,
      kanal: kanalList,
      tokoKode: parsed.toko,
      ekspedisi: parsed.ekspedisi,
      batas: parsed.batas,
      q: parsed.q,
      limit: parsed.limit,
      cursor: parsed.cursor,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
