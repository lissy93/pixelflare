<script lang="ts">
  import AppSidebar from '$lib/components/layout/AppSidebar.svelte';
  import SidebarNav from '$lib/components/layout/SidebarNav.svelte';
  import KeyboardShortcuts from '$lib/components/KeyboardShortcuts.svelte';
  import { Moon, Sun, Menu, ChevronLeft, ChevronRight } from 'lucide-svelte';
  import { browser } from '$app/environment';
  import { onMount } from 'svelte';

  const { children } = $props();

  let mobileMenuOpen = $state(false);
  let sidebarCollapsed = $state(false);

  // Theme management
  let theme = $state<'light' | 'dark'>('light');

  $effect(() => {
    if (browser) {
      const savedTheme = localStorage.getItem('theme') || 'light';
      theme = savedTheme as 'light' | 'dark';
      document.documentElement.setAttribute('data-theme', theme);
    }
  });

  // Sidebar collapse management
  $effect(() => {
    if (browser) {
      const savedCollapsed = localStorage.getItem('PF_SIDEBAR_COLLAPSED');
      sidebarCollapsed = savedCollapsed === 'true';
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

  function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    if (browser) {
      localStorage.setItem('theme', theme);
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  function toggleSidebarCollapse() {
    sidebarCollapsed = !sidebarCollapsed;
    if (browser) {
      localStorage.setItem('PF_SIDEBAR_COLLAPSED', String(sidebarCollapsed));
    }
  }

  function closeMobileMenu() {
    mobileMenuOpen = false;
  }

  // Handle browser back button to close mobile menu
  onMount(() => {
    if (!browser) return;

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
      class="hidden lg:block border-r border-base-300 transition-all duration-300 {sidebarCollapsed
        ? 'w-16'
        : 'w-64 overflow-hidden'}"
    >
      <div class="flex flex-col h-full">
        <div class="flex items-center justify-between p-4 border-b border-base-300">
          {#if sidebarCollapsed}
            <a href="/" class="btn btn-ghost btn-circle btn-sm" aria-label="Home">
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
            <a href="/" class="text-xl font-semibold">PixelFlare</a>
            <div class="flex gap-1">
              <button
                class="btn btn-ghost btn-circle btn-sm"
                onclick={toggleTheme}
                aria-label="Toggle theme"
              >
                {#if theme === 'light'}
                  <Moon class="w-4 h-4" />
                {:else}
                  <Sun class="w-4 h-4" />
                {/if}
              </button>
              <button
                class="btn btn-ghost btn-circle btn-sm"
                onclick={toggleSidebarCollapse}
                aria-label="Collapse sidebar"
              >
                <ChevronLeft class="w-4 h-4" />
              </button>
            </div>
          {/if}
        </div>
        {#if sidebarCollapsed}
          <div class="flex-1 overflow-visible">
            <AppSidebar collapsed={sidebarCollapsed} />
          </div>
          <div class="p-2 border-t border-base-300 z-4">
            <button
              class="btn btn-ghost btn-circle btn-sm w-full"
              onclick={toggleSidebarCollapse}
              aria-label="Expand sidebar"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        {:else}
          <AppSidebar collapsed={sidebarCollapsed} />
        {/if}
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="flex-1 flex flex-col">
      <!-- Mobile Top Nav -->
      <div class="navbar bg-base-100 border-b border-base-300 lg:hidden">
        <div class="flex-none">
          <label for="mobile-drawer" class="btn btn-square btn-ghost" aria-label="Open menu">
            <Menu class="w-5 h-5" />
          </label>
        </div>
        <div class="flex-1">
          <a href="/" class="text-xl font-semibold px-2">PixelFlare</a>
        </div>
        <div class="flex-none">
          <button
            class="btn btn-ghost btn-circle btn-sm"
            onclick={toggleTheme}
            aria-label="Toggle theme"
          >
            {#if theme === 'light'}
              <Moon class="w-4 h-4" />
            {:else}
              <Sun class="w-4 h-4" />
            {/if}
          </button>
        </div>
      </div>

      <!-- Main Content -->
      <main class="flex-1 overflow-y-auto">
        <div class="container mx-auto px-4 py-8">
          {@render children()}
        </div>
      </main>
    </div>
  </div>

  <!-- Global Keyboard Shortcuts -->
  <KeyboardShortcuts />

  <!-- Mobile Drawer Sidebar -->
  <div class="drawer-side z-50 lg:hidden">
    <label for="mobile-drawer" class="drawer-overlay" aria-label="Close menu"></label>
    <aside class="bg-base-200 w-full sm:w-80 max-w-sm h-full flex flex-col">
      <div class="flex items-center justify-between p-4 border-b border-base-300">
        <a href="/" class="text-xl font-semibold" onclick={closeMobileMenu}> PixelFlare </a>
        <label for="mobile-drawer" class="btn btn-ghost btn-circle btn-sm" aria-label="Close menu">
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
