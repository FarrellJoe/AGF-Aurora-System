import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getOrderRuntime } from "@/modules/order-management/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ order_id: string }> },
): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token);

    const { order_id } = await context.params;
    const orderId = Number(order_id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw Errors.validationFailed("ID pesanan tidak valid.", [
        { field: "order_id", issue: "Harus bilangan bulat positif." },
      ]);
    }

    const revealPii = request.nextUrl.searchParams.get("reveal_pii") === "true";
    const { service } = getOrderRuntime();
    const detail = await service.getOrderDetail(actor, orderId, { revealPii });
    return NextResponse.json(detail, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
