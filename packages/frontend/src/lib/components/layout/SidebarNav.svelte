<script lang="ts">
  import { page } from '$app/stores';
  import {
    Home,
    CloudUpload,
    Image,
    Folder,
    Star,
    Tag,
    Key,
    Settings,
    Search,
    ChartNoAxesCombined,
    HardDrive,
  } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    onNavigate?: () => void;
    collapsed?: boolean;
  }

  interface NavLink {
    href: string;
    labelKey: () => string;
    icon: ComponentType;
    bottom?: boolean;
  }

  const { onNavigate, collapsed = false }: Props = $props();

  const isActive = (path: string) => $page.url.pathname === path;

  const navLinks: NavLink[] = [
    { href: '/app', labelKey: m.nav_dashboard, icon: Home },
    { href: '/app/upload', labelKey: m.nav_upload, icon: CloudUpload },
    { href: '/app/images', labelKey: m.nav_images, icon: Image },
    { href: '/app/albums', labelKey: m.nav_albums, icon: Folder },
    { href: '/app/favourites', labelKey: m.nav_favourites, icon: Star },
    { href: '/app/tags', labelKey: m.nav_tags, icon: Tag },
    { href: '/app/search', labelKey: m.nav_search, icon: Search },
    { href: '/app/stats', labelKey: () => 'Stats', icon: ChartNoAxesCombined },
    { href: '/app/keys', labelKey: m.nav_apiKeys, icon: HardDrive },
    { href: '/app/settings', labelKey: m.nav_settings, icon: Settings, bottom: true },
  ];

  const topLinks = navLinks.filter((link) => !link.bottom);
  const bottomLinks = navLinks.filter((link) => link.bottom);
</script>

<ul class="menu {collapsed ? 'p-2 mx-auto' : 'p-4'} min-h-full flex flex-col">
  {#each topLinks as link (link.href)}
    <li>
      {#if collapsed}
        <a
          href={link.href}
          class:active={isActive(link.href)}
          class="tooltip tooltip-right flex items-center justify-center p-2 min-h-0"
          data-tip={t(link.labelKey)}
          onclick={() => onNavigate?.()}
        >
          <link.icon class="w-5 h-5" />
        </a>
      {:else}
        <a
          href={link.href}
          class:active={isActive(link.href)}
          class="flex items-center gap-3"
          onclick={() => onNavigate?.()}
        >
          <link.icon class="w-5 h-5" />
          <span>{t(link.labelKey)}</span>
        </a>
      {/if}
    </li>
  {/each}

  {#if bottomLinks.length > 0}
    {#each bottomLinks as link (link.href)}
      <li class="mt-auto">
        {#if collapsed}
          <a
            href={link.href}
            class:active={isActive(link.href)}
            class="tooltip tooltip-right flex items-center justify-center p-2 min-h-0"
            data-tip={t(link.labelKey)}
            onclick={() => onNavigate?.()}
          >
            <link.icon class="w-5 h-5" />
          </a>
        {:else}
          <a
            href={link.href}
            class:active={isActive(link.href)}
            class="flex items-center gap-3"
            onclick={() => onNavigate?.()}
          >
            <link.icon class="w-5 h-5" />
            <span>{t(link.labelKey)}</span>
          </a>
        {/if}
      </li>
    {/each}
  {/if}
</ul>
