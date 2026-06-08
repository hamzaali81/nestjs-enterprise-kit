/**
 * Distributed Tracing Service
 *
 * WHY: OpenTelemetry integration for end-to-end request tracing across
 * services. Enables debugging latency issues and understanding request flows.
 */
import { Injectable, Logger } from '@nestjs/common';
import { trace, context, SpanStatusCode, Span } from '@opentelemetry/api';

@Injectable()
export class TracingService {
  private readonly logger = new Logger(TracingService.name);
  private readonly tracer = trace.getTracer('nestjs-enterprise');

  startSpan(name: string, attributes?: Record<string, string>): Span {
    return this.tracer.startSpan(name, { attributes });
  }

  async withSpan<T>(name: string, fn: (span: Span) => Promise<T>): Promise<T> {
    const span = this.startSpan(name);
    try {
      const result = await fn(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: (error as Error).message });
      span.recordException(error as Error);
      throw error;
    } finally {
      span.end();
    }
  }

  getCurrentTraceId(): string | undefined {
    const span = trace.getActiveSpan();
    return span?.spanContext().traceId;
  }
}
