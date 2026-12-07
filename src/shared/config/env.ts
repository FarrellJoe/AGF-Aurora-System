import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://agf:agf_dev_password@localhost:5432/agf_orders"),
  JWT_SECRET: z
    .string()
    .min(32)
    .default("dev-only-jwt-secret-minimal-32-karakter-panjangnya"),
  JWT_ISSUER: z.string().min(1).default("agf-omnichannel"),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  ENCRYPTION_KEY_ID: z.string().min(1).default("k1"),
  ENCRYPTION_KEY_HEX: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/)
    .default("0000000000000000000000000000000000000000000000000000000000000000"),
  BLIND_INDEX_KEY_HEX: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/)
    .default("1111111111111111111111111111111111111111111111111111111111111111"),
  INGEST_SERVICE_TOKEN: z.string().min(1).default("dev-ingest-service-token"),
  INGEST_HMAC_SECRET: z.string().min(1).default("dev-ingest-hmac-secret"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? process.env.NODE_ENV === "production" : v === "true")),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.parse(process.env);
  cachedEnv = parsed;
  return parsed;
}
