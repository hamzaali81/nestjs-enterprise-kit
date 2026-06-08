/**
 * Redis Module
 *
 * WHY: Provides Redis connectivity for caching, sessions, pub/sub,
 * distributed locking, and queue backends.
 *
 * APPROACH: Uses ioredis for connection management with automatic reconnection.
 * Exposes a Redis provider that can be injected anywhere.
 */
import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
