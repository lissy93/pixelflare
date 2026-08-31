<script lang="ts">
  import AppSidebar from '$lib/components/layout/AppSidebar.svelte';
  import SidebarNav from '$lib/components/layout/SidebarNav.svelte';
  import KeyboardShortcuts from '$lib/components/KeyboardShortcuts.svelte';
  import ThemeSwitcher from '$lib/components/layout/ThemeSwitcher.svelte';
  import LanguageSwitcher from '$lib/components/layout/LanguageSwitcher.svelte';
  import { Menu, ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { sidebarStore } from '$lib/stores/ui-state/sidebar.svelte';
  import { browser } from '$app/environment';
  import { onMount } from 'svelte';
  import { t, m } from '$lib/utils/language';

  const { children } = $props();

  let mobileMenuOpen = $state(false);

  // Apply overflow hidden to html element for all /app pages
  $effect(() => {
    if (browser) {
      const htmlElement = document.documentElement;
      const originalOverflow = htmlElement.style.overflow;
      htmlElement.style.overflow = 'hidden';
      return () => {
        htmlElement.style.overflow = originalOverflow;
      };
    }
  });

  // Prevent body scroll when mobile menu is open
  $effect(() => {
    if (browser) {
      if (mobileMenuOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }
  });

  function closeMobileMenu() {
    mobileMenuOpen = false;
  }

  // Handle browser back button to close mobile menu
  onMount(() => {
    if (!browser) return;

    // Check auth and redirect if not authenticated (protected route)
    authStore.check(true);

    const handlePopState = () => {
      if (mobileMenuOpen) {
        closeMobileMenu();
        history.pushState(null, '', location.href);
      }
    };

    // Push initial state when menu opens
    $effect(() => {
      if (mobileMenuOpen) {
        history.pushState(null, '', location.href);
      }
    });

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  });
</script>

<div class="drawer">
  <input id="mobile-drawer" type="checkbox" bind:checked={mobileMenuOpen} class="drawer-toggle" />

  <div class="drawer-content flex h-screen">
    <!-- Desktop Sidebar -->
    <aside
      class="hidden lg:block border-r border-base-300 transition-all duration-300 {sidebarStore.collapsed
        ? 'w-16'
        : 'w-64 overflow-hidden'}"
    >
      <div class="flex flex-col h-full">
        <div class="flex items-center justify-between p-4 border-b border-base-300">
          {#if sidebarStore.collapsed}
            <a href="/app" class="btn btn-ghost btn-circle btn-sm" aria-label={t(m.common_home)}>
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </a>
          {:else}
            <a href="/app" class="text-xl font-semibold">Pixelflare</a>
            <div class="flex gap-1">
              <LanguageSwitcher />
              <ThemeSwitcher />
              <button
                class="btn btn-ghost btn-circle btn-sm"
                onclick={() => sidebarStore.toggle()}
                aria-label={t(m.app_collapseSidebar)}
              >
                <ChevronLeft class="w-4 h-4" />
              </button>
            </div>
          {/if}
        </div>
        {#if sidebarStore.collapsed}
          <div class="flex-1 overflow-visible">
            <AppSidebar collapsed={sidebarStore.collapsed} />
          </div>
          <div class="p-2 border-t border-base-300 z-4">
            <button
              class="btn btn-ghost btn-circle btn-sm w-full"
              onclick={() => sidebarStore.toggle()}
              aria-label={t(m.app_expandSidebar)}
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        {:else}
          <AppSidebar collapsed={sidebarStore.collapsed} />
        {/if}
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="flex-1 flex flex-col">
      <!-- Mobile Top Nav -->
      <div class="navbar bg-base-100 border-b border-base-300 lg:hidden">
        <div class="flex-none">
          <label
            for="mobile-drawer"
            class="btn btn-square btn-ghost"
            aria-label={t(m.app_openMenu)}
          >
            <Menu class="w-5 h-5" />
          </label>
        </div>
        <div class="flex-1">
          <a href="/" class="text-xl font-semibold px-2">Pixelflare</a>
        </div>
        <div class="flex-none flex gap-1">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </div>

      <!-- Main Content -->
      <main class="flex-1 overflow-y-auto">
        <div class="container mx-auto px-4 py-2 lg:py-4 max-w-7xl">
          {@render children()}
        </div>
      </main>
    </div>
  </div>

  <!-- Global Keyboard Shortcuts -->
  <KeyboardShortcuts />

  <!-- Mobile Drawer Sidebar -->
  <div class="drawer-side z-50 lg:hidden">
    <label for="mobile-drawer" class="drawer-overlay" aria-label={t(m.common_close)}></label>
    <aside class="bg-base-200 w-full sm:w-80 max-w-sm h-full flex flex-col">
      <div class="flex items-center justify-between p-4 border-b border-base-300">
        <a href="/" class="text-xl font-semibold" onclick={closeMobileMenu}> Pixelflare </a>
        <label
          for="mobile-drawer"
          class="btn btn-ghost btn-circle btn-sm"
          aria-label={t(m.common_close)}
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </label>
      </div>
      <div class="flex-1 overflow-y-auto">
        <SidebarNav onNavigate={closeMobileMenu} />
      </div>
    </aside>
  </div>
</div>
