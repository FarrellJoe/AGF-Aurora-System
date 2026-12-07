import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";
import { AppError } from "@/shared/errors/app-error";

export function createRequestId(): string {
  return `req_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export function errorResponse(err: unknown, requestId = createRequestId()): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
          request_id: requestId,
        },
      },
      { status: err.statusCode },
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_FAILED",
          message: "Data tidak valid.",
          details: err.issues.map((i) => ({
            field: i.path.join(".") || "body",
            issue: i.message,
          })),
          request_id: requestId,
        },
      },
      { status: 422 },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Terjadi kesalahan pada server.",
        details: [],
        request_id: requestId,
      },
    },
    { status: 500 },
  );
}
