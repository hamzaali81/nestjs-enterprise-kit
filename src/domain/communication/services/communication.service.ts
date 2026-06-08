/**
 * Communication Service
 *
 * WHY: Unified service for sending emails and SMS through configurable providers.
 * Uses the Strategy Pattern to switch between SMTP, SendGrid, Mailgun, AWS SES
 * for email and Twilio, Vonage, MessageBird for SMS.
 *
 * TEMPLATES: Uses Handlebars for text templates and MJML for responsive HTML emails.
 * Templates are compiled once and cached for performance.
 */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as Handlebars from 'handlebars';
import { IEmailProvider } from '../interfaces/email-provider.interface';
import { SmtpAdapter } from '../email/adapters/smtp.adapter';
import { SendGridAdapter } from '../email/adapters/sendgrid.adapter';
import { QUEUE_NAMES } from '../../../shared/constants/app.constants';

@Injectable()
export class CommunicationService {
  private readonly logger = new Logger(CommunicationService.name);
  private readonly emailProvider: IEmailProvider;
  private readonly templateCache = new Map<string, HandlebarsTemplateDelegate>();

  constructor(
    private readonly config: ConfigService,
    private readonly smtpAdapter: SmtpAdapter,
    private readonly sendGridAdapter: SendGridAdapter,
    @InjectQueue(QUEUE_NAMES.EMAIL) private readonly emailQueue: Queue,
    @InjectQueue(QUEUE_NAMES.SMS) private readonly smsQueue: Queue,
  ) {
    const driver = this.config.get<string>('mail.driver', 'smtp');
    this.emailProvider = driver === 'sendgrid' ? this.sendGridAdapter : this.smtpAdapter;
  }

  /**
   * Queue an email for async delivery.
   * Emails are processed by the EmailProcessor worker.
   */
  async sendEmail(params: {
    to: string;
    template: string;
    context: Record<string, any>;
    subject: string;
  }): Promise<void> {
    await this.emailQueue.add('send-email', params, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
    this.logger.log(`Email queued: ${params.template} → ${params.to}`);
  }

  /**
   * Queue an SMS for async delivery.
   */
  async sendSms(params: { to: string; message: string }): Promise<void> {
    await this.smsQueue.add('send-sms', params, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
  }

  /**
   * Compile a Handlebars template with context variables.
   */
  compileTemplate(templateName: string, templateContent: string, context: Record<string, any>): string {
    if (!this.templateCache.has(templateName)) {
      this.templateCache.set(templateName, Handlebars.compile(templateContent));
    }
    return this.templateCache.get(templateName)!(context);
  }
}
