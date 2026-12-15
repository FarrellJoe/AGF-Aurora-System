import { NextRequest, NextResponse } from "next/server";
import { requireStaffSession } from "@/modules/auth-access/services/staff-session-service";
import { exportDemoFinanceCsv } from "@/modules/finance/services/demo-finance-service";
import { errorResponse } from "@/shared/http/response";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireStaffSession(request);
    const { filename, csv } = exportDemoFinanceCsv(session);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
