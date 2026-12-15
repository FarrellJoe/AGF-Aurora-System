import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canAccessSimulatorModule } from "@/modules/auth-access/domain/portal-rbac";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import {
  KANAL_SIMULASI_LIST,
  SIM_SKENARIO_LIST,
} from "@/modules/channel-ingest/domain/entities";
import { Errors } from "@/shared/errors/app-error";
import { errorResponse } from "@/shared/http/response";

const ALLOWED_SIM_STORES = [
  "agf-sim-shopee",
  "agf-sim-tiktok",
  "agf-sim-tokopedia",
] as const;

const simBodySchema = z
  .object({
    kanal: z.enum(KANAL_SIMULASI_LIST),
    toko_kode: z.string().min(1).max(60),
    skenario: z.enum(SIM_SKENARIO_LIST),
    jumlah: z.number().int().min(1).max(500),
    seed: z.number().int().optional(),
  })
  .strict();

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    if (!canAccessSimulatorModule(session)) {
      throw Errors.forbiddenRole(
        "Hanya Penguji Simulator atau Owner yang dapat menjalankan simulator kanal.",
      );
    }
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw Errors.badRequest("Body JSON tidak valid.");
    }
    const body = simBodySchema.parse(raw);

    const normalizedStore = body.toko_kode.trim().toLowerCase();
    const isTestStore = (ALLOWED_SIM_STORES as readonly string[]).includes(normalizedStore);
    if (!isTestStore) {
      throw Errors.forbiddenScope(
        `Simulator ditolak untuk toko '${body.toko_kode}'. Simulator hanya boleh dijalankan pada toko uji (mode uji: ${ALLOWED_SIM_STORES.join(", ")}).`,
      );
    }

    return NextResponse.json(
      {
        allowed: true,
        mode: session.mode,
        toko_kode: normalizedStore,
        mode_uji: true,
      },
      { status: 200 },
    );
  } catch (err) {
    return errorResponse(err);
  }
}
