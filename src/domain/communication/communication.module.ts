import { Module } from '@nestjs/common';
import { CommunicationService } from './services/communication.service';
import { SmtpAdapter } from './email/adapters/smtp.adapter';
import { SendGridAdapter } from './email/adapters/sendgrid.adapter';

@Module({
  providers: [CommunicationService, SmtpAdapter, SendGridAdapter],
  exports: [CommunicationService],
})
export class CommunicationModule {}
