<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';
  import { initializeLanguage, t, m } from '$lib/utils/language';
  import { recoverPendingUploads } from '$lib/utils/pendingUploads';
  import toast, { Toaster } from '$lib/components/ui/Toast';
  import { beforeNavigate } from '$app/navigation';
  import { updated } from '$app/state';
  import { handleError, setToastHandler } from '$lib/utils/errors';

  const { children } = $props();

  // Wire up error --> toast bridge
  setToastHandler((message, level) => {
    if (level === 'warn') toast.warning(message);
    else toast.error(message, { duration: 7000 });
  });

  onMount(() => {
    // Catch unhandled promise rejections for logging
    window.addEventListener('unhandledrejection', (event) => {
      handleError(event.reason, { operation: 'Unhandled promise rejection', component: 'global' });
    });

    // Initialize translations for user's language
    initializeLanguage();
    // Check auth status (no redirect on public pages)
    authStore.check(false);
    // Initialize accessibility settings
    accessibilityStore.init();
    // Load user settings from API
    settingsStore.load();

    // Recover pending uploads, and complete any succeeded uploads which didn't call /complete
    recoverPendingUploads().catch((err) => {
      handleError(err, {
        operation: 'Recover pending uploads',
        component: 'Layout',
      });
    });
  });

  // Kit polls for new deploys, swap over when the user next changes page rather than mid-task
  // (same-route navs like search-as-you-type stay client side)
  beforeNavigate(({ willUnload, from, to }) => {
    const changingPage = to?.route.id !== from?.route.id;
    if (updated.current && !willUnload && to && changingPage) location.href = to.url.href;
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
