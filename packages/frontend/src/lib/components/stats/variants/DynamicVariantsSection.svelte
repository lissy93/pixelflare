<script lang="ts">
  /**
   * DynamicVariantsSection Component
   *
   * Lists and analyzes user-created custom variants
   */

  import { Wand2, TriangleAlert, CircleCheck, ChevronDown, ChevronUp } from '@lucide/svelte';
  import type { VariantMetrics } from '$lib/utils/variant-helpers';
  import { formatBytes, formatNumber } from '$lib/utils/format';

  const {
    dynamic,
    loading = false,
  }: {
    dynamic: VariantMetrics[];
    loading?: boolean;
  } = $props();

  let displayCount = $state(6);
  const itemsPerLoad = 6;

  // Sort by requests descending (should already be sorted, but ensure it)
  const sortedDynamic = $derived([...dynamic].sort((a, b) => b.requests - a.requests));
  const displayedVariants = $derived(sortedDynamic.slice(0, displayCount));
  const hasMore = $derived(displayCount < sortedDynamic.length);
  const remainingCount = $derived(sortedDynamic.length - displayCount);

  function loadMore() {
    displayCount = Math.min(displayCount + itemsPerLoad, sortedDynamic.length);
  }

  function showLess() {
    displayCount = 6;
  }

  // Check for potentially problematic custom variants
  const problematicVariants = $derived(
    sortedDynamic.filter((v) => {
      const dims = v.dimensions;
      // Flag variants with very large dimensions or no parsed dimensions
      if (!dims?.width && !dims?.height) return true;
      if (dims.width && dims.width > 2048) return true;
      if (dims.height && dims.height > 2048) return true;
      return false;
    })
  );
</script>

<div class="card bg-base-200 shadow-sm mb-6">
  <div class="card-body">
    <h2 class="card-title flex items-center gap-2 mb-4">
      <Wand2 class="w-5 h-5" />
      Custom Variants
      {#if sortedDynamic.length > 0}
        <span class="badge badge-accent badge-sm">{sortedDynamic.length}</span>
      {/if}
    </h2>

    {#if loading}
      <div class="space-y-3">
        {#each Array(3) as _}
          <div class="skeleton h-20 w-full"></div>
        {/each}
      </div>
    {:else if dynamic.length === 0}
      <div class="flex flex-col items-center justify-center py-12">
        <CircleCheck class="w-12 h-12 text-success/30 mb-3" />
        <p class="text-base-content/60 text-sm">No custom variants used</p>
        <p class="text-base-content/50 text-xs mt-1">All requests use preset variants</p>
      </div>
    {:else}
      <!-- Problematic Variants Alert -->
      {#if problematicVariants.length > 0}
        <div class="alert alert-warning mb-4">
          <TriangleAlert class="w-5 h-5 shrink-0" />
          <div class="text-sm">
            <div class="font-semibold">Unusual custom variants detected</div>
            <div class="text-xs mt-1">
              {problematicVariants.length} custom variant(s) may not be optimally configured
            </div>
          </div>
        </div>
      {/if}

      <!-- Custom Variants List with max-height and scroll -->
      <div
        class="space-y-3 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-100"
      >
        {#each displayedVariants as variant}
          {@const isProblematic = problematicVariants.includes(variant)}
          {@const dims = variant.dimensions}

          <div
            class="card bg-base-100 shadow-xs m-2 mb-4"
            class:ring-2={isProblematic}
            class:ring-warning={isProblematic}
          >
            <div class="card-body p-4">
              <div class="flex items-start justify-between gap-3">
                <!-- Variant Info -->
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <h3 class="font-semibold text-sm truncate" title={variant.name}>
                      {variant.name}
                    </h3>
                    <span class="badge badge-accent badge-xs shrink-0">Custom</span>
                    {#if isProblematic}
                      <span class="badge badge-warning badge-xs shrink-0">
                        <TriangleAlert class="w-3 h-3" />
                      </span>
                    {/if}
                  </div>

                  <p class="text-xs text-base-content/60 mb-2">
                    {#if dims?.width && dims?.height}
                      {dims.width}×{dims.height}px
                    {:else if dims?.width}
                      {dims.width}px width
                    {:else if dims?.height}
                      {dims.height}px height
                    {:else}
                      Custom dimensions
                    {/if}
                  </p>

                  <!-- Stats Grid -->
                  <div class="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <p class="text-base-content/50">Requests</p>
                      <p class="font-semibold">{formatNumber(variant.requests)}</p>
                    </div>
                    <div>
                      <p class="text-base-content/50">Bandwidth</p>
                      <p class="font-semibold">{formatBytes(variant.bandwidth)}</p>
                    </div>
                    <div>
                      <p class="text-base-content/50">Avg Size</p>
                      <p class="font-semibold">{formatBytes(variant.avgBytesPerRequest)}</p>
                    </div>
                  </div>
                </div>

                <!-- Usage Percentage -->
                <div class="text-right shrink-0">
                  <p class="text-2xl font-bold">
                    {variant.requestsPercent.toFixed(1)}<span class="text-sm">%</span>
                  </p>
                  <p class="text-xs text-base-content/50">of requests</p>
                </div>
              </div>

              <!-- Warning Message for Problematic Variants -->
              {#if isProblematic}
                <div class="mt-3 pt-3 border-t border-base-content/10">
                  <p class="text-xs text-warning">
                    {#if !dims?.width && !dims?.height}
                      ⚠ Unable to parse dimensions. Consider using standard naming (e.g., w512,
                      w1024).
                    {:else if (dims.width && dims.width > 2048) || (dims.height && dims.height > 2048)}
                      ⚠ Very large dimensions detected. This may impact performance.
                    {/if}
                  </p>
                </div>
              {/if}
            </div>
          </div>
        {/each}
      </div>

      <!-- Load More/Show Less Buttons -->
      {#if hasMore || displayCount > 6}
        <div class="flex gap-2 mt-4">
          {#if hasMore}
            <button class="btn btn-sm btn-ghost flex-1" onclick={loadMore}>
              <ChevronDown class="w-4 h-4" />
              Load More ({Math.min(itemsPerLoad, remainingCount)} of {remainingCount})
            </button>
          {/if}
          {#if displayCount > 6}
            <button class="btn btn-sm btn-ghost flex-1" onclick={showLess}>
              <ChevronUp class="w-4 h-4" />
              Show Less
            </button>
          {/if}
        </div>
      {/if}
    {/if}
  </div>
</div>
