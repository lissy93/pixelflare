<script lang="ts">
  import {
    themeStore,
    THEME_CONFIGS,
    type Theme,
    type ThemeConfig,
  } from '$lib/stores/theme.svelte';
  import { Sun, Moon, Monitor } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import { tooltip } from '$lib/actions/tooltip';

  function handleThemeChange(theme: Theme) {
    themeStore.set(theme);
  }

  function getIcon(theme: ThemeConfig): ComponentType {
    if (theme.value === 'auto') return Monitor;
    return theme.isDark ? Moon : Sun;
  }

  // Derived values for current theme display
  const currentTheme = $derived(THEME_CONFIGS.find((t) => t.value === themeStore.current));
  const currentIcon = $derived(currentTheme ? getIcon(currentTheme) : Monitor);
  const currentLabel = $derived(currentTheme?.label || 'Auto');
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
        <div class="text-sm opacity-70">Current theme</div>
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
        class="btn btn-sm {themeStore.current === theme.value
          ? 'btn-primary'
          : 'btn-ghost'} flex-col gap-1.5 h-auto py-3 px-2"
      >
        <Icon class="w-4 h-4" />

        <!-- Color chip with background and color squares -->
        <div
          class="flex items-center gap-0.5 rounded px-1.5 py-0.5 border border-base-300"
          style="background-color: {theme.bgColor}"
        >
          {#each theme.colors as color}
            <div class="w-2 h-2 rounded-sm" style="background-color: {color}"></div>
          {/each}
        </div>

        <span class="text-xs leading-tight">{theme.label}</span>
      </button>
    {/each}
  </div>

  <!-- Helper Text -->
  <p class="text-xs opacity-60 text-center">
    Click any theme to preview it instantly. Your selection is saved automatically.
  </p>
</div>
