import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";

const NONCE_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

export interface EncryptionConfig {
  keyId: string;
  keyHex: string;
  blindIndexKeyHex: string;
}

/**
 * Format penyimpanan biner (BYTEA):
 * [1 byte: panjang key_id][key_id UTF-8][12 byte: nonce][16 byte: authTag][N byte: ciphertext]
 * Memungkinkan rotasi kunci berdasarkan key_id tanpa kehilangan akses ke data lama.
 */
export class AesGcmPiiEncryptor {
  private readonly keyIdBuf: Buffer;
  private readonly keyBuf: Buffer;
  private readonly blindKeyBuf: Buffer;

  constructor(config: EncryptionConfig) {
    this.keyIdBuf = Buffer.from(config.keyId, "utf8");
    if (this.keyIdBuf.length === 0 || this.keyIdBuf.length > 32) {
      throw new Error("ENCRYPTION_KEY_ID harus 1..32 byte.");
    }
    this.keyBuf = Buffer.from(config.keyHex, "hex");
    if (this.keyBuf.length !== 32) {
      throw new Error("ENCRYPTION_KEY_HEX harus tepat 32 byte (64 hex char) untuk AES-256-GCM.");
    }
    this.blindKeyBuf = Buffer.from(config.blindIndexKeyHex, "hex");
    if (this.blindKeyBuf.length !== 32) {
      throw new Error("BLIND_INDEX_KEY_HEX harus tepat 32 byte (64 hex char).");
    }
  }

  encrypt(plaintext: string): Buffer {
    const nonce = randomBytes(NONCE_LENGTH);
    const cipher = createCipheriv("aes-256-gcm", this.keyBuf, nonce);
    const ciphertext = Buffer.concat([
      cipher.update(plaintext, "utf8"),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    const header = Buffer.from([this.keyIdBuf.length]);
    return Buffer.concat([header, this.keyIdBuf, nonce, authTag, ciphertext]);
  }

  decrypt(blob: Buffer): { keyId: string; plaintext: string } {
    if (blob.length < 1 + 1 + NONCE_LENGTH + AUTH_TAG_LENGTH) {
      throw new Error("Format ciphertext tidak valid.");
    }
    const keyIdLen = blob[0]!;
    const keyIdStart = 1;
    const keyIdEnd = keyIdStart + keyIdLen;
    const keyId = blob.subarray(keyIdStart, keyIdEnd).toString("utf8");
    const nonceStart = keyIdEnd;
    const nonceEnd = nonceStart + NONCE_LENGTH;
    const tagStart = nonceEnd;
    const tagEnd = tagStart + AUTH_TAG_LENGTH;

    const nonce = blob.subarray(nonceStart, nonceEnd);
    const authTag = blob.subarray(tagStart, tagEnd);
    const ciphertext = blob.subarray(tagEnd);

    const decipher = createDecipheriv("aes-256-gcm", this.keyBuf, nonce);
    decipher.setAuthTag(authTag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
      "utf8",
    );
    return { keyId, plaintext: plain };
  }

  /**
   * Menghasilkan token blind index (HMAC-SHA256) untuk pencarian nama pembeli tanpa menyimpan plaintext.
   */
  computeBlindIndexTokens(value: string): string[] {
    const normalized = value.trim().toLowerCase().replace(/\s+/g, " ");
    if (!normalized) return [];
    const tokens = new Set<string>([normalized]);
    for (const part of normalized.split(" ")) {
      if (part.length >= 2) {
        tokens.add(part);
      }
    }
    return Array.from(tokens).map((tok) =>
      createHmac("sha256", this.blindKeyBuf).update(tok).digest("hex"),
    );
  }
}

export function maskNama(nama: string): string {
  const trimmed = nama.trim();
  if (trimmed.length <= 2) return "**";
  return trimmed
    .split(/\s+/)
    .map((word, idx) =>
      idx === 0 && word.length >= 2
        ? `${word.slice(0, 2)}${"*".repeat(Math.max(2, word.length - 2))}`
        : "*".repeat(Math.max(3, word.length)),
    )
    .join(" ");
}

export function maskPhone(hp: string): string {
  const digits = hp.replace(/\D/g, "");
  if (digits.length <= 4) return "****";
  const prefix = digits.slice(0, 2);
  const suffix = digits.slice(-4);
  return `${prefix}xx-xxxx-${suffix}`;
}

export function maskAddress(alamat: string): string {
  const trimmed = alamat.trim();
  if (trimmed.length <= 6) return "******";
  return `${trimmed.slice(0, 4)}*** (terlindungi)`;
}
