import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { IEmailProvider, ISendEmailParams } from '../../interfaces/email-provider.interface';

@Injectable()
export class SmtpAdapter implements IEmailProvider {
  readonly name = 'smtp';
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('mail.host'),
      port: this.config.get<number>('mail.port'),
      auth: {
        user: this.config.get<string>('mail.user'),
        pass: this.config.get<string>('mail.password'),
      },
    });
  }

  async send(params: ISendEmailParams): Promise<void> {
    await this.transporter.sendMail({
      from: params.from || this.config.get<string>('mail.from'),
      to: Array.isArray(params.to) ? params.to.join(',') : params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
      replyTo: params.replyTo,
    });
  }
}
