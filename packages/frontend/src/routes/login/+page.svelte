<script lang="ts">
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';

  onMount(() => {
    // If already authenticated, redirect to app
    if (authStore.isAuthenticated) {
      window.location.href = '/app';
    }
  });

  function handleSignIn() {
    const callbackUrl = encodeURIComponent('/app');
    window.location.href = `/auth/signin?callbackUrl=${callbackUrl}`;
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-base-200 px-4">
  <div class="card w-full max-w-md bg-base-100 shadow-xl">
    <div class="card-body">
      <div class="text-center mb-6">
        <a href="/" class="inline-block" aria-label="Pixelflare Home">
          <svg class="w-12 h-12 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        </a>
        <h1 class="text-3xl font-bold">Pixelflare</h1>
        <p class="text-base-content/70 mt-2">Sign in to your account</p>
      </div>

      <!-- Authentication -->
      <button class="btn btn-primary w-full" onclick={handleSignIn}> Sign in </button>

      <div class="text-center mt-4">
        <a href="/" class="link link-hover text-sm">← Back to home</a>
      </div>
    </div>
  </div>
</div>
