<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';
  import { initializeLanguage, t, m } from '$lib/utils/language';
  import { recoverPendingUploads } from '$lib/utils/pendingUploads';
  import toast, { Toaster } from '$lib/components/ui/Toast';
  import { browser } from '$app/environment';
  import { logger } from '$lib/utils/logger';
  import { handleError, handleWarn, setToastHandler } from '$lib/utils/errors';

  const { children } = $props();

  // Wire up error --> toast bridge
  setToastHandler((message, level) => {
    if (level === 'warn') toast.warning(message);
    else toast.error(message, { duration: 7000 });
  });

  onMount(async () => {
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

    // Register service worker for PWA support (production builds only)
    if (browser) {
      try {
        // Check if service worker is available
        if ('serviceWorker' in navigator) {
          const { registerSW } = await import('virtual:pwa-register');
          registerSW({
            immediate: true,
            onNeedRefresh() {
              logger.info('New version available - reload to update', { component: 'PWA' });
            },
            onOfflineReady() {
              logger.info('App ready to work offline', { component: 'PWA' });
            },
            onRegistered(registration) {
              logger.info('Service Worker registered', { component: 'PWA' });

              // Check for updates every hour
              if (registration) {
                setInterval(
                  () => {
                    registration.update().catch((err) => {
                      handleWarn(err, {
                        operation: 'Service Worker update check',
                        component: 'PWA',
                      });
                    });
                  },
                  60 * 60 * 1000
                );
              }
            },
            onRegisterError(error) {
              handleError(error, {
                operation: 'Service Worker registration',
                component: 'PWA',
              });
            },
          });
        }
      } catch (err) {
        // PWA not available (development mode or build failed to generate SW)
        // This is expected in dev mode - service worker is only generated in production builds
        logger.debug('Service Worker not available', { component: 'PWA', error: err });
      }
    }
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
