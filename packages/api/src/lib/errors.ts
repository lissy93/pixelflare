/**
 * Pixelflare CDN - Custom Error Classes
 * Type-safe error hierarchy for consistent error handling across the API
 */

import type { Context } from 'hono';

export interface ErrorDetails {
  [key: string]: unknown;
}

/* Base API error class. All custom errors extend from this */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ErrorDetails;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: ErrorDetails,
    isOperational = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;

    // Maintains proper stack trace for where error was thrown (if supported)
    if ('captureStackTrace' in Error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (Error as any).captureStackTrace(this, this.constructor);
    }

    // Set the prototype explicitly for instanceof checks
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      ...(this.details && { details: this.details }),
    };
  }
}

/* 400 - Validation or bad request error */
export class ValidationError extends ApiError {
  constructor(message: string, details?: ErrorDetails) {
    super(message, 400, 'VALIDATION_ERROR', details);
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

/* 401 - Authentication error */
export class UnauthorizedError extends ApiError {
  constructor(message = 'Authentication required', details?: ErrorDetails) {
    super(message, 401, 'UNAUTHORIZED', details);
    Object.setPrototypeOf(this, UnauthorizedError.prototype);
  }
}

/* 403 - Permission error */
export class ForbiddenError extends ApiError {
  constructor(message = 'Insufficient permissions', details?: ErrorDetails) {
    super(message, 403, 'FORBIDDEN', details);
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

/* 404 - Resource not found */
export class NotFoundError extends ApiError {
  constructor(message = 'Resource not found', details?: ErrorDetails) {
    super(message, 404, 'NOT_FOUND', details);
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

/* 409 - Resource conflict (e.g., duplicate) */
export class ConflictError extends ApiError {
  constructor(message: string, details?: ErrorDetails) {
    super(message, 409, 'CONFLICT', details);
    Object.setPrototypeOf(this, ConflictError.prototype);
  }
}

/* 429 - Rate limit exceeded */
export class RateLimitError extends ApiError {
  constructor(message = 'Rate limit exceeded', details?: ErrorDetails) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED', details);
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

/* 402 - Quota exceeded (usage limit) */
export class QuotaExceededError extends ApiError {
  constructor(message = 'Quota exceeded', details?: ErrorDetails) {
    super(message, 402, 'QUOTA_EXCEEDED', details);
    Object.setPrototypeOf(this, QuotaExceededError.prototype);
  }
}

/* 503 - Service unavailable */
export class ServiceUnavailableError extends ApiError {
  constructor(message = 'Service unavailable', details?: ErrorDetails) {
    super(message, 503, 'SERVICE_UNAVAILABLE', details);
    Object.setPrototypeOf(this, ServiceUnavailableError.prototype);
  }
}

/* 500 - Internal server error */
export class InternalError extends ApiError {
  constructor(
    message = 'An unexpected error occurred',
    details?: ErrorDetails,
    originalError?: Error
  ) {
    super(message, 500, 'INTERNAL_ERROR', details, false);

    // Preserve original error stack if available
    if (originalError?.stack) {
      this.stack = originalError.stack;
    }

    Object.setPrototypeOf(this, InternalError.prototype);
  }
}

/* Helper to check if an error is operational (expected/handled) */
export function isOperationalError(error: Error): boolean {
  if (error instanceof ApiError) {
    return error.isOperational;
  }
  return false;
}

/**
 * Return a 401 response directly (for middleware that runs before the error handler)
 */
export function unauthorized(c: Context, message: string = 'Authentication required'): Response {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return c.json({ code: 'UNAUTHORIZED', message }, 401 as any);
}

/*  Helper to convert any error to an ApiError  */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof Error) {
    return new InternalError('An unexpected error occurred', undefined, error);
  }

  return new InternalError(String(error));
}
