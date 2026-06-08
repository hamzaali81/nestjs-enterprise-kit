import { registerAs } from '@nestjs/config';

export const observabilityConfig = registerAs('observability', () => ({
  otlpEndpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318',
  serviceName: process.env.OTEL_SERVICE_NAME || 'nestjs-enterprise',
  prometheusPort: parseInt(process.env.PROMETHEUS_PORT || '9464', 10),
  sentryDsn: process.env.SENTRY_DSN,
  sentryEnvironment: process.env.SENTRY_ENVIRONMENT || 'development',
  sentryTracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || '0.1'),
}));
