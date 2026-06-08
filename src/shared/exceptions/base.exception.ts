/**
 * Exception Hierarchy
 *
 * WHY: Structured error handling with domain-specific exceptions.
 * Each exception type maps to an HTTP status code and error code.
 * Global exception filter catches these and formats the response.
 *
 * HIERARCHY:
 *   BaseException
 *   ├── DomainException (business rule violations)
 *   ├── ValidationException (input validation)
 *   ├── AuthenticationException (auth failures)
 *   ├── AuthorizationException (permission denied)
 *   ├── NotFoundException (resource not found)
 *   ├── ConflictException (duplicate/conflict)
 *   ├── ExternalServiceException (third-party failures)
 *   └── InfrastructureException (database/cache failures)
 */
import { HttpException, HttpStatus } from '@nestjs/common';

export class BaseException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    public readonly details?: Record<string, any>,
  ) {
    super({ errorCode, message, details }, statusCode);
  }
}

export class DomainException extends BaseException {
  constructor(errorCode: string, message: string, details?: Record<string, any>) {
    super(errorCode, message, HttpStatus.UNPROCESSABLE_ENTITY, details);
  }
}

export class ValidationException extends BaseException {
  constructor(message: string, details?: Record<string, any>) {
    super('VALIDATION_ERROR', message, HttpStatus.BAD_REQUEST, details);
  }
}

export class AuthenticationException extends BaseException {
  constructor(message = 'Authentication failed', details?: Record<string, any>) {
    super('AUTHENTICATION_ERROR', message, HttpStatus.UNAUTHORIZED, details);
  }
}

export class AuthorizationException extends BaseException {
  constructor(message = 'Insufficient permissions', details?: Record<string, any>) {
    super('AUTHORIZATION_ERROR', message, HttpStatus.FORBIDDEN, details);
  }
}

export class EntityNotFoundException extends BaseException {
  constructor(entity: string, identifier: string | number) {
    super('NOT_FOUND', `${entity} with identifier ${identifier} not found`, HttpStatus.NOT_FOUND, {
      entity,
      identifier,
    });
  }
}

export class ConflictException extends BaseException {
  constructor(message: string, details?: Record<string, any>) {
    super('CONFLICT', message, HttpStatus.CONFLICT, details);
  }
}

export class ExternalServiceException extends BaseException {
  constructor(service: string, message: string, details?: Record<string, any>) {
    super('EXTERNAL_SERVICE_ERROR', `${service}: ${message}`, HttpStatus.BAD_GATEWAY, {
      service,
      ...details,
    });
  }
}

export class InfrastructureException extends BaseException {
  constructor(message: string, details?: Record<string, any>) {
    super('INFRASTRUCTURE_ERROR', message, HttpStatus.SERVICE_UNAVAILABLE, details);
  }
}

export class RateLimitException extends BaseException {
  constructor(retryAfter?: number) {
    super('RATE_LIMIT_EXCEEDED', 'Too many requests', HttpStatus.TOO_MANY_REQUESTS, {
      retryAfter,
    });
  }
}
