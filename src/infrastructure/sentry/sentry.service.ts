/**
 * Sentry Integration
 *
 * WHY: Error tracking, performance monitoring, release tracking, and
 * distributed tracing in production. Provides real-time error alerting
 * and helps identify regressions after deployments.
 *
 * FEATURES:
 * - Automatic error capturing with context
 * - Performance monitoring with custom spans
 * - Release tracking tied to git commits
 * - Source map support for meaningful stack traces
 * - Distributed tracing integration with OpenTelemetry
 */
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';

@Injectable()
export class SentryService implements OnModuleInit {
  private readonly logger = new Logger(SentryService.name);

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const dsn = this.config.get<string>('observability.sentryDsn');
    if (!dsn) {
      this.logger.warn('Sentry DSN not configured — error tracking disabled');
      return;
    }

    Sentry.init({
      dsn,
      environment: this.config.get<string>('observability.sentryEnvironment', 'development'),
      tracesSampleRate: this.config.get<number>('observability.sentryTracesSampleRate', 0.1),
      integrations: [Sentry.httpIntegration(), Sentry.expressIntegration()],
      beforeSend(event) {
        // Scrub sensitive data before sending to Sentry
        if (event.request?.headers) {
          delete event.request.headers['authorization'];
          delete event.request.headers['cookie'];
        }
        return event;
      },
    });

    this.logger.log('Sentry initialized');
  }

  captureException(error: Error, context?: Record<string, any>): void {
    Sentry.withScope((scope) => {
      if (context) {
        scope.setExtras(context);
      }
      Sentry.captureException(error);
    });
  }

  captureMessage(message: string, level: Sentry.SeverityLevel = 'info'): void {
    Sentry.captureMessage(message, level);
  }

  setUser(user: { id: string; email?: string; username?: string }): void {
    Sentry.setUser(user);
  }
}
