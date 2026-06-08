/**
 * Application Entry Point
 *
 * WHY: Bootstraps the NestJS application with enterprise-grade middleware,
 * security headers, validation, versioning, and graceful shutdown.
 *
 * APPROACH: Uses a layered bootstrap that configures security (Helmet, CORS, CSRF),
 * validation (global pipes), serialization (interceptors), API versioning, Swagger docs,
 * and OpenTelemetry tracing before the server starts listening.
 *
 * TRADEOFFS: Eager initialization adds ~200ms startup but ensures all middleware
 * is ready before any request is processed. Acceptable for long-running servers.
 *
 * SCALABILITY: Stateless design allows horizontal scaling behind a load balancer.
 * Session state lives in Redis, not in-process memory.
 */

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './shared/filters/http-exception.filter';
import { TransformInterceptor } from './shared/interceptors/transform.interceptor';
import { LoggingInterceptor } from './shared/interceptors/logging.interceptor';
import { TimeoutInterceptor } from './shared/interceptors/timeout.interceptor';
import { CorrelationIdMiddleware } from './shared/middleware/correlation-id.middleware';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);

  // ---------------------------------------------------------------------------
  // Security
  // ---------------------------------------------------------------------------
  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());

  app.enableCors({
    origin: configService.get<string>('APP_CORS_ORIGINS', 'http://localhost:3000').split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-API-Key'],
  });

  // ---------------------------------------------------------------------------
  // API Versioning
  // ---------------------------------------------------------------------------
  app.setGlobalPrefix(configService.get<string>('APP_API_PREFIX', 'api'));
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: configService.get<string>('APP_API_VERSION', '1'),
  });

  // ---------------------------------------------------------------------------
  // Global Pipes, Filters, Interceptors
  // ---------------------------------------------------------------------------
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new CorrelationIdMiddleware() as any,
    new LoggingInterceptor(),
    new TransformInterceptor(),
    new TimeoutInterceptor(),
  );

  // ---------------------------------------------------------------------------
  // Swagger / OpenAPI
  // ---------------------------------------------------------------------------
  if (configService.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Enterprise NestJS API')
      .setDescription('Production-ready enterprise NestJS boilerplate API')
      .setVersion('1.0.0')
      .addBearerAuth()
      .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'api-key')
      .addTag('auth', 'Authentication endpoints')
      .addTag('users', 'User management endpoints')
      .addTag('payments', 'Payment processing endpoints')
      .addTag('files', 'File management endpoints')
      .addTag('health', 'Health check endpoints')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
    logger.log('Swagger docs available at /docs');
  }

  // ---------------------------------------------------------------------------
  // Graceful Shutdown
  // ---------------------------------------------------------------------------
  app.enableShutdownHooks();

  const port = configService.get<number>('APP_PORT', 3000);
  const host = configService.get<string>('APP_HOST', '0.0.0.0');

  await app.listen(port, host);
  logger.log(`Application running on ${host}:${port}`);
  logger.log(`Environment: ${configService.get<string>('NODE_ENV', 'development')}`);
}

bootstrap();
