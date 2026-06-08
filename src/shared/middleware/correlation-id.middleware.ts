/**
 * Correlation ID Middleware
 *
 * WHY: Assigns a unique ID to every request for distributed tracing.
 * If the client sends X-Correlation-ID, we reuse it (for cross-service propagation).
 * Otherwise, we generate a UUID v4.
 */
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { APP_CONSTANTS } from '../constants/app.constants';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const correlationId =
      (req.headers[APP_CONSTANTS.CORRELATION_ID_HEADER] as string) || uuidv4();

    req.headers[APP_CONSTANTS.CORRELATION_ID_HEADER] = correlationId;
    res.setHeader(APP_CONSTANTS.CORRELATION_ID_HEADER, correlationId);

    next();
  }
}
