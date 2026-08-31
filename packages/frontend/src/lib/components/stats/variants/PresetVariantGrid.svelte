<script lang="ts">
  /**
   * PresetVariantGrid Component
   *
   * Visual grid showcasing all preset variants with usage stats
   */

  import { Image, Sparkles } from '@lucide/svelte';
  import type { VariantMetrics } from '$lib/utils/variant-helpers';
  import { formatBytes, formatNumber } from '$lib/utils/format';

  const {
    presets,
    loading = false,
  }: {
    presets: VariantMetrics[];
    loading?: boolean;
  } = $props();

  const mostUsed = $derived(presets[0]?.name || null);
  const leastUsed = $derived(presets[presets.length - 1]?.name || null);
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title flex items-center gap-2 mb-4">
      <Sparkles class="w-5 h-5" />
      Preset Variants
    </h2>

    {#if loading}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {#each Array(9) as _}
          <div class="skeleton h-32 w-full"></div>
        {/each}
      </div>
    {:else if presets.length === 0}
      <div class="flex items-center justify-center py-12">
        <p class="text-base-content/60">No preset variants used yet</p>
      </div>
    {:else}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {#each presets as preset}
          {@const isMostUsed = preset.name === mostUsed}
          {@const isLeastUsed = preset.name === leastUsed && presets.length > 1}

          <div
            class="card bg-base-100 shadow-xs hover:shadow-md transition-all"
            class:ring-2={isMostUsed}
            class:ring-primary={isMostUsed}
          >
            <div class="card-body p-4">
              <!-- Header -->
              <div class="flex items-start justify-between mb-2">
                <div class="p-2 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                  <Image class="w-4 h-4" />
                </div>
                {#if isMostUsed}
                  <span class="badge badge-primary badge-sm">Most Used</span>
                {:else if isLeastUsed}
                  <span class="badge badge-ghost badge-sm">Least Used</span>
                {/if}
              </div>

              <!-- Variant Info -->
              <div class="mb-3">
                <h3 class="font-semibold text-sm mb-0.5" title={preset.name}>{preset.name}</h3>
                <p class="text-xs text-base-content/60 line-clamp-1" title={preset.label}>
                  {preset.label}
                </p>
                {#if preset.description}
                  <p
                    class="text-xs text-base-content/50 line-clamp-1 mt-0.5"
                    title={preset.description}
                  >
                    {preset.description}
                  </p>
                {/if}
              </div>

              <!-- Stats -->
              <div class="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p class="text-base-content/60">Requests</p>
                  <p class="font-semibold">{formatNumber(preset.requests)}</p>
                </div>
                <div>
                  <p class="text-base-content/60">Bandwidth</p>
                  <p class="font-semibold">{formatBytes(preset.bandwidth)}</p>
                </div>
              </div>

              <!-- Usage Bar -->
              <div class="mt-3">
                <div class="flex justify-between text-xs mb-1">
                  <span class="text-base-content/60">Usage</span>
                  <span class="font-mono">{preset.requestsPercent.toFixed(1)}%</span>
                </div>
                <div class="bg-base-200 rounded-full h-2 overflow-hidden">
                  <div
                    class="bg-primary h-full rounded-full transition-all"
                    style="width: {preset.requestsPercent}%"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
