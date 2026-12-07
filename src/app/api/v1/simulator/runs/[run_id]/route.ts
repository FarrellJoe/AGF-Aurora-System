import { NextRequest, NextResponse } from "next/server";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import { getSimulatorRuntime } from "@/modules/channel-simulator/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ run_id: string }> },
): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "demo_tester"],
    });

    const { run_id } = await context.params;
    const runId = Number(run_id);
    if (!Number.isInteger(runId) || runId <= 0) {
      throw Errors.validationFailed("ID run tidak valid.");
    }

    const { service } = getSimulatorRuntime();
    const run = await service.getRunById(actor, runId);
    return NextResponse.json(run, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
