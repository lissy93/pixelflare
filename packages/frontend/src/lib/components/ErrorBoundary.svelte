<script lang="ts">
  /**
   * ErrorBoundary Component
   *
   * Gracefully handles errors in page data loading.
   * Shows user-friendly error message instead of crashing the page.
   */
  import { t, m } from '$lib/utils/language';

  const { error, children } = $props();
</script>

{#if error}
  <div class="alert alert-warning max-w-2xl mx-auto mt-8">
    <svg
      class="w-6 h-6 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
    <div>
      <p class="font-semibold">{t(m.common_error)}</p>
      <p class="text-sm opacity-80">Unable to load content. Please try refreshing the page.</p>
    </div>
    <button class="btn btn-sm btn-outline" onclick={() => window.location.reload()}>
      {t(m.common_refresh)}
    </button>
  </div>
{:else}
  {@render children()}
{/if}
