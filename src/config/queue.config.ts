import { registerAs } from '@nestjs/config';

export const queueConfig = registerAs('queue', () => ({
  redis: {
    host: process.env.QUEUE_REDIS_HOST || 'localhost',
    port: parseInt(process.env.QUEUE_REDIS_PORT || '6379', 10),
  },
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 500,
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
  },
}));
