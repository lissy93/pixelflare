/**
 * Auth Store - Authentication state management
 * Supports Cloudflare Access, Auth.js, and mock authentication
 */

import { checkAuth, getUserInfo, type UserInfo, API_BASE_URL } from '$lib/api/client';
import { getMockAuthHeader } from '$lib/api/config';
import { clearAllSettings } from '$lib/utils/userSettings';
import toast from '$lib/components/ui/Toast';
import { handleError, handleWarn } from '$lib/utils/errors';

interface MockUser {
  owner: string;
  email: string;
}

// Constants
const REDIRECT_DELAY_MS = 500;

/**
 * Delete a cookie with all possible domain/path combinations
 */
function deleteCookie(name: string, domain: string) {
  const baseExpiry = 'expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/';

  if (name.startsWith('__Host-')) {
    // __Host- prefix requires secure flag and no domain
    document.cookie = `${name}=; ${baseExpiry}; secure;`;
  } else if (name.startsWith('__Secure-')) {
    // __Secure- prefix requires secure flag
    document.cookie = `${name}=; ${baseExpiry}; secure;`;
    document.cookie = `${name}=; ${baseExpiry}; domain=${domain}; secure;`;
    document.cookie = `${name}=; ${baseExpiry}; domain=.${domain}; secure;`;
  } else {
    // Regular cookies - try all combinations
    document.cookie = `${name}=; ${baseExpiry};`;
    document.cookie = `${name}=; ${baseExpiry}; domain=${domain};`;
    document.cookie = `${name}=; ${baseExpiry}; domain=.${domain};`;
    document.cookie = `${name}=; ${baseExpiry}; secure;`;
    document.cookie = `${name}=; ${baseExpiry}; domain=${domain}; secure;`;
    document.cookie = `${name}=; ${baseExpiry}; domain=.${domain}; secure;`;
  }
}

/**
 * Clear authentication cookies (fallback for non-Auth.js modes)
 */
function clearAuthCookies() {
  if (typeof document === 'undefined') return;

  const cookiesToDelete = [
    'authjs.session-token',
    '__Secure-authjs.session-token',
    '__Host-authjs.session-token',
    'authjs.csrf-token',
    '__Host-authjs.csrf-token',
    'authjs.callback-url',
    '__Secure-authjs.callback-url',
    'CF_Authorization',
    'CF_AppSession',
  ];

  const domain = window.location.hostname;
  cookiesToDelete.forEach((cookieName) => deleteCookie(cookieName, domain));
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
      } catch (error) {
        handleWarn(error, { operation: 'parse mock auth header', component: 'authStore' });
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
      if (typeof window === 'undefined') return;

      toast.success('Logged out, redirecting...');

      const authMode = userInfo?.authMode;

      // Clear local state
      isAuthenticated = false;
      userInfo = null;
      clearMockUser();
      clearAllSettings();

      try {
        if (authMode === 'authjs') {
          // Fetch fresh CSRF token and call Auth.js signout endpoint
          const csrfResponse = await fetch(`${API_BASE_URL}/auth/csrf`, {
            credentials: 'include',
          });

          if (!csrfResponse.ok) {
            throw new Error('Failed to fetch CSRF token');
          }

          const { csrfToken } = await csrfResponse.json();

          if (!csrfToken) {
            throw new Error('No CSRF token returned');
          }

          const signoutResponse = await fetch(`${API_BASE_URL}/auth/signout`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
              csrfToken,
              json: 'true',
            }).toString(),
            credentials: 'include',
          });

          if (!signoutResponse.ok) {
            throw new Error(`Signout failed: ${signoutResponse.status}`);
          }

          setTimeout(() => {
            window.location.href = '/';
          }, REDIRECT_DELAY_MS);
        } else {
          // For Cloudflare Access or mock auth modes
          clearAuthCookies();
          setTimeout(() => {
            window.location.href = '/';
          }, REDIRECT_DELAY_MS);
        }
      } catch (error) {
        handleError(error, { operation: 'Logout', component: 'authStore' });
        clearAuthCookies();
        window.location.href = '/';
      }
    },
  };
}

export const authStore = createAuthStore();
