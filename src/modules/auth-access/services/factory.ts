import { getEnv } from "@/shared/config/env";
import { getDb } from "@/shared/db/client";
import { Argon2PasswordHasher } from "../adapters/argon2-hasher";
import { JoseTokenSigner } from "../adapters/jwt-signer";
import { DrizzleAuthRepository } from "../repositories/drizzle-auth-repository";
import { AuthService } from "./auth-service";

let singleton: AuthService | null = null;

export function getAuthService(): AuthService {
  if (singleton) return singleton;
  const env = getEnv();
  const repo = new DrizzleAuthRepository(getDb());
  singleton = new AuthService({
    repo,
    audit: repo,
    hasher: new Argon2PasswordHasher(),
    signer: new JoseTokenSigner({
      secret: env.JWT_SECRET,
      issuer: env.JWT_ISSUER,
      accessTtlSeconds: env.JWT_ACCESS_TTL_SECONDS,
    }),
    clock: { now: () => new Date() },
    refreshTokenTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
  });
  return singleton;
}
