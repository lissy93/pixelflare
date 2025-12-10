/**
 * Auth Store - Authentication state management
 * Supports Cloudflare Access, Auth.js, and mock authentication
 */

import { checkAuth, getUserInfo, type UserInfo } from '$lib/api/client';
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
  let userInfo = $state<UserInfo | null>(null);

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
   * @param redirectOnFailure - If true, redirects to login (Auth.js) or triggers Cloudflare Access re-auth
   */
  async function check(redirectOnFailure = false) {
    isChecking = true;
    updateMockUser();
    try {
      isAuthenticated = await checkAuth();

      if (isAuthenticated) {
        // Fetch user info to determine auth mode
        userInfo = await getUserInfo();
      } else {
        userInfo = null;
      }

      if (!isAuthenticated && redirectOnFailure && typeof window !== 'undefined') {
        // Avoid redirect loop - don't redirect if already on login page
        if (window.location.pathname === '/login') {
          return;
        }

        // For Auth.js mode, redirect to login page
        // For Cloudflare Access, redirect will be intercepted by Access
        window.location.href = '/login';
      }
    } catch {
      isAuthenticated = false;
      userInfo = null;
      if (redirectOnFailure && typeof window !== 'undefined') {
        // Avoid redirect loop
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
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
    get userInfo() {
      return userInfo;
    },
    check,
    setMockUser,
    clearMockUser,
    login() {
      // Check auth mode and redirect appropriately
      if (userInfo?.authMode === 'authjs') {
        window.location.href = '/login';
      } else {
        // Redirect to Cloudflare Access login
        window.location.href = '/app';
      }
    },
    async logout() {
      try {
        // Check auth mode before clearing state
        const authMode = userInfo?.authMode;

        // Clear local state
        isAuthenticated = false;
        userInfo = null;
        clearMockUser();
        clearAllSettings();

        // Redirect to appropriate logout endpoint based on auth mode
        if (typeof window !== 'undefined') {
          if (authMode === 'authjs') {
            // Auth.js logout - POST to /auth/signout to properly clear session
            // Create a form and submit it to trigger Auth.js signout
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = '/auth/signout';

            // Add CSRF token from cookie if exists
            const csrfToken = document.cookie
              .split('; ')
              .find(
                (row) =>
                  row.startsWith('authjs.csrf-token=') ||
                  row.startsWith('__Host-authjs.csrf-token=')
              )
              ?.split('=')[1];

            if (csrfToken) {
              const input = document.createElement('input');
              input.type = 'hidden';
              input.name = 'csrfToken';
              input.value = csrfToken.split('|')[0]; // CSRF token is in format: token|hash
              form.appendChild(input);
            }

            // Add callbackUrl to redirect to homepage after logout
            const callbackInput = document.createElement('input');
            callbackInput.type = 'hidden';
            callbackInput.name = 'callbackUrl';
            callbackInput.value = '/';
            form.appendChild(callbackInput);

            document.body.appendChild(form);
            form.submit();
          } else {
            // For Cloudflare Access, logout is handled by clearing the session
            window.location.href = '/';
          }
        }
      } catch (error) {
        console.error('Logout failed:', error);
        // Clear local state anyway
        isAuthenticated = false;
        userInfo = null;
        clearMockUser();
        clearAllSettings();
        if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      }
    },
  };
}

export const authStore = createAuthStore();
