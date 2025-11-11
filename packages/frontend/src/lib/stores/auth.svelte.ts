/**
 * Auth Store - Authentication state management
 */

import { checkAuth } from '$lib/api/client';

function createAuthStore() {
  let isAuthenticated = $state(false);
  let isChecking = $state(true);

  async function check() {
    isChecking = true;
    try {
      isAuthenticated = await checkAuth();
    } catch {
      isAuthenticated = false;
    } finally {
      isChecking = false;
    }
  }

  return {
    get isAuthenticated() {
      return isAuthenticated;
    },
    get isChecking() {
      return isChecking;
    },
    check,
    login() {
      // Redirect to Cloudflare Access login
      window.location.href = '/app';
    },
    logout() {
      // Cloudflare Access logout
      isAuthenticated = false;
    },
  };
}

export const authStore = createAuthStore();
