<script lang="ts">
  import SettingsSidebar from '$lib/components/settings/SettingsSidebar.svelte';
  import { ChevronDown } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { t, m } from '$lib/utils/language';
  import { page } from '$app/state';
  import { sidebarStore } from '$lib/stores/ui-state/sidebar.svelte';
  import { slide } from 'svelte/transition';
  import { SETTINGS_ROUTE_MAP } from '$lib/config/settings-routes';

  interface Props {
    children: Snippet;
  }

  const { children }: Props = $props();

  let mobileNavExpanded = $state(false);

  const isSettingsHome = $derived(page.url.pathname === '/app/settings');
  const currentPageMeta = $derived(SETTINGS_ROUTE_MAP[page.url.pathname]);

  function toggleMobileNav() {
    mobileNavExpanded = !mobileNavExpanded;
  }

  function closeMobileNav() {
    mobileNavExpanded = false;
  }
</script>

<svelte:head>
  <title>{t(m.settings_title)} - Pixelflare CDN</title>
</svelte:head>

<div class="flex">
  <!-- Desktop Fixed Sidebar - Hidden on home page -->
  {#if !isSettingsHome}
    <aside
      class="hidden lg:block fixed top-0 h-screen border-r border-base-300 w-64 bg-base-300 z-30 transition-all duration-300 {sidebarStore.collapsed
        ? 'left-16'
        : 'left-64'}"
    >
      <div class="flex flex-col h-full">
        <div class="p-4 border-b border-base-300 bg-base-200">
          <a href="/app/settings">
            <h2 class="text-lg font-semibold">{t(m.settings_title)}</h2>
          </a>
        </div>
        <div class="flex-1 overflow-y-auto">
          <SettingsSidebar />
        </div>
      </div>
    </aside>
  {/if}

  <!-- Main Content Area -->
  <div
    class="flex-1 transition-all duration-300 {!isSettingsHome && !sidebarStore.collapsed
      ? 'lg:pl-[16rem]'
      : !isSettingsHome && sidebarStore.collapsed
        ? 'lg:pl-80'
        : ''}"
  >
    <!-- Mobile Header -->
    <div class="lg:hidden sticky top-0 z-10 bg-base-100">
      <!-- Mobile Navigation (shown on sub-pages only) -->
      {#if !isSettingsHome}
        <div class="border-b border-base-300">
          <button
            class="w-full px-4 py-3 flex items-center justify-between hover:bg-base-200"
            onclick={toggleMobileNav}
            aria-expanded={mobileNavExpanded}
            aria-controls="settings-nav-menu"
          >
            <span class="font-medium">{t(m.settings_pages)}</span>
            <ChevronDown
              class="w-5 h-5 transition-transform {mobileNavExpanded ? 'rotate-180' : ''}"
            />
          </button>
          {#if mobileNavExpanded}
            <nav
              id="settings-nav-menu"
              class="border-t border-base-300 bg-base-200"
              transition:slide={{ duration: 200 }}
              aria-label={t(m.settings_navigation)}
            >
              <SettingsSidebar onNavigate={closeMobileNav} />
            </nav>
          {/if}
        </div>
      {/if}
    </div>

    <!-- Main Content -->
    <main>
      <div class="container mx-auto p-4 {isSettingsHome ? 'max-w-5xl' : 'max-w-4xl'}">
        <!-- Shared Page Header for sub-pages -->
        {#if currentPageMeta}
          {@const IconComponent = currentPageMeta.icon}
          <div class="mb-6">
            <div class="flex items-start gap-4">
              <div class="p-3 rounded-lg bg-primary/10 shrink-0">
                <IconComponent class="w-6 h-6 text-primary" />
              </div>
              <div class="flex-1">
                <h1 class="text-3xl font-bold">{t(currentPageMeta.titleKey)}</h1>
                <p class="text-base-content/70 mt-2">{t(currentPageMeta.descriptionKey)}</p>
              </div>
            </div>
          </div>
        {/if}

        {@render children()}
      </div>
    </main>
  </div>
</div>
