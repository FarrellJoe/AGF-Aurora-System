import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthService } from "@/modules/auth-access/services/factory";
import { extractBearerToken } from "@/modules/auth-access/services/http-auth";
import {
  KANAL_SIMULASI_LIST,
  SIM_SKENARIO_LIST,
} from "@/modules/channel-ingest/domain/entities";
import { getSimulatorRuntime } from "@/modules/channel-simulator/services/factory";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";
import { executeIdempotent } from "@/shared/idempotency/idempotency-store";

const startRunSchema = z
  .object({
    kanal: z.enum(KANAL_SIMULASI_LIST),
    toko_kode: z.string().min(1).max(60),
    skenario: z.enum(SIM_SKENARIO_LIST),
    jumlah: z.number().int().min(1).max(500),
    seed: z.number().int().optional(),
  })
  .strict();

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "demo_tester"],
    });
    const { service } = getSimulatorRuntime();
    const runs = await service.listRuns(actor);
    return NextResponse.json({ data: runs }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const token = extractBearerToken(request);
    const actor = await getAuthService().authenticateFromBearer(token, {
      requiredRoles: ["owner", "demo_tester"],
    });

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak dapat diparsing.");
    }
    const body = startRunSchema.parse(rawBody);

    const { service, idempotencyStore } = getSimulatorRuntime();
    const res = await executeIdempotent({
      store: idempotencyStore,
      key: request.headers.get("idempotency-key"),
      endpoint: "POST /api/v1/simulator/runs",
      payload: body,
      execute: async () => {
        const run = await service.startRun(actor, {
          kanal: body.kanal,
          tokoKode: body.toko_kode,
          skenario: body.skenario,
          jumlah: body.jumlah,
          seed: body.seed,
        });
        return {
          statusCode: 202,
          body: {
            run_id: run.id,
            status: run.status,
            kanal: run.kanal,
            toko_kode: run.tokoKode,
            skenario: run.skenario,
            jumlah_baru: run.jumlahBaru,
            jumlah_duplikat: run.jumlahDuplikat,
            jumlah_tinjauan: run.jumlahTinjauan,
            jumlah_gagal: run.jumlahGagal,
            mulai_at: run.mulaiAt.toISOString(),
            selesai_at: run.selesaiAt ? run.selesaiAt.toISOString() : null,
            tautan_status: `/api/v1/simulator/runs/${run.id}`,
          },
        };
      },
    });

    return NextResponse.json(res.body, { status: res.statusCode });
  } catch (err) {
    return errorResponse(err);
  }
}
