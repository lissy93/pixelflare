<script lang="ts">
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { API_BASE_URL } from '$lib/api/client';
  import { t, m } from '$lib/utils/language';

  let csrfToken = $state<string>('');

  onMount(async () => {
    if (authStore.isAuthenticated) {
      window.location.href = '/app';
      return;
    }

    // Fetch CSRF token for signin form
    try {
      const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        csrfToken = data.csrfToken || '';
      }
    } catch {
      // Ignore errors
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
            src="/favicon.png"
            alt={t(m.login_pixelflareLogo)}
            class="rounded-full w-16 h-16 mx-auto"
          />
        </a>
        <h1 class="text-3xl font-bold">Pixelflare</h1>
        <p class="text-base-content/70 mt-2">{t(m.login_signInAccount)}</p>
      </div>

      <!-- Authentication -->
      <form method="POST" action={`${API_BASE_URL}/auth/signin/github`}>
        <input type="hidden" name="csrfToken" value={csrfToken} />
        <button type="submit" class="btn btn-primary w-full" disabled={!csrfToken}>
          Sign in with GitHub
        </button>
      </form>
      <div class="text-center">
        <a href="/" class="btn btn-ghost w-full text-sm">{t(m.login_backToHome)}</a>
      </div>
    </div>
  </div>
</div>
