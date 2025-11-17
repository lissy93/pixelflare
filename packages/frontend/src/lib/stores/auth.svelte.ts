/**
 * Auth Store - Authentication state management
 */

import { checkAuth } from '$lib/api/client';
import { getMockAuthHeader } from '$lib/api/config';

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

  async function check() {
    isChecking = true;
    updateMockUser();
    try {
      isAuthenticated = await checkAuth();
    } catch {
      isAuthenticated = false;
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
    },
  };
}

export const authStore = createAuthStore();
