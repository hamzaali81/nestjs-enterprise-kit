/**
 * API Key Guard
 *
 * WHY: Supports machine-to-machine authentication via API keys.
 * Used for webhooks, external integrations, and service-to-service calls.
 */
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationException } from '../exceptions/base.exception';
import { APP_CONSTANTS } from '../constants/app.constants';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers[APP_CONSTANTS.API_KEY_HEADER];

    if (!apiKey) {
      throw new AuthenticationException('API key is required');
    }

    // In production, validate against database of hashed API keys
    const validKeys = (this.configService.get<string>('API_KEYS') || '').split(',');
    if (!validKeys.includes(apiKey)) {
      throw new AuthenticationException('Invalid API key');
    }

    return true;
  }
}
