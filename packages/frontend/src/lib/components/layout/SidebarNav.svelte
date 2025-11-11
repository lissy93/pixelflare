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
  } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';

  interface Props {
    onNavigate?: () => void;
    collapsed?: boolean;
  }

  interface NavLink {
    href: string;
    label: string;
    icon: ComponentType;
    bottom?: boolean;
  }

  const { onNavigate, collapsed = false }: Props = $props();

  const isActive = (path: string) => $page.url.pathname === path;

  const navLinks: NavLink[] = [
    { href: '/app', label: 'Dashboard', icon: Home },
    { href: '/app/upload', label: 'Upload', icon: CloudUpload },
    { href: '/app/images', label: 'Images', icon: Image },
    { href: '/app/albums', label: 'Albums', icon: Folder },
    { href: '/app/favourites', label: 'Favourites', icon: Star },
    { href: '/app/tags', label: 'Tags', icon: Tag },
    { href: '/app/search', label: 'Search', icon: Search },
    { href: '/app/keys', label: 'API Keys', icon: Key },
    { href: '/app/settings', label: 'Settings', icon: Settings, bottom: true },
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
          data-tip={link.label}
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
          <span>{link.label}</span>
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
            data-tip={link.label}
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
            <span>{link.label}</span>
          </a>
        {/if}
      </li>
    {/each}
  {/if}
</ul>
