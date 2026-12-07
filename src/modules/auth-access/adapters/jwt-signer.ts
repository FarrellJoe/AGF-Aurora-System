import { createHash, randomBytes, randomUUID } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { Errors } from "@/shared/errors/app-error";
import type { TokenSigner } from "../domain/ports";
import type { AccessTokenClaims, Peran } from "../domain/types";

export interface JwtSignerOptions {
  secret: string;
  issuer: string;
  accessTtlSeconds: number;
}

export class JoseTokenSigner implements TokenSigner {
  private readonly secretBytes: Uint8Array;
  private readonly issuer: string;
  private readonly accessTtlSeconds: number;

  constructor(options: JwtSignerOptions) {
    this.secretBytes = new TextEncoder().encode(options.secret);
    this.issuer = options.issuer;
    this.accessTtlSeconds = options.accessTtlSeconds;
  }

  async signAccessToken(
    claims: Omit<AccessTokenClaims, "jti">,
    now: Date,
  ): Promise<string> {
    const iat = Math.floor(now.getTime() / 1000);
    const exp = iat + this.accessTtlSeconds;
    const jti = randomUUID();

    return new SignJWT({
      nama: claims.nama,
      peran: claims.peran,
      toko_scope: claims.toko_scope,
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuer(this.issuer)
      .setSubject(claims.sub)
      .setJti(jti)
      .setIssuedAt(iat)
      .setExpirationTime(exp)
      .sign(this.secretBytes);
  }

  async verifyAccessToken(token: string, now?: Date): Promise<AccessTokenClaims> {
    try {
      const { payload } = await jwtVerify(token, this.secretBytes, {
        issuer: this.issuer,
        algorithms: ["HS256"],
        currentDate: now,
      });

      if (typeof payload.sub !== "string" || typeof payload.jti !== "string") {
        throw Errors.unauthorized("Token tidak memiliki klaim identitas yang valid.");
      }

      const peran = Array.isArray(payload.peran) ? (payload.peran as Peran[]) : [];
      const tokoScope =
        payload.toko_scope === null
          ? null
          : Array.isArray(payload.toko_scope)
            ? (payload.toko_scope as number[])
            : [];

      return {
        sub: payload.sub,
        nama: typeof payload.nama === "string" ? payload.nama : "",
        peran,
        toko_scope: tokoScope,
        jti: payload.jti,
      };
    } catch {
      throw Errors.unauthorized("Token akses tidak valid atau sudah kedaluwarsa.");
    }
  }

  generateRefreshToken(): { raw: string; hash: string } {
    const raw = randomBytes(32).toString("base64url");
    return { raw, hash: this.hashRefreshToken(raw) };
  }

  hashRefreshToken(raw: string): string {
    return createHash("sha256").update(raw).digest("hex");
  }
}
