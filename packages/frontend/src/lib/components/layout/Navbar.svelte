<script lang="ts">
  import { page } from '$app/stores';
  import { authStore } from '$lib/stores/auth.svelte';
  import { themeStore } from '$lib/stores/theme.svelte';
  import { Moon, Sun, Menu } from 'lucide-svelte';
  import { onMount } from 'svelte';

  const { transparent = false, hideOnTop = false } = $props();

  const isActive = (path: string) => $page.url.pathname === path;

  let isVisible = $state(!hideOnTop);

  // When hideOnTop is active, show solid background when visible, transparent when hidden
  const navBackground = $derived(
    hideOnTop
      ? isVisible
        ? 'bg-base-100'
        : 'bg-transparent'
      : transparent
        ? 'bg-transparent'
        : 'bg-base-100'
  );

  onMount(() => {
    if (!hideOnTop) return;

    const handleScroll = () => {
      const scrollThreshold = window.innerHeight * 0.3;
      isVisible = window.scrollY > scrollThreshold;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  });
</script>

<nav
  class="navbar {navBackground} shadow-sm transition-all duration-300"
  class:navbar-hidden={!isVisible}
>
  <div class="navbar-start">
    <div class="dropdown">
      <!-- svelte-ignore a11y_no_redundant_roles -->
      <button tabindex="0" role="button" class="btn btn-ghost lg:hidden" aria-label="Menu">
        <Menu class="w-5 h-5" />
      </button>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <ul
        tabindex="0"
        class="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52"
      >
        <li><a href="/" class:active={isActive('/')}>Home</a></li>
        <li><a href="/about" class:active={isActive('/about')}>About</a></li>
        <li><a href="/docs" class:active={isActive('/docs')}>Docs</a></li>
      </ul>
    </div>
    <a href="/" class="btn btn-ghost text-xl font-semibold">PixelFlare</a>
  </div>

  <div class="navbar-center hidden lg:flex">
    <ul class="menu menu-horizontal px-1">
      <li><a href="/" class:active={isActive('/')}>Home</a></li>
      <li><a href="/about" class:active={isActive('/about')}>About</a></li>
      <li><a href="/docs" class:active={isActive('/docs')}>Docs</a></li>
    </ul>
  </div>

  <div class="navbar-end gap-2">
    <button
      class="btn btn-ghost btn-circle"
      onclick={() => themeStore.toggle()}
      aria-label="Toggle theme"
    >
      {#if themeStore.effective === 'light'}
        <Moon class="w-5 h-5" />
      {:else}
        <Sun class="w-5 h-5" />
      {/if}
    </button>

    {#if authStore.isAuthenticated}
      <a href="/app" class="btn btn-primary btn-sm">Dashboard</a>
    {:else}
      <a href="/app" class="btn btn-primary btn-sm">Sign In</a>
    {/if}
  </div>
</nav>

<style>
  .navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 50;
  }

  .navbar-hidden {
    transform: translateY(-100%);
  }
</style>
