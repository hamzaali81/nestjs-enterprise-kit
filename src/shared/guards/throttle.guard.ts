import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Track by IP + user ID for authenticated requests
    const userId = req.user?.id || 'anonymous';
    return `${req.ip}-${userId}`;
  }
}
