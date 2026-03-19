<script lang="ts">
  import {
    themeStore,
    THEME_CONFIGS,
    type Theme,
    type ThemeConfig,
  } from '$lib/stores/ui-state/theme.svelte';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';
  import { Sun, Moon, Monitor } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { t, m } from '$lib/utils/language';

  function handleThemeChange(theme: Theme) {
    themeStore.set(theme); // Update localStorage immediately
    settingsStore.updateTheme(theme); // Save to API (debounced)
  }

  function getIcon(theme: ThemeConfig): ComponentType {
    if (theme.value === 'auto') return Monitor;
    return theme.isDark ? Moon : Sun;
  }

  // Derived values for current theme display
  const currentTheme = $derived(THEME_CONFIGS.find((t) => t.value === themeStore.current));
  const currentIcon = $derived(currentTheme ? getIcon(currentTheme) : Monitor);
  const currentLabel = $derived(currentTheme?.label || 'Auto');
  const currentThemeLabel = $derived.by(() => t(m.settings_theme_current));
  const hintText = $derived.by(() => t(m.settings_theme_hint));
</script>

<div class="space-y-4">
  <!-- Current Selection Display -->
  <div class="flex items-center justify-between p-4 bg-base-300 rounded-lg">
    <div class="flex items-center gap-3">
      {#if currentIcon}
        {@const Icon = currentIcon}
        <Icon class="w-5 h-5 opacity-70" />
      {/if}
      <div>
        <div class="text-sm opacity-70">{currentThemeLabel}</div>
        <div class="font-medium">{currentLabel}</div>
      </div>
    </div>
  </div>

  <!-- Theme Grid -->
  <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-9 gap-2">
    {#each THEME_CONFIGS as theme}
      {@const Icon = getIcon(theme)}
      <button
        type="button"
        onclick={() => handleThemeChange(theme.value)}
        use:tooltip={theme.description}
        class="group btn btn-sm {themeStore.current === theme.value
          ? 'btn-primary'
          : 'btn-ghost'} flex-col gap-1.5 h-auto py-3 px-2"
      >
        <Icon class="w-4 h-4" />

        <!-- Color chip with background and color squares -->
        <div
          data-theme={theme.value}
          class="cont flex items-center gap-0.5 rounded px-1 py-0.5 bg-base-100/60"
        >
          <div class="w-3 h-3 rounded-sm bg-primary circle delay-0"></div>
          <div class="w-3 h-3 rounded-sm bg-secondary circle delay-1"></div>
          <div class="w-3 h-3 rounded-sm bg-accent circle delay-2"></div>
          <div class="w-3 h-3 rounded-sm bg-neutral circle delay-3"></div>
        </div>
        <span class="text-xs leading-tight">{theme.label}</span>
      </button>
    {/each}
  </div>

  <!-- Helper Text -->
  <p class="text-xs opacity-60 text-center">
    {hintText}
  </p>
</div>

<style>
  @keyframes subtlePulse {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.18);
    }
    100% {
      transform: scale(1);
    }
  }
  .group:hover .cont {
    background-color: var(--color-base-100);
  }
  .group:hover .circle {
    animation: subtlePulse 200ms ease-out forwards;
  }
  .group:hover .delay-0 {
    animation-delay: 0ms;
  }
  .group:hover .delay-1 {
    animation-delay: 80ms;
  }
  .group:hover .delay-2 {
    animation-delay: 160ms;
  }
  .group:hover .delay-3 {
    animation-delay: 240ms;
  }
  .circle {
    animation-play-state: paused;
  }
</style>
