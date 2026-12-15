export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN_ROLE"
  | "FORBIDDEN_SCOPE"
  | "SELF_APPROVAL_FORBIDDEN"
  | "SEPARATION_OF_DUTY_VIOLATION"
  | "REFUND_NOT_APPROVED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "ALREADY_DECIDED"
  | "VERSION_CONFLICT"
  | "RUN_IN_PROGRESS"
  | "IDEMPOTENCY_MISMATCH"
  | "VALIDATION_FAILED"
  | "WRONG_CODE_TYPE"
  | "INVALID_TRANSITION"
  | "INVALID_STAGE"
  | "INVALID_QTY"
  | "QTY_EXCEEDS_SOURCE"
  | "QC_TOTAL_MISMATCH"
  | "QR_BEFORE_RETURN"
  | "LIVE_MODULE_UNAVAILABLE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export interface ErrorDetail {
  field: string;
  issue: unknown;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details: ErrorDetail[];

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const Errors = {
  badRequest: (message: string, details: ErrorDetail[] = []) =>
    new AppError(400, "BAD_REQUEST", message, details),
  unauthorized: (message = "Autentikasi diperlukan atau token tidak valid.") =>
    new AppError(401, "UNAUTHORIZED", message),
  forbiddenRole: (message = "Peran Anda tidak memiliki izin untuk aksi ini.") =>
    new AppError(403, "FORBIDDEN_ROLE", message),
  forbiddenScope: (message = "Cakupan toko tidak mencukupi untuk aksi ini.") =>
    new AppError(403, "FORBIDDEN_SCOPE", message),
  notFound: (message = "Data tidak ditemukan dalam cakupan Anda.") =>
    new AppError(404, "NOT_FOUND", message),
  conflict: (message = "Konflik status data.") =>
    new AppError(409, "CONFLICT", message),
  versionConflict: (expected: number, current: number) =>
    new AppError(
      409,
      "VERSION_CONFLICT",
      "Pesanan sudah diubah oleh pengguna lain. Muat ulang data.",
      [{ field: "versi", issue: { diharapkan: expected, terkini: current } }],
    ),
  idempotencyMismatch: () =>
    new AppError(
      409,
      "IDEMPOTENCY_MISMATCH",
      "Idempotency-Key yang sama digunakan dengan payload berbeda.",
    ),
  validationFailed: (message = "Data tidak valid.", details: ErrorDetail[] = []) =>
    new AppError(422, "VALIDATION_FAILED", message, details),
  rateLimited: (message: string, retryAfterSeconds?: number) =>
    new AppError(
      429,
      "RATE_LIMITED",
      message,
      retryAfterSeconds !== undefined
        ? [{ field: "retry_after_seconds", issue: retryAfterSeconds }]
        : [],
    ),
};
