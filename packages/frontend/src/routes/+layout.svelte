<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { accessibilityStore } from '$lib/stores/accessibility.svelte';
  import { settingsStore } from '$lib/stores/settings.svelte';
  import { initializeLanguage, t, m } from '$lib/utils/language';
  import { recoverPendingUploads } from '$lib/utils/pendingUploads';
  import { Toaster } from '$lib/components/ui/Toast';

  const { children } = $props();

  onMount(() => {
    // Initialize translations for user's language
    initializeLanguage();
    // Check auth status (no redirect on public pages)
    authStore.check(false);
    // Initialize accessibility settings
    accessibilityStore.init();
    // Load user settings from API (non-blocking, background)
    settingsStore.load();

    // Recover pending uploads (fire-and-forget, non-blocking)
    // This will attempt to complete any uploads that succeeded but didn't call /complete
    recoverPendingUploads().catch((err) => {
      console.error('[Layout] Failed to recover pending uploads', err);
    });
  });
</script>

<svelte:head>
  <title>{t(m.layout_siteTitle)}</title>
  <meta name="description" content="Self-hosted image CDN on Cloudflare" />
</svelte:head>

<div class="h-full">
  {@render children()}
</div>

<!-- Global toast container -->
<Toaster />
