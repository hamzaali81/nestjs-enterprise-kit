/**
 * Queue Module (BullMQ)
 *
 * WHY: Provides background job processing for async operations like emails,
 * file processing, payment reconciliation, and notifications.
 *
 * FEATURES: Job retries, dead letter queues, priority queues, rate limiting,
 * delayed jobs, and distributed workers.
 *
 * WHEN TO USE:
 * - BullMQ: I/O-bound async tasks (email, webhooks, API calls)
 * - Worker Threads: CPU-bound tasks (image processing, data parsing)
 * - Child Processes: Heavy computation that shouldn't block the event loop
 * - Cluster Mode: Horizontal scaling of the entire application
 */
import { Module, Global } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { QUEUE_NAMES } from '../../shared/constants/app.constants';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('queue.redis.host', 'localhost'),
          port: config.get<number>('queue.redis.port', 6379),
        },
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 500,
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        },
      }),
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.EMAIL },
      { name: QUEUE_NAMES.SMS },
      { name: QUEUE_NAMES.NOTIFICATION },
      { name: QUEUE_NAMES.FILE_PROCESSING },
      { name: QUEUE_NAMES.PAYMENT },
      { name: QUEUE_NAMES.AUDIT },
      { name: QUEUE_NAMES.RECONCILIATION },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}
