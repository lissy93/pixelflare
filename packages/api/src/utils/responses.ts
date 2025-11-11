/**
 * PixelFlare CDN - Response Helpers
 *
 * Standardized JSON response builders and error mapping.
 */

import { Context } from 'hono';
import { HTTP_STATUS, ERROR_CODES, type ErrorCode, type ErrorResponse } from './constants';

/**
 * Send a standardized error response
 */
export function errorResponse(
  c: Context,
  code: ErrorCode,
  message: string,
  statusCode: number = HTTP_STATUS.BAD_REQUEST,
  details?: Record<string, unknown>
): Response {
  const body: ErrorResponse = {
    code,
    message,
    ...(details && { details }),
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return c.json(body, statusCode as any);
}

/**
 * Send a 400 Bad Request error
 */
export function badRequest(
  c: Context,
  message: string,
  details?: Record<string, unknown>
): Response {
  return errorResponse(c, ERROR_CODES.INVALID_REQUEST, message, HTTP_STATUS.BAD_REQUEST, details);
}

/**
 * Send a 401 Unauthorized error
 */
export function unauthorized(c: Context, message: string = 'Authentication required'): Response {
  return errorResponse(c, ERROR_CODES.UNAUTHORIZED, message, HTTP_STATUS.UNAUTHORIZED);
}

/**
 * Send a 403 Forbidden error
 */
export function forbidden(c: Context, message: string = 'Access denied'): Response {
  return errorResponse(c, ERROR_CODES.FORBIDDEN, message, HTTP_STATUS.FORBIDDEN);
}

/**
 * Send a 404 Not Found error
 */
export function notFound(c: Context, message: string = 'Resource not found'): Response {
  return errorResponse(c, ERROR_CODES.NOT_FOUND, message, HTTP_STATUS.NOT_FOUND);
}

/**
 * Send a 409 Conflict error
 */
export function conflict(c: Context, message: string, details?: Record<string, unknown>): Response {
  return errorResponse(c, ERROR_CODES.CONFLICT, message, HTTP_STATUS.CONFLICT, details);
}

/**
 * Send a 413 Payload Too Large error
 */
export function payloadTooLarge(c: Context, message: string = 'File too large'): Response {
  return errorResponse(c, ERROR_CODES.FILE_TOO_LARGE, message, HTTP_STATUS.PAYLOAD_TOO_LARGE);
}

/**
 * Send a 415 Unsupported Media Type error
 */
export function unsupportedMediaType(c: Context, message: string = 'Invalid file type'): Response {
  return errorResponse(
    c,
    ERROR_CODES.INVALID_FILE_TYPE,
    message,
    HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE
  );
}

/**
 * Send a 429 Too Many Requests error
 */
export function tooManyRequests(c: Context, message: string = 'Rate limit exceeded'): Response {
  return errorResponse(c, ERROR_CODES.RATE_LIMITED, message, HTTP_STATUS.TOO_MANY_REQUESTS);
}

/**
 * Send a 500 Internal Server Error
 */
export function internalError(c: Context, message: string = 'Internal server error'): Response {
  return errorResponse(c, ERROR_CODES.INTERNAL_ERROR, message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
}

/**
 * Parse and validate JSON body
 */
export async function parseJsonBody<T>(c: Context): Promise<T | null> {
  try {
    return await c.req.json<T>();
  } catch {
    return null;
  }
}

/**
 * Validate required fields in an object
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function validateRequired<T extends Record<string, any>>(
  obj: T,
  fields: string[]
): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const field of fields) {
    // eslint-disable-next-line security/detect-object-injection -- Safe: field validation from string array
    if (!(field in obj) || obj[field] === null || obj[field] === undefined || obj[field] === '') {
      missing.push(field);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}
