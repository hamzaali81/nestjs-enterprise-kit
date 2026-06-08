/**
 * Application-wide constants.
 * Centralized to avoid magic strings/numbers scattered across the codebase.
 */
export const APP_CONSTANTS = {
  CORRELATION_ID_HEADER: 'x-correlation-id',
  API_KEY_HEADER: 'x-api-key',
  REQUEST_TIMEOUT_MS: 30000,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  CACHE_TTL_SHORT: 60,        // 1 min
  CACHE_TTL_MEDIUM: 300,      // 5 min
  CACHE_TTL_LONG: 3600,       // 1 hour
  CACHE_TTL_DAY: 86400,       // 24 hours
  MAX_FILE_SIZE: 52428800,    // 50MB
  TOKEN_REFRESH_WINDOW: 300,  // 5 min before expiry
} as const;

export const QUEUE_NAMES = {
  EMAIL: 'email',
  SMS: 'sms',
  NOTIFICATION: 'notification',
  FILE_PROCESSING: 'file-processing',
  PAYMENT: 'payment',
  AUDIT: 'audit',
  RECONCILIATION: 'reconciliation',
} as const;

export const CACHE_KEYS = {
  USER_PREFIX: 'user:',
  SESSION_PREFIX: 'session:',
  PERMISSION_PREFIX: 'perm:',
  RATE_LIMIT_PREFIX: 'rl:',
  LOCK_PREFIX: 'lock:',
} as const;
