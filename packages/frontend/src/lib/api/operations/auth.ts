/**
 * Auth API
 *
 * Authentication endpoints
 */

import { API_BASE_URL, getMockAuthHeader } from '../config';

export async function checkAuth(fetch?: typeof globalThis.fetch): Promise<boolean> {
  const fetchFn = fetch || globalThis.fetch;
  try {
    const response = await fetchFn(`${API_BASE_URL}/_auth-check`, {
      credentials: 'include',
      method: 'GET',
      headers: getMockAuthHeader(),
    });
    return response.status === 204;
  } catch {
    return false;
  }
}
