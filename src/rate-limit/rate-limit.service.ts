import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { getEnv } from '../config/env.config';

interface RateLimitConfig {
  requestsPerMinute?: number;
  tokensPerMinute?: number;
}

@Injectable()
export class RateLimitService implements OnModuleInit, OnModuleDestroy {
  private redis: Redis | null = null;
  private inMemoryStore: Map<string, { count: number; resetAt: number }> =
    new Map();
  private useRedis = false;

  async onModuleInit() {
    const env = getEnv();
    if (env.REDIS_URL) {
      try {
        this.redis = new Redis(env.REDIS_URL, {
          retryStrategy: (times) => {
            if (times > 3) {
              console.warn('Redis connection failed, falling back to in-memory rate limiting');
              this.useRedis = false;
              return null;
            }
            return Math.min(times * 50, 2000);
          },
        });

        this.redis.on('connect', () => {
          this.useRedis = true;
          console.log('Redis connected for rate limiting');
        });

        this.redis.on('error', (err) => {
          console.warn('Redis error, falling back to in-memory:', err.message);
          this.useRedis = false;
        });
      } catch (error) {
        console.warn('Failed to connect to Redis, using in-memory rate limiting');
        this.useRedis = false;
      }
    }
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit();
    }
  }

  async checkRateLimit(
    identifier: string,
    config: RateLimitConfig = {},
  ): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    const { requestsPerMinute = 60, tokensPerMinute = 10000 } = config;

    if (this.useRedis && this.redis) {
      return this.checkRedisRateLimit(identifier, requestsPerMinute, tokensPerMinute);
    }

    return this.checkInMemoryRateLimit(identifier, requestsPerMinute, tokensPerMinute);
  }

  private async checkRedisRateLimit(
    identifier: string,
    requestsPerMinute: number,
    tokensPerMinute: number,
  ): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
    if (!this.redis) {
      return this.checkInMemoryRateLimit(identifier, requestsPerMinute, tokensPerMinute);
    }

    const now = Date.now();
    const window = 60 * 1000; // 1 minute
    const resetAt = now + window;

    const key = `ratelimit:${identifier}`;
    const current = await this.redis.incr(key);
    
    if (current === 1) {
      await this.redis.pexpire(key, window);
    }

    const allowed = current <= requestsPerMinute;
    const remaining = Math.max(0, requestsPerMinute - current);

    return { allowed, remaining, resetAt };
  }

  private checkInMemoryRateLimit(
    identifier: string,
    requestsPerMinute: number,
    tokensPerMinute: number,
  ): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    const window = 60 * 1000; // 1 minute
    const resetAt = now + window;

    const record = this.inMemoryStore.get(identifier);

    if (!record || record.resetAt < now) {
      // New window or expired
      this.inMemoryStore.set(identifier, {
        count: 1,
        resetAt,
      });
      return { allowed: true, remaining: requestsPerMinute - 1, resetAt };
    }

    record.count += 1;
    const allowed = record.count <= requestsPerMinute;
    const remaining = Math.max(0, requestsPerMinute - record.count);

    // Cleanup old entries periodically
    if (Math.random() < 0.01) {
      this.cleanupInMemoryStore();
    }

    return { allowed, remaining, resetAt };
  }

  private cleanupInMemoryStore(): void {
    const now = Date.now();
    for (const [key, value] of this.inMemoryStore.entries()) {
      if (value.resetAt < now) {
        this.inMemoryStore.delete(key);
      }
    }
  }
}

