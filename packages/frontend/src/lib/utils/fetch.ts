/**
 * Safe fetch wrapper with error handling
 *
 * Provides type-safe HTTP requests with automatic error handling,
 * retry logic, and proper logging.
 */

import { toAppError, type AppError } from './errors';
import { logger } from './logger';

export interface FetchOptions extends RequestInit {
  /** Request timeout in ms (default: 30000) */
  timeout?: number;
  /** Retry failed requests (default: 0) */
  retries?: number;
  /** Delay between retries in ms (default: 1000) */
  retryDelay?: number;
  /** Custom error message prefix */
  errorContext?: string;
  /** Custom fetch function (SvelteKit's fetch for SSR/hydration) */
  fetch?: typeof fetch;
}

export interface FetchResponse<T> {
  data: T;
  status: number;
  headers: Headers;
}

/**
 * Enhanced fetch with error handling, timeout, and retries
 */
export async function safeFetch<T = unknown>(
  url: string,
  options: FetchOptions = {}
): Promise<FetchResponse<T>> {
  const {
    timeout = 30000,
    retries = 0,
    retryDelay = 1000,
    errorContext,
    fetch: customFetch,
    ...fetchOptions
  } = options;

  let lastError: unknown;
  const maxAttempts = retries + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetchWithTimeout(url, fetchOptions, timeout, customFetch);
      const data = await parseResponse<T>(response);

      // Log successful requests in debug mode
      logger.debug(`${fetchOptions.method || 'GET'} ${url}`, {
        status: response.status,
        attempt: attempt > 1 ? attempt : undefined,
      });

      return {
        data,
        status: response.status,
        headers: response.headers,
      };
    } catch (error) {
      // If it's a Response object, parse it to get the error details
      if (error instanceof Response) {
        try {
          lastError = await parseResponseError(error);
        } catch {
          lastError = error;
        }

        const status = error.status;
        // Don't retry on client errors (4xx) except 408 and 429
        if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
          break;
        }
      } else {
        lastError = error;
      }

      // Wait before retry (except on last attempt)
      if (attempt < maxAttempts) {
        logger.warn(`Request failed, retrying (${attempt}/${maxAttempts})`, {
          url,
          attempt,
        });
        await sleep(retryDelay * attempt); // Exponential backoff
      }
    }
  }

  // All attempts failed - if already an AppError, preserve it; otherwise convert
  const appError = isAppError(lastError)
    ? lastError
    : toAppError(lastError, errorContext || `${options.method || 'GET'} ${url}`);

  // Add additional context
  if (!appError.details) {
    appError.details = {};
  }
  appError.details.url = url;
  if (retries > 0) {
    appError.details.retries = retries;
  }

  throw appError;
}

/**
 * Fetch with timeout
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number,
  customFetch?: typeof fetch
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  // Use custom fetch if provided (SvelteKit's fetch), otherwise use global fetch
  const fetchFn = customFetch || fetch;

  try {
    const response = await fetchFn(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // Throw response object for non-2xx status (will be caught and processed)
    if (!response.ok) {
      throw response;
    }

    return response;
  } catch (error) {
    clearTimeout(timeoutId);

    // Timeout error
    if (error instanceof DOMException && error.name === 'AbortError') {
      const timeoutError: AppError = {
        message: `Request timeout after ${timeout}ms`,
        code: 'TIMEOUT',
        status: 408,
      };
      throw timeoutError;
    }

    // Network error
    if (error instanceof TypeError) {
      const networkError: AppError = {
        message: 'Network error. Please check your internet connection',
        code: 'NETWORK_ERROR',
        cause: error,
      };
      throw networkError;
    }

    throw error;
  }
}

/**
 * Parse error response to AppError
 */
async function parseResponseError(response: Response): Promise<AppError> {
  const contentType = response.headers.get('content-type');

  // Try to parse JSON error
  if (contentType?.includes('application/json')) {
    try {
      const json = await response.json();

      // Handle API error format: { success: false, error: { message, code } }
      const errorData = json.error || json;

      return {
        message: errorData.message || json.message || response.statusText || 'Request failed',
        code: errorData.code || json.code,
        status: response.status,
        details: errorData.details || json.details,
      };
    } catch {
      // Fall through to generic error
    }
  }

  // Generic HTTP error
  return {
    message: response.statusText || 'Request failed',
    status: response.status,
  };
}

/**
 * Parse response body with error handling
 */
async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');

  // No content
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  // JSON response
  if (contentType?.includes('application/json')) {
    try {
      const json = await response.json();

      // API error format
      if (!response.ok && json && typeof json === 'object') {
        // Handle API error format: { success: false, error: { message, code } }
        const errorData = json.error || json;

        const apiError: AppError = {
          message: errorData.message || json.message || response.statusText || 'Request failed',
          code: errorData.code || json.code,
          status: response.status,
          details: errorData.details || json.details,
        };
        throw apiError;
      }

      return json;
    } catch (error) {
      if (isAppError(error)) throw error;

      const parseError: AppError = {
        message: 'Failed to parse JSON response',
        code: 'PARSE_ERROR',
        status: response.status,
        cause: error instanceof Error ? error : undefined,
      };
      throw parseError;
    }
  }

  // Text response
  if (contentType?.includes('text/')) {
    const text = await response.text();
    return text as T;
  }

  // Binary/other response
  return (await response.blob()) as T;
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
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * JSON request helper
 */
export async function fetchJSON<T = unknown>(
  url: string,
  options: FetchOptions & { body?: unknown } = {}
): Promise<T> {
  const { body, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);
  if (body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await safeFetch<T>(url, {
    ...fetchOptions,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  return response.data;
}
