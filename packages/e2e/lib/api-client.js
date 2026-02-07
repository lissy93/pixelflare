/**
 * HTTP client for PixelFlare API with retry logic and auth.
 */

import config from './config.js';
import { retry, isRetryableError } from './retry.js';
import { debug } from './logger.js';

/**
 * Creates an HTTP error with status code.
 */
class HttpError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body;
    this.name = 'HttpError';
  }
}

/**
 * Makes an HTTP request with retry logic.
 */
async function request(method, path, options = {}) {
  const { body, headers = {}, isUpload = false, returnBuffer = false, skipAuth = false } = options;

  if (!path) {
    throw new Error('Request path is required');
  }

  const url = path.startsWith('http') ? path : `${config.apiUrl}${path}`;

  const fetchOptions = {
    method,
    headers: {
      ...headers,
      'Referer': config.referrerHeader,
    },
  };

  // Add auth header for API requests (not for CDN image serving)
  // Note: Upload URLs need auth even though they have a token query param
  const isCdnServing = path.startsWith('http') && !path.includes('/api/');

  if (!skipAuth && !isCdnServing && config.apiToken) {
    fetchOptions.headers['Authorization'] = `Bearer ${config.apiToken}`;
  }

  // Add body if provided
  if (body !== undefined) {
    if (body instanceof Buffer || body instanceof Uint8Array) {
      fetchOptions.body = body;
    } else {
      fetchOptions.headers['Content-Type'] = 'application/json';
      fetchOptions.body = JSON.stringify(body);
    }
  }

  debug(`${method} ${url}`);

  const response = await retry(
    async () => {
      const res = await fetch(url, fetchOptions);

      // For successful responses, return the response
      if (res.ok) {
        return res;
      }

      // For error responses, try to parse error body
      let errorBody;
      let errorMessage;
      try {
        errorBody = await res.json();
        // Extract just the message - handle all possible structures
        if (typeof errorBody.message === 'string') {
          errorMessage = errorBody.message;
        } else if (typeof errorBody.message === 'object' && errorBody.message !== null) {
          // Message field is an object, try to get its message property
          errorMessage = errorBody.message.message || JSON.stringify(errorBody.message);
        } else if (typeof errorBody.error === 'string') {
          errorMessage = errorBody.error;
        } else if (typeof errorBody.error === 'object' && errorBody.error !== null) {
          // Error field is an object, try to get its message
          errorMessage = errorBody.error.message || JSON.stringify(errorBody.error);
        } else {
          errorMessage = JSON.stringify(errorBody);
        }
      } catch {
        try {
          errorBody = await res.text();
          errorMessage = errorBody;
        } catch {
          errorMessage = res.statusText;
        }
      }

      const error = new HttpError(
        `HTTP ${res.status}: ${errorMessage}`,
        res.status,
        errorBody
      );

      throw error;
    },
    {
      shouldRetry: isRetryableError,
      operation: `${method} ${path}`,
    }
  );

  // Return buffer for image responses
  if (returnBuffer) {
    const buffer = await response.arrayBuffer();
    return {
      buffer: Buffer.from(buffer),
      headers: Object.fromEntries(response.headers.entries()),
      status: response.status,
    };
  }

  // Return empty object for 204 No Content
  if (response.status === 204) {
    return {};
  }

  // Parse JSON response
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await response.json();
  }

  // Return text for non-JSON responses
  return await response.text();
}

/**
 * Makes a GET request.
 */
export async function get(path, options = {}) {
  return request('GET', path, options);
}

/**
 * Makes a POST request.
 */
export async function post(path, body, options = {}) {
  return request('POST', path, { ...options, body });
}

/**
 * Makes a PATCH request.
 */
export async function patch(path, body, options = {}) {
  return request('PATCH', path, { ...options, body });
}

/**
 * Makes a DELETE request.
 */
export async function del(path, options = {}) {
  return request('DELETE', path, options);
}

/**
 * Makes a PUT request (for file uploads).
 */
export async function put(path, body, options = {}) {
  return request('PUT', path, { ...options, body, isUpload: true });
}

/**
 * Fetches an image from CDN and returns buffer with headers.
 */
export async function fetchImage(url) {
  return get(url, { returnBuffer: true });
}

/**
 * Makes a GET request without authentication (for public endpoints).
 */
export async function getPublic(path, options = {}) {
  return get(path, { ...options, skipAuth: true });
}
