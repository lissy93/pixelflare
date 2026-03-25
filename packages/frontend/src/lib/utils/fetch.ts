import { AppError } from './errors';
import { logger } from './logger';

export interface FetchOptions extends RequestInit {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  errorContext?: string;
  fetch?: typeof fetch;
}

export interface FetchResponse<T> {
  data: T;
  status: number;
  headers: Headers;
}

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

      logger.debug(`${fetchOptions.method || 'GET'} ${url}`, {
        status: response.status,
        attempt: attempt > 1 ? attempt : undefined,
      });

      return { data, status: response.status, headers: response.headers };
    } catch (error) {
      if (error instanceof Response) {
        try {
          lastError = await parseResponseError(error);
        } catch {
          lastError = error;
        }
        const status = error.status;
        if (status >= 400 && status < 500 && status !== 408 && status !== 429) break;
      } else {
        lastError = error;
      }

      if (attempt < maxAttempts) {
        logger.warn(`Request failed, retrying (${attempt}/${maxAttempts})`, { url, attempt });
        await sleep(retryDelay * attempt);
      }
    }
  }

  // All attempts failed — ensure we throw a proper AppError
  if (lastError instanceof AppError) {
    if (!lastError.details) lastError.details = {};
    lastError.details.url = url;
    if (retries > 0) lastError.details.retries = retries;
    throw lastError;
  }

  throw new AppError(errorContext || `${options.method || 'GET'} ${url} failed`, {
    cause: lastError,
    details: { url, ...(retries > 0 ? { retries } : {}) },
  });
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeout: number,
  customFetch?: typeof fetch
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  const fetchFn = customFetch || fetch;

  try {
    const response = await fetchFn(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) throw response;
    return response;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AppError(`Request timeout after ${timeout}ms`, { code: 'TIMEOUT', status: 408 });
    }
    if (error instanceof TypeError) {
      throw new AppError('Network error. Please check your internet connection', {
        code: 'NETWORK_ERROR',
        cause: error,
      });
    }
    throw error;
  }
}

async function parseResponseError(response: Response): Promise<AppError> {
  const contentType = response.headers.get('content-type');

  if (contentType?.includes('application/json')) {
    try {
      const json = await response.json();
      const errorData = json.error || json;
      return new AppError(
        errorData.message || json.message || response.statusText || 'Request failed',
        {
          code: errorData.code || json.code,
          status: response.status,
          details: errorData.details || json.details,
        }
      );
    } catch {
      // Fall through to generic error
    }
  }

  return new AppError(response.statusText || 'Request failed', { status: response.status });
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  if (contentType?.includes('application/json')) {
    try {
      const json = await response.json();

      if (!response.ok && json && typeof json === 'object') {
        const errorData = json.error || json;
        throw new AppError(
          errorData.message || json.message || response.statusText || 'Request failed',
          {
            code: errorData.code || json.code,
            status: response.status,
            details: errorData.details || json.details,
          }
        );
      }

      return json;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to parse JSON response', {
        code: 'PARSE_ERROR',
        status: response.status,
        cause: error,
      });
    }
  }

  if (contentType?.includes('text/')) {
    return (await response.text()) as T;
  }

  return (await response.blob()) as T;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
