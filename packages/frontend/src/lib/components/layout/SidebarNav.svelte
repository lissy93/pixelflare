<script lang="ts">
  import { page } from '$app/stores';
  import {
    Home,
    CloudUpload,
    Image,
    Folder,
    Star,
    Tag,
    Settings,
    Search,
    ChartNoAxesCombined,
    HardDrive,
    UserRound,
    ExternalLink,
  } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import { t, m } from '$lib/utils/language';
  import { onMount } from 'svelte';
  import { DEFAULT_ALBUM } from '@pixflare/config';
  import { fade } from 'svelte/transition';
  import { authStore } from '$lib/stores/auth.svelte';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import { favouritesStore } from '$lib/stores/library-state/favourites.svelte';

  interface Props {
    onNavigate?: () => void;
    collapsed?: boolean;
  }

  interface NavLink {
    href: string;
    labelKey: () => string;
    icon: ComponentType;
    bottom?: boolean;
    count?: number;
  }

  const { onNavigate, collapsed = false }: Props = $props();

  const isActive = (path: string) => $page.url.pathname === path;

  let profileUrl = $state<string | null>(null);

  const hasNonDefaultAlbums = $derived(
    albumsStore.albums.some((album) => album.album !== DEFAULT_ALBUM)
  );

  const counts = $derived<Record<string, number>>({
    '/app/albums': albumsStore.count,
    '/app/tags': tagsStore.count,
    '/app/favourites': favouritesStore.count,
  });

  onMount(() => {
    albumsStore.fetch();
    tagsStore.fetch();
    favouritesStore.fetch();

    if (authStore.userInfo?.owner) {
      profileUrl = `/u/${authStore.userInfo.owner}`;
    }
  });

  const navLinks: NavLink[] = [
    { href: '/app', labelKey: m.nav_dashboard, icon: Home },
    { href: '/app/upload', labelKey: m.nav_upload, icon: CloudUpload },
    { href: '/app/images', labelKey: m.nav_images, icon: Image },
    { href: '/app/albums', labelKey: m.nav_albums, icon: Folder },
    { href: '/app/favourites', labelKey: m.nav_favourites, icon: Star },
    { href: '/app/tags', labelKey: m.nav_tags, icon: Tag },
    { href: '/app/search', labelKey: m.nav_search, icon: Search },
    { href: '/app/stats', labelKey: m.nav_stats, icon: ChartNoAxesCombined },
    { href: '/app/data', labelKey: m.nav_manageData, icon: HardDrive },
    { href: '/app/settings', labelKey: m.nav_settings, icon: Settings, bottom: true },
  ];

  const topLinks = $derived(
    navLinks.filter((link) => {
      if (link.href === '/app/images' && hasNonDefaultAlbums) return false;
      return !link.bottom;
    })
  );

  const bottomLinks = navLinks.filter((link) => link.bottom);
</script>

<ul class="menu {collapsed ? 'p-2 mx-auto' : 'p-4'} min-h-full flex flex-col w-full">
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
          <span class="flex-1">{t(link.labelKey)}</span>
          {#if counts[link.href]}
            <span
              class="badge badge-sm badge-soft badge-primary"
              transition:fade={{ duration: 200 }}
            >
              {counts[link.href]}
            </span>
          {/if}
        </a>
      {/if}
    </li>
  {/each}

  <div class="mt-auto">
    {#if profileUrl}
      <li transition:fade={{ duration: 200 }}>
        {#if collapsed}
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="tooltip tooltip-right flex items-center justify-center p-2 min-h-0"
            data-tip={t(m.nav_viewProfile)}
          >
            <UserRound class="w-5 h-5" />
          </a>
        {:else}
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-3"
          >
            <UserRound class="w-5 h-5" />
            <span class="flex-1">{t(m.nav_viewProfile)}</span>
            <ExternalLink class="w-3 h-3 opacity-60" />
          </a>
        {/if}
      </li>
    {/if}

    {#if bottomLinks.length > 0}
      {#each bottomLinks as link (link.href)}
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
    {/if}
  </div>
</ul>
