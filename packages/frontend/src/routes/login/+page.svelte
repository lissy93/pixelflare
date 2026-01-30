<script lang="ts">
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { API_BASE_URL } from '$lib/api/client';
  import { t, m } from '$lib/utils/language';
  import { handleError, getUserMessage } from '$lib/utils/errors';
  import { XCircle, AlertTriangle } from 'lucide-svelte';

  let csrfToken = $state<string>('');
  let errorMessage = $state<string>('');
  let isLoading = $state<string>('');
  let enabledProviderIds = $state<Set<string>>(new Set());

  // All possible providers with their UI configuration
  const allProviders = [
    {
      id: 'github',
      name: 'GitHub',
      icon: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-5 h-5"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>`,
    },
    {
      id: 'google',
      name: 'Google',
      icon: `<svg viewBox="0 0 24 24" class="w-5 h-5"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>`,
    },
    {
      id: 'microsoft',
      authJsId: 'azure-ad', // Auth.js uses 'azure-ad' internally
      name: 'Microsoft',
      icon: `<svg viewBox="0 0 24 24" class="w-5 h-5"><path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#00a4ef" d="M13 1h10v10H13z"/><path fill="#7fba00" d="M1 13h10v10H1z"/><path fill="#ffb900" d="M13 13h10v10H13z"/></svg>`,
    },
  ];

  // Filter to only show enabled providers
  const providers = $derived(
    allProviders.filter((p) => enabledProviderIds.has(p.authJsId || p.id))
  );

  // Constants
  const getFormId = (providerId: string) => `oauth-form-${providerId}`;

  async function handleSignIn(providerId: string) {
    try {
      isLoading = providerId;
      errorMessage = '';
      const form = document.getElementById(getFormId(providerId)) as HTMLFormElement;
      if (form) {
        form.submit();
      }
    } catch (err) {
      const error = handleError(err, { operation: 'initiate sign in' });
      errorMessage = getUserMessage(error);
      isLoading = '';
    }
  }

  onMount(async () => {
    if (authStore.isAuthenticated) {
      window.location.href = '/app';
      return;
    }

    try {
      // Fetch providers and CSRF token in parallel for better performance
      const [providersResponse, csrfResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/auth/providers`, { credentials: 'include' }),
        fetch(`${API_BASE_URL}/auth/csrf`, { credentials: 'include' }),
      ]);

      // Handle providers response
      if (providersResponse.ok) {
        try {
          const providersData = await providersResponse.json();
          // providersData is an object with provider IDs as keys
          enabledProviderIds = new Set(Object.keys(providersData));
        } catch (err) {
          handleError(err, { operation: 'parse providers data', component: 'login' });
          errorMessage = 'Failed to load authentication providers. Please refresh the page.';
          return;
        }
      } else {
        handleError(new Error(`Providers endpoint returned ${providersResponse.status}`), {
          operation: 'fetch OAuth providers',
          component: 'login',
        });
        errorMessage = 'Failed to load authentication providers. Please refresh the page.';
        return;
      }

      // Handle CSRF token response
      if (csrfResponse.ok) {
        try {
          const data = await csrfResponse.json();
          csrfToken = data.csrfToken || '';
          if (!csrfToken) {
            handleError(new Error('CSRF token is empty'), {
              operation: 'fetch CSRF token',
              component: 'login',
            });
            errorMessage = 'Failed to initialize authentication. Please refresh the page.';
          }
        } catch (err) {
          handleError(err, { operation: 'parse CSRF response', component: 'login' });
          errorMessage = 'Failed to initialize authentication. Please refresh the page.';
        }
      } else {
        handleError(new Error(`CSRF endpoint returned ${csrfResponse.status}`), {
          operation: 'fetch CSRF token',
          component: 'login',
        });
        errorMessage = 'Failed to initialize authentication. Please refresh the page.';
      }
    } catch (err) {
      const error = handleError(err, {
        operation: 'fetch authentication configuration',
        component: 'login',
      });
      errorMessage = getUserMessage(error);
    }
  });
</script>

<div class="min-h-screen flex items-center justify-center bg-base-200 px-4">
  <div class="card w-full max-w-md bg-base-100 shadow-xl">
    <div class="card-body">
      <!-- Top part -->
      <div class="text-center mb-6">
        <a href="/" class="inline-block" aria-label={t(m.login_pixelflareHome)}>
          <img
            src="/icons/icon-192x192.png"
            alt={t(m.login_pixelflareLogo)}
            class="rounded-full w-16 h-16 mx-auto"
          />
        </a>
        <h1 class="text-3xl font-bold">Pixelflare</h1>
        <p class="text-base-content/70 mt-2">{t(m.login_signInAccount)}</p>
      </div>

      <!-- Error Message -->
      {#if errorMessage}
        <div class="alert alert-error mb-4">
          <XCircle class="h-6 w-6 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      {/if}

      <!-- Authentication -->
      {#if providers.length > 0}
        <div class="space-y-3">
          {#each providers as provider}
            {@const authJsId = provider.authJsId || provider.id}
            <form
              id={getFormId(provider.id)}
              method="POST"
              action={`${API_BASE_URL}/auth/signin/${authJsId}`}
            >
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <button
                type="button"
                onclick={() => handleSignIn(provider.id)}
                class="btn btn-outline w-full gap-2 hover:btn-primary"
                disabled={!csrfToken || isLoading !== ''}
              >
                {#if isLoading === provider.id}
                  <span class="loading loading-spinner loading-sm"></span>
                {:else}
                  {@html provider.icon}
                {/if}
                <span>Sign in with {provider.name}</span>
              </button>
            </form>
          {/each}
        </div>
      {:else}
        <div class="alert alert-warning">
          <AlertTriangle class="h-6 w-6 shrink-0" />
          <span>No authentication providers configured. Please contact your administrator.</span>
        </div>
      {/if}

      <div class="divider text-xs text-base-content/50">OR</div>

      <div class="text-center">
        <a href="/" class="btn btn-ghost w-full text-sm">{t(m.login_backToHome)}</a>
      </div>
    </div>
  </div>
</div>
