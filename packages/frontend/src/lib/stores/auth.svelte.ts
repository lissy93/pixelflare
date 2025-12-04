/**
 * Auth Store - Authentication state management
 */

import { checkAuth } from '$lib/api/client';
import { getMockAuthHeader } from '$lib/api/config';
import { clearAllSettings } from '$lib/utils/userSettings';

interface MockUser {
  owner: string;
  email: string;
}

function createAuthStore() {
  let isAuthenticated = $state(false);
  let isChecking = $state(true);
  let mockUser = $state<MockUser | null>(null);

  // Check for mock user configuration
  function updateMockUser() {
    const mockAuthHeaders = getMockAuthHeader();
    const mockAuthHeader = mockAuthHeaders['X-Mock-Auth'];
    if (mockAuthHeader) {
      try {
        mockUser = JSON.parse(mockAuthHeader);
      } catch {
        mockUser = null;
      }
    } else {
      mockUser = null;
    }
  }

  /**
   * Check auth status and optionally redirect if not authenticated
   * @param redirectOnFailure - If true, redirects to trigger Cloudflare Access re-auth
   */
  async function check(redirectOnFailure = false) {
    isChecking = true;
    updateMockUser();
    try {
      isAuthenticated = await checkAuth();
      if (!isAuthenticated && redirectOnFailure && typeof window !== 'undefined') {
        // Clear any stale service worker cache and redirect to trigger Access re-auth
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
        // Redirect to the same page - Cloudflare Access will intercept and show login
        window.location.reload();
      }
    } catch {
      isAuthenticated = false;
      if (redirectOnFailure && typeof window !== 'undefined') {
        window.location.reload();
      }
    } finally {
      isChecking = false;
    }
  }

  function setMockUser(owner: string, email?: string) {
    const user = { owner, email: email || `${owner}@mock.local` };
    localStorage.setItem('mockAuth', JSON.stringify(user));
    mockUser = user;
  }

  function clearMockUser() {
    localStorage.removeItem('mockAuth');
    mockUser = null;
  }

  return {
    get isAuthenticated() {
      return isAuthenticated;
    },
    get isChecking() {
      return isChecking;
    },
    get mockUser() {
      return mockUser;
    },
    check,
    setMockUser,
    clearMockUser,
    login() {
      // Redirect to Cloudflare Access login
      window.location.href = '/app';
    },
    logout() {
      // Cloudflare Access logout
      isAuthenticated = false;
      clearMockUser();
      clearAllSettings();
    },
  };
}

export const authStore = createAuthStore();
