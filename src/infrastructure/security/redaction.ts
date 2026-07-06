/**
 * Sensitive-data redaction
 *
 * WHY: Logs, traces, and error payloads are the most common accidental leak
 * path for credentials and PHI. HIPAA §164.312 and virtually every security
 * standard require that this data never lands in plaintext logs. This module
 * centralises what "sensitive" means and how it is masked.
 *
 * Used by:
 *  - the Pino logger (redact paths, below)
 *  - the exception filter (before serialising error details)
 *  - the audit interceptor (before persisting request bodies)
 */

/** Field names whose values must never be logged in the clear. */
export const SENSITIVE_KEYS = [
  'password',
  'newPassword',
  'oldPassword',
  'passwordConfirmation',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'apiKey',
  'x-api-key',
  'secret',
  'clientSecret',
  'cookie',
  'ssn',
  'socialSecurityNumber',
  'dob',
  'dateOfBirth',
  'mrn', // medical record number (PHI)
  'diagnosis',
  'medication',
  'cardNumber',
  'cvv',
  'creditCard',
  'iban',
  'accountNumber',
];

const REDACTED = '[REDACTED]';

/**
 * Pino `redact.paths` — deep paths Pino masks automatically.
 *
 * NOTE: Pino's path parser only accepts identifier-style segments unquoted, so
 * hyphenated keys (e.g. x-api-key) MUST use bracket notation. We include only
 * boot-safe paths here; the `redact()` helper below handles arbitrary nested
 * keys (including hyphenated ones) for audit/error payloads.
 */
export const PINO_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'req.body.password',
  'req.body.token',
  'res.headers["set-cookie"]',
  // Top-level + one-level-deep wildcards for identifier-safe sensitive keys.
  ...SENSITIVE_KEYS.filter((k) => /^[a-zA-Z_$][\w$]*$/.test(k)).flatMap((k) => [k, `*.${k}`]),
];

const EMAIL_RE = /([a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]*(@[a-zA-Z0-9.-]+)/g;

/** Partially mask an email for support/debug contexts: j***@example.com */
export function maskEmail(email: string): string {
  return email.replace(EMAIL_RE, (_m, first, domain) => `${first}***${domain}`);
}

/**
 * Recursively clone an object with sensitive keys replaced. Safe against
 * cycles and bounded in depth so it can't be turned into a DoS by a
 * deeply-nested payload.
 */
export function redact<T>(input: T, depth = 0, seen = new WeakSet()): T {
  if (depth > 8 || input === null || typeof input !== 'object') return input;
  if (seen.has(input as object)) return '[Circular]' as unknown as T;
  seen.add(input as object);

  if (Array.isArray(input)) {
    return input.map((v) => redact(v, depth + 1, seen)) as unknown as T;
  }

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.includes(key) || SENSITIVE_KEYS.includes(key.toLowerCase())) {
      out[key] = REDACTED;
    } else {
      out[key] = redact(value, depth + 1, seen);
    }
  }
  return out as T;
}
