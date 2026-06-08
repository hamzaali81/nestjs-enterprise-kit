import { registerAs } from '@nestjs/config';

export const mailConfig = registerAs('mail', () => ({
  driver: process.env.MAIL_DRIVER || 'smtp',
  host: process.env.MAIL_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.MAIL_PORT || '587', 10),
  user: process.env.MAIL_USER,
  password: process.env.MAIL_PASSWORD,
  from: process.env.MAIL_FROM || 'noreply@enterprise.com',
  sendgridApiKey: process.env.SENDGRID_API_KEY,
  mailgunApiKey: process.env.MAILGUN_API_KEY,
  mailgunDomain: process.env.MAILGUN_DOMAIN,
  awsSesRegion: process.env.AWS_SES_REGION || 'us-east-1',
}));
