/**
 * HIPAA Audit Interceptor
 *
 * WHY: HIPAA §164.312(b) ("Audit controls") requires recording who did what,
 * to which record, and when — for every access to PHI. This interceptor
 * produces a tamper-evident audit trail for any route annotated with
 * `@Audit(...)`, capturing actor, action, resource, IP, correlation id, and
 * outcome (success/failure), with all sensitive fields redacted.
 *
 * APPROACH: Opt-in per route via the `@Audit()` decorator so we don't flood
 * the audit log with health checks. Emits an `audit.log` event; a listener
 * (or the AppLoggerService.audit sink) persists it to the append-only
 * `audit_logs` table and/or a SIEM. Never blocks or fails the request.
 *
 * INTEGRITY: For true tamper-evidence, chain each row's hash to the previous
 * one (hash(prevHash + payload)) when persisting — see docs/compliance/HIPAA.md.
 */
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  SetMetadata,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { redact } from './redaction';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

export const AUDIT_KEY = 'audit:meta';

export interface AuditMeta {
  action: string;
  resource: string;
}

/** Annotate a handler to record a HIPAA audit event: @Audit('view', 'patient') */
export const Audit = (action: string, resource: string): MethodDecorator =>
  SetMetadata(AUDIT_KEY, { action, resource } as AuditMeta);

export interface AuditRecord extends AuditMeta {
  userId: string | null;
  resourceId: string | null;
  ipAddress: string;
  userAgent: string;
  correlationId: string;
  outcome: 'success' | 'failure';
  requestBody: unknown;
  timestamp: string;
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AUDIT');

  constructor(
    private readonly reflector: Reflector,
    private readonly events: EventEmitter2,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.get<AuditMeta>(AUDIT_KEY, context.getHandler());
    if (!meta) return next.handle();

    const req = context.switchToHttp().getRequest<Request & { user?: { id?: string } }>();
    const base: Omit<AuditRecord, 'outcome'> = {
      ...meta,
      userId: req.user?.id ?? null,
      resourceId: (req.params?.id as string) ?? null,
      ipAddress: req.ip ?? 'unknown',
      userAgent: (req.headers['user-agent'] as string) ?? 'unknown',
      correlationId:
        (req.headers[APP_CONSTANTS.CORRELATION_ID_HEADER] as string) ?? 'unknown',
      requestBody: redact(req.body),
      timestamp: new Date().toISOString(),
    };

    const emit = (outcome: 'success' | 'failure'): void => {
      const record: AuditRecord = { ...base, outcome };
      this.events.emit('audit.log', record);
      this.logger.log(
        `${outcome.toUpperCase()} ${meta.action} ${meta.resource}${
          base.resourceId ? `#${base.resourceId}` : ''
        } by ${base.userId ?? 'anonymous'} [${base.correlationId}]`,
      );
    };

    return next.handle().pipe(
      tap(() => emit('success')),
      catchError((err) => {
        emit('failure');
        return throwError(() => err);
      }),
    );
  }
}
