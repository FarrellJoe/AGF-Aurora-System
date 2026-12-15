import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ZONA_LIST } from "@/modules/auth-access/domain/types";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import type { AgfSeries } from "@/modules/inventory/domain/stock-opname";
import {
  createDemoOpnameSession,
  decideDemoOpnameSession,
  getDemoInventoryWorkspace,
  resetDemoInventoryState,
  submitDemoOpnameSession,
  updateDemoOpnameLine,
} from "@/modules/inventory/services/demo-inventory-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_session"),
    zonaKode: z.enum(ZONA_LIST).optional(),
    lokasi: z.string().max(120).optional(),
    seriFilter: z.string().optional(),
  }),
  z.object({
    action: z.literal("update_line"),
    sessionId: z.number().int().positive(),
    itemId: z.number().int().positive(),
    stokFisik: z.number().int().min(0),
    catatan: z.string().max(240).default(""),
    alasanRevisi: z.string().max(240).optional(),
    expectedVersi: z.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("submit_session"),
    sessionId: z.number().int().positive(),
    alasanPengajuan: z.string().min(5, "Alasan pengajuan minimal 5 karakter.").max(300),
    buktiRef: z.string().min(3, "Referensi bukti wajib diisi.").max(120),
  }),
  z.object({
    action: z.literal("decide_session"),
    sessionId: z.number().int().positive(),
    decision: z.enum(["disetujui", "ditolak"]),
    alasan: z.string().min(5, "Alasan keputusan wajib diisi.").max(300),
  }),
  z.object({
    action: z.literal("reset_demo"),
  }),
]);

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    const zonaParam = request.nextUrl.searchParams.get("zona");
    const parsedZona =
      zonaParam && (ZONA_LIST as readonly string[]).includes(zonaParam)
        ? (zonaParam as (typeof ZONA_LIST)[number])
        : zonaParam
          ? (() => {
              throw Errors.badRequest(`Zona '${zonaParam}' tidak dikenal.`);
            })()
          : null;

    const workspace = getDemoInventoryWorkspace(session, parsedZona);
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
    const body = actionSchema.parse(raw);

    switch (body.action) {
      case "create_session": {
        const res = createDemoOpnameSession(session, {
          zonaKode: body.zonaKode,
          lokasi: body.lokasi,
          seriFilter: body.seriFilter as AgfSeries | "semua" | undefined,
        });
        return NextResponse.json(res, { status: 201 });
      }
      case "update_line": {
        const workspace = updateDemoOpnameLine(session, body);
        return NextResponse.json({ workspace }, { status: 200 });
      }
      case "submit_session": {
        const workspace = submitDemoOpnameSession(session, body);
        return NextResponse.json({ workspace }, { status: 200 });
      }
      case "decide_session": {
        const workspace = decideDemoOpnameSession(session, body);
        return NextResponse.json({ workspace }, { status: 200 });
      }
      case "reset_demo": {
        if (session.mode !== "demo") {
          throw Errors.forbiddenScope("Reset data uji hanya tersedia pada mode demo.");
        }
        resetDemoInventoryState();
        const workspace = getDemoInventoryWorkspace(session);
        return NextResponse.json({ workspace }, { status: 200 });
      }
    }
  } catch (err) {
    return errorResponse(err);
  }
}
