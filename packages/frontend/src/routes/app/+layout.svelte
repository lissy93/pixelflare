<script lang="ts">
  import AppSidebar from '$lib/components/layout/AppSidebar.svelte';
  import { Moon, Sun } from 'lucide-svelte';
  import { browser } from '$app/environment';

  let { children } = $props();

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
</script>

<div class="flex h-screen bg-base-100">
  <!-- Sidebar -->
  <aside class="hidden md:block border-r border-base-300">
    <div class="flex flex-col h-full">
      <div class="flex items-center justify-between p-4 border-b border-base-300">
        <a href="/" class="text-xl font-semibold">
          PixelFlare
        </a>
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
      <AppSidebar />
    </div>
  </aside>

  <!-- Main Content -->
  <main class="flex-1 overflow-y-auto">
    <div class="container mx-auto px-4 py-8">
      {@render children()}
    </div>
  </main>
</div>
