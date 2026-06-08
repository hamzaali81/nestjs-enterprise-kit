/**
 * Cache Service
 *
 * WHY: High-level caching abstraction with read-through and write-through patterns.
 * Wraps RedisService with typed cache operations, TTL strategies, and invalidation.
 *
 * PATTERNS:
 * - Read-through: Check cache first, fetch from source on miss, populate cache.
 * - Write-through: Update cache and source simultaneously.
 * - Cache-aside: Application manages cache explicitly (default pattern here).
 */
import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { APP_CONSTANTS } from '../../shared/constants/app.constants';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(private readonly redis: RedisService) {}

  /**
   * Read-through cache: returns cached value or fetches from factory and caches it.
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttlSeconds: number = APP_CONSTANTS.CACHE_TTL_MEDIUM,
  ): Promise<T> {
    const cached = await this.redis.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.redis.set(key, value, ttlSeconds);
    return value;
  }

  async get<T>(key: string): Promise<T | null> {
    return this.redis.get<T>(key);
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    await this.redis.set(key, value, ttlSeconds);
  }

  async invalidate(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async invalidateByPattern(pattern: string): Promise<void> {
    await this.redis.delByPattern(pattern);
    this.logger.debug(`Cache invalidated for pattern: ${pattern}`);
  }
}
