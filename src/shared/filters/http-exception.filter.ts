/**
 * Global HTTP Exception Filter
 *
 * WHY: Catches all exceptions and formats them into the universal error response
 * structure. Ensures clients always receive a consistent error shape regardless
 * of where the error originated (domain, validation, infrastructure).
 *
 * APPROACH: Catches both NestJS HttpExceptions and our custom BaseException hierarchy.
 * Logs errors appropriately — 5xx as errors, 4xx as warnings. Strips stack traces
 * in production. Preserves the correlation ID for request tracing.
 */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BaseException } from '../exceptions/base.exception';
import { APP_CONSTANTS } from '../constants/app.constants';
import { IErrorResponse } from '../interfaces/response.interface';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId =
      (request.headers[APP_CONSTANTS.CORRELATION_ID_HEADER] as string) || 'unknown';

    let status: number;
    let errorCode: string;
    let message: string;
    let details: Record<string, any> | undefined;

    if (exception instanceof BaseException) {
      status = exception.getStatus();
      errorCode = exception.errorCode;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      errorCode = `HTTP_${status}`;
      message =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : (exceptionResponse as any).message || exception.message;
      details = typeof exceptionResponse === 'object' ? (exceptionResponse as any) : undefined;
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      errorCode = 'INTERNAL_SERVER_ERROR';
      message = 'An unexpected error occurred';
      details = undefined;
    }

    const errorResponse: IErrorResponse = {
      success: false,
      message,
      error: {
        code: errorCode,
        details,
        ...(process.env.NODE_ENV !== 'production' && exception instanceof Error
          ? { stack: exception.stack }
          : {}),
      },
      timestamp: new Date().toISOString(),
      requestId: correlationId,
    };

    // Log 5xx as error, 4xx as warning
    if (status >= 500) {
      this.logger.error(
        `[${correlationId}] ${request.method} ${request.url} ${status} - ${message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(`[${correlationId}] ${request.method} ${request.url} ${status} - ${message}`);
    }

    response.status(status).json(errorResponse);
  }
}
