<script lang="ts">
  import { themeStore, THEME_CONFIGS, type Theme } from '$lib/stores/ui-state/theme.svelte';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';
  import { Moon, Sun, Monitor } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  import { t, m } from '$lib/utils/language';

  let dropdownOpen = $state(false);
  let dropdownRef: HTMLDetailsElement | undefined = $state();
  let hasBeenOpened = $state(false);

  const tooltipText = $derived(
    `Toggle ${themeStore.effective === 'light' ? 'dark' : 'light'} mode. Right-click for themes.`
  );

  const firstEightThemes = THEME_CONFIGS.filter((t) => t.value !== 'auto').slice(0, 8);

  $effect(() => {
    if (dropdownOpen && !hasBeenOpened) {
      hasBeenOpened = true;
    }
  });

  function handleToggle(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    themeStore.toggle();
    settingsStore.updateTheme(themeStore.current);
  }

  function handleThemeSelect(theme: Theme) {
    themeStore.set(theme);
    settingsStore.updateTheme(theme);
    dropdownOpen = false;
  }

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    dropdownOpen = !dropdownOpen;
  }

  function handleClickOutside(event: MouseEvent) {
    if (dropdownRef && !dropdownRef.contains(event.target as Node)) {
      dropdownOpen = false;
    }
  }

  $effect(() => {
    if (browser && dropdownOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  });

  function getIcon(themeValue: Theme) {
    const config = THEME_CONFIGS.find((t) => t.value === themeValue);
    if (!config) return Monitor;
    if (config.value === 'auto') return Monitor;
    return config.isDark ? Moon : Sun;
  }
</script>

<details bind:this={dropdownRef} bind:open={dropdownOpen} class="dropdown dropdown-end">
  <summary class="list-none opacity-75 hover:opacity-100 transition-opacity">
    <button
      class="btn btn-ghost btn-circle btn-sm"
      onclick={handleToggle}
      oncontextmenu={handleContextMenu}
      use:tooltip={{ text: tooltipText, delay: 600, position: 'left', maxWidth: 120, size: 'mini' }}
      aria-label={t(m.settings_toggleTheme)}
    >
      {#if themeStore.effective === 'light'}
        <Moon class="w-4 h-4" />
      {:else}
        <Sun class="w-4 h-4" />
      {/if}
    </button>
  </summary>

  {#if hasBeenOpened}
    <div
      class="dropdown-content menu bg-base-100 rounded-box z-50 w-48 p-2 shadow-lg mt-1 border border-base-300"
    >
      {#each firstEightThemes as theme (theme.value)}
        {@const Icon = getIcon(theme.value)}
        {@const isActive = themeStore.current === theme.value}
        <button
          type="button"
          onclick={() => handleThemeSelect(theme.value)}
          class="flex items-center gap-2 px-2 py-1 rounded-lg transition-colors cursor-pointer {isActive
            ? 'bg-primary/10 hover:bg-primary/20'
            : 'hover:bg-base-200'}"
        >
          <Icon class="w-4 h-4 flex-shrink-0 {isActive ? 'opacity-100' : 'opacity-70'}" />
          <div data-theme={theme.value} class="flex items-center gap-0.5 flex-shrink-0 rounded-sm">
            <div class="w-2.5 h-2.5 rounded-sm bg-primary"></div>
            <div class="w-2.5 h-2.5 rounded-sm bg-secondary"></div>
            <div class="w-2.5 h-2.5 rounded-sm bg-accent"></div>
          </div>
          <span class="text-sm truncate flex-1 text-left {isActive ? 'font-medium' : ''}"
            >{theme.label}</span
          >
        </button>
      {/each}

      <div class="divider my-1"></div>

      <button
        type="button"
        onclick={() => {
          dropdownOpen = false;
          goto('/app/settings/appearance');
        }}
        class="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-base-200 transition-colors text-sm opacity-70 cursor-pointer"
      >
        {t(m.theme_switcher_more_themes)}
      </button>
    </div>
  {/if}
</details>
