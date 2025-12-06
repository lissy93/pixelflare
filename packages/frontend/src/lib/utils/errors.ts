/**
 * Robust error handling utilities
 *
 * Provides type-safe error handling with proper logging integration.
 * Designed to never throw errors itself.
 */

import { logger } from './logger';
import { dev } from '$app/environment';

export interface AppError {
  message: string;
  code?: string;
  status?: number;
  details?: Record<string, unknown>;
  cause?: Error;
}

/**
 * Safely converts any value to an AppError
 * This function is designed to never throw
 */
export function toAppError(error: unknown, defaultMessage = 'An error occurred'): AppError {
  try {
    // Already an AppError
    if (isAppError(error)) {
      return error;
    }

    // Standard Error object
    if (error instanceof Error) {
      return {
        message: error.message || defaultMessage,
        cause: error,
      };
    }

    // API error-like object
    if (isErrorLike(error)) {
      return {
        message: error.message || defaultMessage,
        code: error.code,
        status: error.status,
        details: error.details,
      };
    }

    // String error
    if (typeof error === 'string' && error.length > 0) {
      return { message: error };
    }

    // Fallback for unknown error types
    return {
      message: defaultMessage,
      details: { originalError: safeStringify(error) },
    };
  } catch {
    // Last resort if even error conversion fails
    return { message: defaultMessage };
  }
}

/**
 * Type guard for AppError
 */
function isAppError(value: unknown): value is AppError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as AppError).message === 'string'
  );
}

/**
 * Type guard for error-like objects
 */
function isErrorLike(value: unknown): value is {
  message?: string;
  code?: string;
  status?: number;
  details?: Record<string, unknown>;
} {
  return typeof value === 'object' && value !== null && ('message' in value || 'code' in value);
}

/**
 * Safely stringify any value without throwing
 */
function safeStringify(value: unknown): string {
  try {
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return JSON.stringify(value, null, 2);
  } catch {
    return '[Unable to stringify]';
  }
}

/**
 * Handle error with logging and optional user message
 */
export function handleError(
  error: unknown,
  context?: {
    operation?: string;
    component?: string;
    url?: string;
    [key: string]: unknown;
  }
): AppError {
  try {
    const appError = toAppError(error);

    // Build context
    const logContext = context ? { ...context } : {};
    if (appError.code) logContext.code = appError.code;
    if (appError.status) logContext.status = appError.status;
    if (appError.details) logContext.details = appError.details;

    // Build contextual error message
    let logMessage = appError.message;
    if (context?.operation) {
      // Use operation to create more contextual message
      logMessage = `${context.operation} failed: ${appError.message}`;
    }

    // Log the error
    logger.error(
      logMessage,
      appError.cause || error,
      Object.keys(logContext).length > 0 ? logContext : undefined
    );

    return appError;
  } catch (err) {
    // If error handling itself fails, log with minimal context
    try {
      logger.error('Error in error handler', err);
    } catch {
      // Absolute fallback - console.error without any processing
      console.error('Critical: Error handler failed', err);
    }
    return { message: 'An unexpected error occurred' };
  }
}

/**
 * Wrap an async function with error handling
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options?: {
    operation?: string;
    onError?: (error: AppError) => void;
  }
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      const appError = handleError(error, { operation: options?.operation });
      if (options?.onError) {
        try {
          options.onError(appError);
        } catch (err) {
          logger.error('Error in error handler callback', err);
        }
      }
      throw appError;
    }
  }) as T;
}

/**
 * Get user-friendly error message (safe for display)
 */
export function getUserMessage(error: unknown): string {
  try {
    const appError = toAppError(error);

    // In development, show full message
    if (dev) {
      return appError.message;
    }

    // In production, sanitize sensitive info
    if (appError.status === 401 || appError.code === 'UNAUTHORIZED') {
      return 'You need to be logged in to perform this action';
    }
    if (appError.status === 403 || appError.code === 'FORBIDDEN') {
      return 'You do not have permission to perform this action';
    }
    if (appError.status === 404 || appError.code === 'NOT_FOUND') {
      return 'The requested resource was not found';
    }
    if (appError.status === 429 || appError.code === 'RATE_LIMITED') {
      return 'Too many requests. Please try again later';
    }
    if (appError.status && appError.status === 503) {
      return 'Service unavailable. This feature may not yet be configured on this instance.';
    }
    if (appError.status && appError.status >= 500) {
      return 'A server error occurred. Please try again later';
    }

    // Return the message if it looks safe
    if (appError.message && !appError.message.toLowerCase().includes('stack')) {
      return appError.message;
    }
    return 'An error occurred. Please try again';
  } catch {
    return 'An error occurred when throwing the error. That is awkward.';
  }
}

/**
 * Assert that a condition is true, throw AppError if not
 */
export function assert(condition: unknown, message: string, code?: string): asserts condition {
  if (!condition) {
    const error: AppError = { message, code };
    throw error;
  }
}
