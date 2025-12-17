<script lang="ts">
  import { onMount } from 'svelte';
  import { getImageVariants } from '$lib/api/client';
  import { formatBytes, formatDate } from '$lib/utils/format';
  import { VARIANT_CONFIG, type VariantPreset } from '@pixflare/config';
  import { Image, Rocket } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    imageId: string;
    onVariantSelect?: (
      variant: string | null,
      customParams?: Record<string, string | number>
    ) => void;
  }

  const { imageId, onVariantSelect }: Props = $props();

  let loading = $state(true);
  let error = $state<string | null>(null);
  let presetVariants = $state<string[]>([]);
  let customVariants = $state<
    Array<{
      key: string;
      params: Record<string, string | number>;
      size: number;
      uploaded: string;
    }>
  >([]);

  onMount(async () => {
    try {
      const data = await getImageVariants(imageId);
      presetVariants = data.preset;
      customVariants = data.custom;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load variants';
    } finally {
      loading = false;
    }
  });

  function handleVariantClick(variant: string) {
    onVariantSelect?.(variant);
  }

  function handleCustomVariantClick(params: Record<string, string | number>) {
    onVariantSelect?.(null, params);
  }

  function formatParams(params: Record<string, string | number>): string {
    return Object.entries(params)
      .map(([key, value]) => `${key}=${value}`)
      .join(', ');
  }

  function isValidVariant(variant: string): variant is VariantPreset {
    return variant in VARIANT_CONFIG;
  }

  const hasVariants = $derived(presetVariants.length > 0 || customVariants.length > 0);
</script>

<div class="card bg-base-200 shadow-lg">
  <div class="card-body">
    <h2 class="card-title">{t(m.image_variants)}</h2>

    {#if loading}
      <div class="flex justify-center py-8">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if error}
      <div class="alert alert-error">
        <span>{error}</span>
      </div>
    {:else if !hasVariants}
      <div
        class="text-center py-8 text-base-content/60 h-full flex flex-col items-center justify-between gap-4"
      >
        <div>
          <Image class="w-12 h-12 mx-auto mb-2 opacity-40" />
          <p>No variants cached yet</p>
          <p class="text-sm">Variants will appear here after first request</p>
        </div>
        <div class="alert alert-info alert-soft gap-2 items-center my-2">
          <Rocket class="w-4 h-4" />
          <div>
            <strong>Tip:</strong>
            <span class="text-base-content"
              >Embedding smaller images will speed up your app load times</span
            >
          </div>
        </div>
      </div>
    {:else}
      <p class="text-sm italic opacity-70">
        These variants have already been generated and are currently cached for fast delivery. Using
        resized/smaller images will speed up your app, and reduce bandwidth.
      </p>
      <div class="space-y-6">
        {#if presetVariants.length > 0}
          <div>
            <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
              Preset Variants ({presetVariants.length})
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {#each presetVariants as variant}
                <button
                  class="btn h-auto py-1 bg-base-100 hover:bg-base-300 transition-colors justify-start flex flex-col gap-1"
                  onclick={() => handleVariantClick(variant)}
                  title="Click to select this variant"
                >
                  <span class="font-mono text-xs">{variant}</span>
                  {#if isValidVariant(variant)}
                    <span class="text-xs opacity-60">{VARIANT_CONFIG[variant].label}</span>
                  {/if}
                </button>
              {/each}
            </div>
          </div>
        {/if}

        {#if customVariants.length > 0}
          <div>
            <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
              Custom Variants ({customVariants.length}/100)
            </h3>
            <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
              {#each customVariants as customVariant}
                <button
                  class="w-full text-left p-3 rounded-lg bg-base-100 hover:bg-base-300 transition-colors"
                  onclick={() => handleCustomVariantClick(customVariant.params)}
                  title="Click to load these parameters"
                >
                  <div class="flex items-start justify-between gap-4">
                    <div class="flex-1 min-w-0">
                      <div class="font-mono text-xs text-primary truncate mb-1">
                        {customVariant.key}
                      </div>
                      <div class="text-xs text-base-content/60">
                        {formatParams(customVariant.params)}
                      </div>
                    </div>
                    <div class="text-right text-xs text-base-content/60 whitespace-nowrap">
                      <div>{formatBytes(customVariant.size)}</div>
                      <div>{formatDate(new Date(customVariant.uploaded))}</div>
                    </div>
                  </div>
                </button>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
