/**
 * Auth API
 *
 * Authentication endpoints
 */

import { safeFetch } from '$lib/utils/fetch';

export async function checkAuth(fetch?: typeof globalThis.fetch): Promise<boolean> {
  try {
    await safeFetch('/app/_auth-check', {
      credentials: 'include',
      errorContext: 'Auth check',
      fetch,
    });
    return true;
  } catch {
    return false;
  }
}
