<script lang="ts">
  import { page } from '$app/stores';
  import { authStore } from '$lib/stores/auth.svelte';
  import { Moon, Sun, Menu } from 'lucide-svelte';
  import { browser } from '$app/environment';

  const { transparent = false } = $props();

  // Theme management
  let theme = $state<'light' | 'dark'>('light');

  $effect(() => {
    if (browser) {
      const savedTheme = localStorage.getItem('theme') || 'light';
      theme = savedTheme as 'light' | 'dark';
      document.documentElement.setAttribute('data-theme', theme);
    }
  });

  function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    if (browser) {
      localStorage.setItem('theme', theme);
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  const isActive = (path: string) => $page.url.pathname === path;
</script>

<nav class="navbar {transparent ? 'bg-transparent' : 'bg-base-100'} shadow-sm">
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
    <button class="btn btn-ghost btn-circle" onclick={toggleTheme} aria-label="Toggle theme">
      {#if theme === 'light'}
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
