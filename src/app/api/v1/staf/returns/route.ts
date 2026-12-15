import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import {
  getDemoReturnWorkspace,
  resetDemoReturnState,
  runDemoReturnAction,
} from "@/modules/order-management/services/demo-return-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const returnActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("cs_tinjau"),
    id: z.number().int().positive(),
    lanjutTerimaBarang: z.boolean(),
    catatan: z.string().min(3).max(240),
  }),
  z.object({
    action: z.literal("gudang_terima_fisik"),
    id: z.number().int().positive(),
    qtyDiterima: z.number().int().min(0),
    catatan: z.string().max(240).default(""),
  }),
  z.object({
    action: z.literal("qc_inspeksi"),
    id: z.number().int().positive(),
    qtyLayakJual: z.number().int().min(0),
    qtyCacat: z.number().int().min(0),
    catatan: z.string().min(3).max(240),
  }),
  z.object({
    action: z.literal("gudang_disposisi"),
    id: z.number().int().positive(),
    catatan: z.string().max(240).optional(),
  }),
  z.object({
    action: z.literal("owner_putuskan_refund"),
    id: z.number().int().positive(),
    keputusan: z.enum(["disetujui", "ditolak", "ditahan"]),
    nominalDisetujui: z.number().min(0),
    alasan: z.string().min(5, "Alasan keputusan wajib diisi.").max(300),
  }),
  z.object({
    action: z.literal("finance_proses_refund"),
    id: z.number().int().positive(),
    referensiTransfer: z.string().min(4, "Referensi transfer wajib diisi.").max(120),
    catatan: z.string().max(240).optional(),
  }),
  z.object({
    action: z.literal("reset_demo"),
  }),
]);

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    const workspace = getDemoReturnWorkspace(session);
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
    const body = returnActionSchema.parse(raw);

    if (body.action === "reset_demo") {
      if (session.mode !== "demo") {
        throw Errors.forbiddenScope("Reset data uji hanya tersedia pada mode demo.");
      }
      resetDemoReturnState();
      const workspace = getDemoReturnWorkspace(session);
      return NextResponse.json({ workspace }, { status: 200 });
    }

    const workspace = runDemoReturnAction(session, body);
    return NextResponse.json({ workspace }, { status: 200 });
  } catch (err) {
    return errorResponse(err);
  }
}
