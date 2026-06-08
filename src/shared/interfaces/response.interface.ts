/**
 * Universal Response Interfaces
 *
 * WHY: Consistent response structure across all endpoints.
 * Clients can rely on a predictable shape for both success and error responses.
 * This is the pattern used by Stripe, Shopify, and AWS APIs.
 */
export interface ISuccessResponse<T = any> {
  success: true;
  message: string;
  data: T;
  meta?: IResponseMeta;
  timestamp: string;
  requestId: string;
}

export interface IErrorResponse {
  success: false;
  message: string;
  error: {
    code: string;
    details?: Record<string, any>;
    stack?: string;
  };
  timestamp: string;
  requestId: string;
}

export interface IResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNext?: boolean;
  hasPrevious?: boolean;
  cursor?: string;
}

export interface IPaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  cursor?: string;
}

export interface IPaginatedResult<T> {
  data: T[];
  meta: IResponseMeta;
}
