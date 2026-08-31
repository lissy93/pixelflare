<script lang="ts">
  import { goto } from '$app/navigation';
  import { authStore } from '$lib/stores/auth.svelte';
  import { handleError } from '$lib/utils/errors';
  import { Home, LogOut, CircleArrowRight } from '@lucide/svelte';
  import type { UserInfo } from '$lib/api/client';

  interface Props {
    userInfo: UserInfo;
    callbackUrl?: string;
  }

  const { userInfo, callbackUrl = '/app' }: Props = $props();

  let loggingOut = $state(false);

  const isAuthConfigured = $derived(
    userInfo.authMode === 'cloudflare-access' || userInfo.authMode === 'authjs'
  );

  async function handleLogout() {
    loggingOut = true;
    try {
      await authStore.logout();
      // authStore.logout() redirects to home, but if we reach here, something went wrong
    } catch (error) {
      handleError(error, {
        operation: 'logout',
        component: 'LoginPageButtons',
        toast: 'Logout failed',
      });
      loggingOut = false;
    }
  }

  function handleContinue() {
    goto(callbackUrl);
  }

  function handleGoHome() {
    goto('/');
  }
</script>

<div class="flex flex-col justify-center items-center mt-4 gap-2 w-full">
  <button
    class="btn btn-soft w-full"
    onclick={isAuthConfigured ? handleLogout : handleGoHome}
    disabled={loggingOut}
  >
    {#if loggingOut}
      <span class="loading loading-spinner loading-sm"></span>
    {:else if isAuthConfigured}
      <LogOut class="size-4" />
    {:else}
      <Home class="size-4" />
    {/if}
    {isAuthConfigured ? 'Log Out' : 'Back to Home'}
  </button>

  <button class="btn btn-primary w-full" onclick={handleContinue}>
    <CircleArrowRight class="size-4" />
    {callbackUrl === '/app' ? 'Continue to Dashboard' : 'Continue'}
  </button>
</div>
