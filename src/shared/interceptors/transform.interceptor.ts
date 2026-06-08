/**
 * Transform Interceptor
 *
 * WHY: Wraps all successful responses in the universal response structure.
 * Ensures every endpoint returns { success, message, data, meta, timestamp, requestId }.
 *
 * APPROACH: Post-request interceptor using RxJS map operator.
 * Extracts pagination meta if the controller returns { data, meta } shape.
 */
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';
import { APP_CONSTANTS } from '../constants/app.constants';
import { ISuccessResponse } from '../interfaces/response.interface';

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ISuccessResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ISuccessResponse<T>> {
    const request = context.switchToHttp().getRequest<Request>();
    const correlationId =
      (request.headers[APP_CONSTANTS.CORRELATION_ID_HEADER] as string) || 'unknown';

    return next.handle().pipe(
      map((responseData) => {
        // Support controllers returning { data, meta, message } directly
        const data = responseData?.data !== undefined ? responseData.data : responseData;
        const meta = responseData?.meta || undefined;
        const message = responseData?.message || 'Success';

        return {
          success: true as const,
          message,
          data,
          meta,
          timestamp: new Date().toISOString(),
          requestId: correlationId,
        };
      }),
    );
  }
}
