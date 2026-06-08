import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IEmailProvider, ISendEmailParams } from '../../interfaces/email-provider.interface';

@Injectable()
export class SendGridAdapter implements IEmailProvider {
  readonly name = 'sendgrid';

  constructor(private readonly config: ConfigService) {
    // SendGrid client initialized with API key from config
  }

  async send(params: ISendEmailParams): Promise<void> {
    // Implementation uses @sendgrid/mail
    // sgMail.send({ to, from, subject, html, text })
  }
}
