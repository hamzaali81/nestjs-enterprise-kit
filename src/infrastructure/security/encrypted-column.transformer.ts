/**
 * TypeORM Encrypted Column Transformer
 *
 * WHY: Lets you mark an entity column as encrypted-at-rest with a single
 * annotation. The value is transparently encrypted on write and decrypted on
 * read, so services and DTOs keep working with plaintext while the database
 * only ever stores ciphertext.
 *
 * USAGE:
 *   @Column({ type: 'text', transformer: encryptedColumn() })
 *   ssn: string;
 *
 * NOTE: A ValueTransformer runs outside Nest DI, so it lazily builds a
 * standalone EncryptionService. The same ENCRYPTION_KEY env var is used.
 * Encrypted columns cannot be range-queried; for equality lookups store a
 * separate blind-index column (see EncryptionService.blindIndex).
 */
import { ValueTransformer } from 'typeorm';
import { EncryptionService } from './encryption.service';

let singleton: EncryptionService | null = null;

function getService(): EncryptionService {
  if (!singleton) {
    singleton = new EncryptionService();
    singleton.onModuleInit();
  }
  return singleton;
}

export function encryptedColumn(): ValueTransformer {
  return {
    to: (value: string | null): string | null => getService().encrypt(value),
    from: (value: string | null): string | null => getService().decrypt(value),
  };
}
