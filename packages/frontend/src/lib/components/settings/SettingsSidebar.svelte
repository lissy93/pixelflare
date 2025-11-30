<script lang="ts">
  import { page } from '$app/state';
  import { t } from '$lib/utils/language';
  import { SETTINGS_ROUTES } from '$lib/config/settings-routes';

  interface Props {
    collapsed?: boolean;
    onNavigate?: () => void;
  }

  const { collapsed = false, onNavigate }: Props = $props();

  const isActive = $derived((href: string) => {
    return page.url.pathname === href;
  });
</script>

<ul class="menu {collapsed ? 'p-2 mx-auto' : 'p-4'} flex flex-col w-full gap-1">
  {#each SETTINGS_ROUTES as item (item.href)}
    <li>
      {#if collapsed}
        <a
          href={item.href}
          class:active={isActive(item.href)}
          class="tooltip tooltip-right flex items-center justify-center p-2 min-h-0"
          data-tip={t(item.titleKey)}
          onclick={() => onNavigate?.()}
        >
          <item.icon class="w-5 h-5" />
        </a>
      {:else}
        <a
          href={item.href}
          class="flex items-center gap-3 {isActive(item.href) ? 'bg-primary/10' : ''}"
          onclick={() => onNavigate?.()}
        >
          <item.icon class="w-5 h-5 {isActive(item.href) ? 'text-primary' : ''}" />
          <div class="flex-1 min-w-0">
            <div class="font-medium">{t(item.titleKey)}</div>
            <div class="text-xs opacity-60">{t(item.descriptionKey)}</div>
          </div>
        </a>
      {/if}
    </li>
  {/each}
</ul>
