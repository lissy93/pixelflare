/**
 * API Request Helper
 *
 * Internal helper for making API requests with consistent configuration
 */

import { safeFetch } from '$lib/utils/fetch';
import { API_BASE_URL, DEFAULT_TIMEOUT, getMockAuthHeader } from './config';

/**
 * Internal helper for API requests
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { errorContext?: string; timeout?: number; fetch?: typeof fetch } = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const { errorContext, timeout = DEFAULT_TIMEOUT, fetch: customFetch, ...fetchOptions } = options;

  const headers = new Headers(fetchOptions.headers);
  headers.set('Accept', 'application/json');
  if (fetchOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Add mock auth header for local development testing
  const mockAuthHeaders = getMockAuthHeader();
  for (const [key, value] of Object.entries(mockAuthHeaders)) {
    headers.set(key, value);
  }

  const response = await safeFetch<T>(url, {
    ...fetchOptions,
    headers,
    credentials: 'include', // Include cookies for auth
    timeout,
    errorContext: errorContext || `${fetchOptions.method || 'GET'} ${endpoint}`,
    fetch: customFetch,
  });

  return response.data;
}
