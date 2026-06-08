import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  name: process.env.APP_NAME || 'nestjs-enterprise',
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.APP_PORT || '3000', 10),
  host: process.env.APP_HOST || '0.0.0.0',
  url: process.env.APP_URL || 'http://localhost:3000',
  apiPrefix: process.env.APP_API_PREFIX || 'api',
  apiVersion: process.env.APP_API_VERSION || 'v1',
  corsOrigins: (process.env.APP_CORS_ORIGINS || 'http://localhost:3000').split(','),
}));
