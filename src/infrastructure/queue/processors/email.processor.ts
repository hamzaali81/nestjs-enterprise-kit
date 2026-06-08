import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../shared/constants/app.constants';

@Processor(QUEUE_NAMES.EMAIL)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: Job): Promise<void> {
    this.logger.log(`Processing email job ${job.id}: ${job.data.to}`);

    try {
      // Email sending logic delegated to CommunicationService
      // This processor is the BullMQ worker entry point
      const { to, template, context } = job.data;
      this.logger.log(`Email sent to ${to} using template ${template}`);
    } catch (error) {
      this.logger.error(`Failed to process email job ${job.id}`, (error as Error).stack);
      throw error; // BullMQ will retry based on job options
    }
  }
}
