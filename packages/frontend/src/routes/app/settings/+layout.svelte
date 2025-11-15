<script lang="ts">
  import { page } from '$app/stores';
  import { Palette, Upload, Database, User, BarChart3, ChevronRight } from 'lucide-svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    children: Snippet;
  }

  const { children }: Props = $props();

  const navItems = [
    {
      label: 'App & Appearance',
      href: '/app/settings',
      icon: Palette,
      description: 'Theme, language, and accessibility',
    },
    {
      label: 'Upload Defaults',
      href: '/app/settings/upload',
      icon: Upload,
      description: 'Default settings for new uploads',
    },
    {
      label: 'Data',
      href: '/app/settings/data',
      icon: Database,
      description: 'Stats, import, and export',
    },
    {
      label: 'Account',
      href: '/app/settings/account',
      icon: User,
      description: 'Authentication and account management',
    },
    {
      label: 'Usage',
      href: '/app/settings/usage',
      icon: BarChart3,
      description: 'Usage statistics and limits',
    },
  ];

  const isActive = $derived((href: string) => {
    if (href === '/app/settings') {
      return $page.url.pathname === href;
    }
    return $page.url.pathname.startsWith(href);
  });
</script>

<svelte:head>
  <title>Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <div>
    <h1 class="text-3xl font-bold">Settings</h1>
    <p class="text-base-content/70 mt-1">Manage your preferences and account settings</p>
  </div>

  <div class="grid gap-6 lg:grid-cols-[336px_1fr]">
    <!-- Settings Navigation -->
    <aside class="space-y-2">
      <nav class="menu bg-base-200 rounded-box p-2 w-full" aria-label="Settings navigation">
        {#each navItems as item}
          {@const IconComponent = item.icon}
          <li>
            <a
              href={item.href}
              class="flex items-center gap-3 {isActive(item.href) ? 'menu-active' : ''}"
              aria-current={isActive(item.href) ? 'page' : undefined}
              aria-label={item.label}
            >
              <IconComponent class="w-5 h-5" aria-hidden="true" />
              <div class="flex-1 min-w-0">
                <div class="font-medium">{item.label}</div>
                <div class="text-xs opacity-60 hidden xl:block">{item.description}</div>
              </div>
              {#if isActive(item.href)}
                <ChevronRight class="w-4 h-4 hidden lg:block" aria-hidden="true" />
              {/if}
            </a>
          </li>
        {/each}
      </nav>
    </aside>

    <!-- Settings Content -->
    <main>
      {@render children()}
    </main>
  </div>
</div>
