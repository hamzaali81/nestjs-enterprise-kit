/**
 * Root Application Module
 *
 * WHY: Central composition root following the Dependency Inversion Principle.
 * All domain, infrastructure, and shared modules are registered here.
 *
 * APPROACH: Modules are organized by bounded context (DDD). Infrastructure
 * modules (database, cache, queue) are imported globally. Domain modules
 * are self-contained with their own controllers, services, and repositories.
 *
 * SCALABILITY: Each domain module can be extracted into a microservice
 * by replacing in-process calls with message-based communication.
 */

import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CqrsModule } from '@nestjs/cqrs';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';

// Infrastructure
import { DatabaseModule } from './infrastructure/database/database.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { CacheModule } from './infrastructure/cache/cache.module';
import { QueueModule } from './infrastructure/queue/queue.module';
import { LoggingModule } from './infrastructure/logging/logging.module';
import { ObservabilityModule } from './infrastructure/observability/observability.module';
import { SentryModule } from './infrastructure/sentry/sentry.module';
import { WebSocketModule } from './infrastructure/websocket/websocket.module';
import { SecurityModule } from './infrastructure/security/security.module';

// Domain
import { UserModule } from './domain/user/user.module';
import { AuthModule } from './domain/auth/auth.module';
import { PaymentModule } from './domain/payment/payment.module';
import { FileModule } from './domain/file/file.module';
import { CommunicationModule } from './domain/communication/communication.module';
import { NotificationModule } from './domain/notification/notification.module';

// Health
import { HealthModule } from './infrastructure/observability/health/health.module';

// Shared
import { CorrelationIdMiddleware } from './shared/middleware/correlation-id.middleware';

// Config
import { appConfig } from './config/app.config';
import { databaseConfig } from './config/database.config';
import { redisConfig } from './config/redis.config';
import { authConfig } from './config/auth.config';
import { storageConfig } from './config/storage.config';
import { mailConfig } from './config/mail.config';
import { queueConfig } from './config/queue.config';
import { observabilityConfig } from './config/observability.config';

@Module({
  imports: [
    // ---------------------------------------------------------------------------
    // Core Configuration
    // ---------------------------------------------------------------------------
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV}`, '.env'],
      load: [
        appConfig,
        databaseConfig,
        redisConfig,
        authConfig,
        storageConfig,
        mailConfig,
        queueConfig,
        observabilityConfig,
      ],
    }),

    // ---------------------------------------------------------------------------
    // Cross-Cutting Concerns
    // ---------------------------------------------------------------------------
    EventEmitterModule.forRoot(),
    CqrsModule.forRoot(),
    ScheduleModule.forRoot(),
    // Tiered rate limiting. Reference a named limiter per-route with
    // @Throttle({ auth: { limit, ttl } }); routes with no override inherit
    // the default 'global' bucket. See docs for the CustomThrottlerGuard
    // that keys by IP + user id.
    ThrottlerModule.forRoot([
      { name: 'global', ttl: 60000, limit: 100 }, // 100 req/min baseline
      { name: 'auth', ttl: 60000, limit: 10 }, // brute-force protection on login/register
      { name: 'heavy', ttl: 60000, limit: 20 }, // expensive endpoints (reports, exports)
    ]),

    // ---------------------------------------------------------------------------
    // Infrastructure
    // ---------------------------------------------------------------------------
    DatabaseModule,
    RedisModule,
    CacheModule,
    QueueModule,
    LoggingModule,
    ObservabilityModule,
    SentryModule,
    WebSocketModule,
    SecurityModule,

    // ---------------------------------------------------------------------------
    // Domain Modules (Bounded Contexts)
    // ---------------------------------------------------------------------------
    UserModule,
    AuthModule,
    PaymentModule,
    FileModule,
    CommunicationModule,
    NotificationModule,

    // ---------------------------------------------------------------------------
    // Health & Monitoring
    // ---------------------------------------------------------------------------
    HealthModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
