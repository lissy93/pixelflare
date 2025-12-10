/**
 * Auth API
 *
 * Authentication endpoints
 */

import { API_BASE_URL, getMockAuthHeader } from '../config';

export interface UserInfo {
  authenticated: boolean;
  owner: string;
  email?: string;
  name?: string;
  image?: string;
  provider?: string;
  geo?: string;
  authMode: 'no-auth' | 'mock' | 'cloudflare-access' | 'authjs';
}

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

export async function getUserInfo(fetch?: typeof globalThis.fetch): Promise<UserInfo | null> {
  const fetchFn = fetch || globalThis.fetch;
  try {
    // Get JWT from cookie
    let authHeader: Record<string, string> = {};
    if (typeof document !== 'undefined') {
      const match = document.cookie.match(/CF_Authorization=([^;]+)/);
      if (match) {
        authHeader = { Authorization: `Bearer ${match[1]}` };
      }
    }

    const response = await fetchFn(`${API_BASE_URL}/v1/me`, {
      credentials: 'include',
      method: 'GET',
      headers: {
        ...getMockAuthHeader(),
        ...authHeader,
      },
    });

    if (!response.ok) {
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch user info:', error);
    return null;
  }
}
