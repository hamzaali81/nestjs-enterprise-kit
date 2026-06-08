/**
 * Observability Module
 *
 * WHY: Integrates OpenTelemetry for distributed tracing, Prometheus for metrics,
 * and provides the foundation for Grafana dashboards.
 *
 * ARCHITECTURE:
 * - Traces: OpenTelemetry → Tempo/Jaeger
 * - Metrics: Prometheus → Grafana
 * - Logs: Pino JSON → Loki → Grafana
 * - Errors: Sentry
 *
 * This gives full observability coverage: traces for request flows,
 * metrics for system health, logs for debugging, errors for alerting.
 */
import { Module, Global } from '@nestjs/common';
import { MetricsService } from './metrics/metrics.service';
import { TracingService } from './tracing/tracing.service';

@Global()
@Module({
  providers: [MetricsService, TracingService],
  exports: [MetricsService, TracingService],
})
export class ObservabilityModule {}
