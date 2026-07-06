/**
 * Application Logger Service
 *
 * WHY: Structured JSON logging with correlation IDs, trace IDs, and log levels.
 * Uses Pino for high-performance structured logging in production.
 * Integrates with Loki/Grafana via stdout JSON output.
 *
 * LOG STRUCTURE:
 * {
 *   "level": "info",
 *   "timestamp": "2024-01-01T00:00:00.000Z",
 *   "correlationId": "uuid",
 *   "traceId": "trace-id",
 *   "service": "nestjs-enterprise",
 *   "context": "UserService",
 *   "message": "User created",
 *   "metadata": { ... }
 * }
 *
 * RETENTION STRATEGY:
 * - Error logs: 90 days
 * - Audit logs: 365 days (compliance)
 * - Debug logs: 7 days
 * - Access logs: 30 days
 */
import { Injectable, LoggerService, Scope } from '@nestjs/common';
import pino from 'pino';
import { PINO_REDACT_PATHS } from '../security/redaction';

@Injectable({ scope: Scope.TRANSIENT })
export class AppLoggerService implements LoggerService {
  private readonly logger: pino.Logger;
  private context = 'Application';

  constructor() {
    this.logger = pino({
      level: process.env.LOG_LEVEL || 'info',
      transport:
        process.env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } }
          : undefined,
      formatters: {
        level(label) {
          return { level: label };
        },
      },
      timestamp: pino.stdTimeFunctions.isoTime,
      base: { service: process.env.APP_NAME || 'nestjs-enterprise' },
      // Never let credentials or PHI reach the log sink in plaintext.
      redact: { paths: PINO_REDACT_PATHS, censor: '[REDACTED]' },
    });
  }

  setContext(context: string): void {
    this.context = context;
  }

  log(message: string, ...meta: any[]): void {
    this.logger.info({ context: this.context, metadata: meta }, message);
  }

  error(message: string, trace?: string, ...meta: any[]): void {
    this.logger.error({ context: this.context, trace, metadata: meta }, message);
  }

  warn(message: string, ...meta: any[]): void {
    this.logger.warn({ context: this.context, metadata: meta }, message);
  }

  debug(message: string, ...meta: any[]): void {
    this.logger.debug({ context: this.context, metadata: meta }, message);
  }

  verbose(message: string, ...meta: any[]): void {
    this.logger.trace({ context: this.context, metadata: meta }, message);
  }

  audit(action: string, userId: string, details: Record<string, any>): void {
    this.logger.info(
      { context: 'AUDIT', action, userId, ...details, auditLog: true },
      `Audit: ${action}`,
    );
  }

  security(event: string, details: Record<string, any>): void {
    this.logger.warn(
      { context: 'SECURITY', event, ...details, securityLog: true },
      `Security: ${event}`,
    );
  }
}
