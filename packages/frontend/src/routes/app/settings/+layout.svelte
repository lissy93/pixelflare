<script lang="ts">
  import { page } from '$app/stores';
  import { Palette, Upload, Database, User, BarChart3, ChevronRight } from 'lucide-svelte';
  import type { Snippet, ComponentType } from 'svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    children: Snippet;
  }

  const { children }: Props = $props();

  type NavItem = {
    labelKey: () => string;
    href: string;
    icon: ComponentType;
    descriptionKey: () => string;
  };

  const navItems: NavItem[] = [
    {
      labelKey: m.settings_appearance_title,
      href: '/app/settings',
      icon: Palette,
      descriptionKey: m.settings_appearance_description,
    },
    {
      labelKey: m.settings_upload_title,
      href: '/app/settings/upload',
      icon: Upload,
      descriptionKey: m.settings_upload_description,
    },
    {
      labelKey: m.settings_data_title,
      href: '/app/settings/data',
      icon: Database,
      descriptionKey: m.settings_data_description,
    },
    {
      labelKey: m.settings_account_title,
      href: '/app/settings/account',
      icon: User,
      descriptionKey: m.settings_account_description,
    },
    {
      labelKey: m.settings_usage_title,
      href: '/app/settings/usage',
      icon: BarChart3,
      descriptionKey: m.settings_usage_description,
    },
  ];

  const isActive = $derived((href: string) => {
    if (href === '/app/settings') {
      return $page.url.pathname === href;
    }
    return $page.url.pathname.startsWith(href);
  });

  const settingsTitle = $derived.by(() => t(m.settings_title));
</script>

<svelte:head>
  <title>{settingsTitle} - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <div>
    <h1 class="text-3xl font-bold">{settingsTitle}</h1>
  </div>

  <div class="grid gap-6 lg:grid-cols-[336px_1fr]">
    <!-- Settings Navigation -->
    <aside class="space-y-2">
      <nav class="menu bg-base-200 rounded-box p-2 w-full" aria-label="Settings navigation">
        {#each navItems as item}
          {@const IconComponent = item.icon}
          {@const label = t(item.labelKey)}
          {@const description = t(item.descriptionKey)}
          <li>
            <a
              href={item.href}
              class="flex items-center gap-3 {isActive(item.href) ? 'menu-active' : ''}"
              aria-current={isActive(item.href) ? 'page' : undefined}
              aria-label={label}
            >
              <IconComponent class="w-5 h-5" aria-hidden="true" />
              <div class="flex-1 min-w-0">
                <div class="font-medium">{label}</div>
                <div class="text-xs opacity-60 hidden xl:block">{description}</div>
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
