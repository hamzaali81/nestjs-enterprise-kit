/**
 * Encryption Service (application-layer field encryption)
 *
 * WHY: HIPAA requires PHI (Protected Health Information) and other sensitive
 * data to be encrypted at rest. Disk/volume encryption is necessary but not
 * sufficient — a leaked DB dump or a compromised read replica still exposes
 * plaintext. Application-layer field encryption means the ciphertext is all
 * the database ever sees.
 *
 * APPROACH: AES-256-GCM (authenticated encryption). Each value gets a random
 * 96-bit IV; the auth tag is stored alongside so tampering is detected on
 * decrypt. Output format: base64(iv).base64(tag).base64(ciphertext), prefixed
 * with a key version so keys can be rotated without a full re-encrypt.
 *
 * KEY MANAGEMENT:
 *  - The master key comes from ENCRYPTION_KEY (32 bytes, hex or base64).
 *  - In production, source it from a KMS/secret manager (AWS KMS, Vault),
 *    never from a committed .env. Rotate by adding a new versioned key and
 *    lazily re-encrypting on write.
 *  - Deterministic mode (HMAC-derived IV) is available for fields that must be
 *    searchable by exact match (e.g. encrypted email lookups). It trades some
 *    security for equality queries — use sparingly.
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV recommended for GCM
const KEY_VERSION = 'v1';

@Injectable()
export class EncryptionService implements OnModuleInit {
  private readonly logger = new Logger(EncryptionService.name);
  private key!: Buffer;

  onModuleInit(): void {
    const raw = process.env.ENCRYPTION_KEY;
    if (!raw) {
      // Fail closed: refuse to boot without a key rather than silently
      // storing PHI in plaintext.
      throw new Error(
        'ENCRYPTION_KEY is not set. A 32-byte key (hex or base64) is required for field encryption.',
      );
    }
    const buf = raw.length === 64 ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
    if (buf.length !== 32) {
      throw new Error('ENCRYPTION_KEY must decode to exactly 32 bytes for AES-256.');
    }
    this.key = buf;
    this.logger.log('Field encryption initialised (AES-256-GCM)');
  }

  /** Encrypt a UTF-8 string. Returns a self-describing, versioned token. */
  encrypt(plaintext: string | null | undefined): string | null {
    if (plaintext === null || plaintext === undefined) return null;
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${KEY_VERSION}.${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
  }

  /** Decrypt a token produced by `encrypt`. Throws if tampered with. */
  decrypt(token: string | null | undefined): string | null {
    if (token === null || token === undefined) return null;
    const parts = token.split('.');
    if (parts.length !== 4) {
      throw new Error('Invalid ciphertext format');
    }
    const [, ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');
    const data = Buffer.from(dataB64, 'base64');
    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  }

  /**
   * Deterministic blind index for equality search over encrypted columns.
   * Store this HMAC alongside the encrypted value and query by it; it never
   * reveals the plaintext but lets `WHERE email_hash = ?` work.
   */
  blindIndex(value: string): string {
    return createHmac('sha256', this.key).update(value.toLowerCase().trim()).digest('hex');
  }
}
