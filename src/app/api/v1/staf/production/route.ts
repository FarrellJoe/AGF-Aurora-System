import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import {
  createDemoProductionBatch,
  getDemoProductionWorkspace,
  resetDemoProductionState,
  runDemoBatchAction,
} from "@/modules/production/services/demo-production-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const prodActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_batch"),
    itemId: z.number().int().positive(),
    qtyRajut: z.number().int().positive(),
    mesin: z.string().min(1).max(80),
  }),
  z.object({
    action: z.literal("run_aksi"),
    batchId: z.number().int().positive(),
    aksi: z.enum([
      "kirim_obras",
      "terima_obras",
      "terbitkan_qr",
      "mulai_oven",
      "catat_qc",
      "lepas_ke_agf",
      "terima_gudang",
    ]),
    data: z.object({
      qty: z.number().int().min(0).optional(),
      qtyBaik: z.number().int().min(0).optional(),
      qtyCacat: z.number().int().min(0).optional(),
      pelaksanaLuar: z.string().max(120).optional(),
      jenisJasa: z.enum(["obras", "makloon"]).optional(),
      expectedVersi: z.number().int().positive().optional(),
    }),
    catatan: z.string().max(240).optional(),
  }),
  z.object({
    action: z.literal("reset_demo"),
  }),
]);

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    const workspace = getDemoProductionWorkspace(session);
    return NextResponse.json(workspace, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak valid.");
    }
    const body = prodActionSchema.parse(raw);

    switch (body.action) {
      case "create_batch": {
        const res = createDemoProductionBatch(session, body);
        return NextResponse.json(res, { status: 201 });
      }
      case "run_aksi": {
        const res = runDemoBatchAction(session, {
          batchId: body.batchId,
          aksi: body.aksi,
          data: body.data,
          catatan: body.catatan,
        });
        return NextResponse.json(res, { status: 200 });
      }
      case "reset_demo": {
        if (session.mode !== "demo") {
          throw Errors.forbiddenScope("Reset data uji hanya tersedia pada mode demo.");
        }
        resetDemoProductionState();
        const workspace = getDemoProductionWorkspace(session);
        return NextResponse.json({ workspace }, { status: 200 });
      }
    }
  } catch (err) {
    return errorResponse(err);
  }
}
