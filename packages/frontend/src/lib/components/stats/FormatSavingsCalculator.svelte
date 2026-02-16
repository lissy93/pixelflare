<script lang="ts">
  /**
   * FormatSavingsCalculator Component
   *
   * Shows potential bandwidth savings from format optimization:
   * - Current bandwidth usage
   * - Projected savings if all requests used WebP
   * - Projected savings if all requests used AVIF
   * - Visual bar chart comparison
   */

  import { TrendingDown, DollarSign } from 'lucide-svelte';
  import { formatBytes } from '$lib/utils/format';
  import type { FormatSavings } from '$lib/utils/format-helpers';

  const {
    savings,
    loading = false,
  }: {
    savings: FormatSavings | null;
    loading?: boolean;
  } = $props();

  const webpSavings = $derived(savings?.potentialSavings.get('webp'));
  const avifSavings = $derived(savings?.potentialSavings.get('avif'));
</script>

<div class="card bg-base-300 shadow-sm">
  <div class="card-body">
    <div class="flex items-center gap-2 mb-4">
      <TrendingDown class="w-5 h-5 text-success" />
      <h3 class="card-title text-base">Bandwidth Savings Opportunity</h3>
    </div>

    {#if loading}
      <div class="space-y-3">
        <div class="skeleton h-6 w-full"></div>
        <div class="skeleton h-6 w-full"></div>
        <div class="skeleton h-6 w-full"></div>
      </div>
    {:else if !savings}
      <p class="text-sm text-base-content/60">Not enough format data to calculate savings</p>
    {:else}
      <div class="space-y-4">
        <!-- Current Usage -->
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-semibold">Current Bandwidth</p>
            <p class="text-xs text-base-content/60">All formats combined</p>
          </div>
          <p class="text-lg font-bold font-mono">{formatBytes(savings.currentBandwidth)}</p>
        </div>

        <div class="divider my-2"></div>

        <!-- WebP Savings -->
        {#if webpSavings}
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-semibold">If All WebP</p>
                <p class="text-xs text-base-content/60">Universal browser support</p>
              </div>
              <div class="text-right">
                <p class="text-lg font-bold font-mono text-success">
                  -{formatBytes(webpSavings.savings)}
                </p>
                <p class="text-xs text-base-content/60">
                  ({webpSavings.savingsPercent.toFixed(1)}% reduction)
                </p>
              </div>
            </div>
            <div class="relative h-2 bg-base-200 rounded-full overflow-hidden">
              <div
                class="absolute inset-y-0 left-0 bg-success"
                style="width: {Math.max(0, Math.min(100, 100 - webpSavings.savingsPercent))}%"
              ></div>
            </div>
          </div>
        {/if}

        <!-- AVIF Savings -->
        {#if avifSavings}
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-semibold">If All AVIF</p>
                <p class="text-xs text-base-content/60">Chrome, Firefox, Edge support</p>
              </div>
              <div class="text-right">
                <p class="text-lg font-bold font-mono text-success">
                  -{formatBytes(avifSavings.savings)}
                </p>
                <p class="text-xs text-base-content/60">
                  ({avifSavings.savingsPercent.toFixed(1)}% reduction)
                </p>
              </div>
            </div>
            <div class="relative h-2 bg-base-200 rounded-full overflow-hidden">
              <div
                class="absolute inset-y-0 left-0 bg-success"
                style="width: {Math.max(0, Math.min(100, 100 - avifSavings.savingsPercent))}%"
              ></div>
            </div>
          </div>
        {/if}

        <!-- ROI Hint -->
        <div class="alert alert-info mt-4">
          <DollarSign class="w-4 h-4" />
          <div class="text-xs">
            <p class="font-semibold">Cost Savings</p>
            <p>
              Reduced bandwidth = lower CDN costs and faster load times for your users. Modern
              formats can reduce your image delivery costs by 30-50%.
            </p>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
