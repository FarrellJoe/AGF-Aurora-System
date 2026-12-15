import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import { KANAL_KEUANGAN } from "@/modules/finance/domain/reconciliation";
import {
  addDemoDirectSale,
  getDemoFinanceWorkspace,
  matchDemoBankMutation,
  recordDemoExpense,
  resetDemoFinanceState,
  toggleDemoPeriodStatus,
  updateDemoPayoutStatus,
} from "@/modules/finance/services/demo-finance-service";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const financeActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_payout"),
    id: z.number().int().positive(),
    statusPencairan: z.enum([
      "cair_bulan_ini",
      "pending_bulan_depan",
      "belum_cocok",
      "hilang_tanpa_kompensasi",
    ]),
    catatan: z.string().max(240).optional(),
  }),
  z.object({
    action: z.literal("match_bank"),
    bankId: z.number().int().positive(),
    payoutEntryId: z.number().int().positive().nullable(),
  }),
  z.object({
    action: z.literal("add_expense"),
    kategori: z.enum(["operasional", "packing", "iklan", "obras_makloon", "lainnya"]),
    deskripsi: z.string().min(3).max(200),
    nominal: z.number().positive(),
    buktiRef: z.string().min(3).max(80),
  }),
  z.object({
    action: z.literal("toggle_period"),
    periode: z.string().regex(/^\d{4}-\d{2}$/),
    alasan: z.string().min(5, "Alasan tutup/buka periode minimal 5 karakter.").max(240),
  }),
  z.object({
    action: z.literal("add_direct_sale"),
    kanal: z.enum(KANAL_KEUANGAN),
    ringkasanItem: z.string().min(3).max(200),
    grossSales: z.number().nonnegative(),
    hpp: z.number().nonnegative().optional(),
    catatan: z.string().max(200).default(""),
  }),
  z.object({
    action: z.literal("reset_demo"),
  }),
]);

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    const workspace = getDemoFinanceWorkspace(session);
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
    const body = financeActionSchema.parse(raw);

    switch (body.action) {
      case "update_payout": {
        const workspace = updateDemoPayoutStatus(session, body);
        return NextResponse.json({ workspace }, { status: 200 });
      }
      case "match_bank": {
        const workspace = matchDemoBankMutation(session, body);
        return NextResponse.json({ workspace }, { status: 200 });
      }
      case "add_expense": {
        const workspace = recordDemoExpense(session, body);
        return NextResponse.json({ workspace }, { status: 201 });
      }
      case "toggle_period": {
        const workspace = toggleDemoPeriodStatus(session, body);
        return NextResponse.json({ workspace }, { status: 200 });
      }
      case "add_direct_sale": {
        const workspace = addDemoDirectSale(session, body);
        return NextResponse.json({ workspace }, { status: 201 });
      }
      case "reset_demo": {
        if (session.mode !== "demo") {
          throw Errors.forbiddenScope("Reset data uji hanya tersedia pada mode demo.");
        }
        resetDemoFinanceState();
        const workspace = getDemoFinanceWorkspace(session);
        return NextResponse.json({ workspace }, { status: 200 });
      }
    }
  } catch (err) {
    return errorResponse(err);
  }
}
