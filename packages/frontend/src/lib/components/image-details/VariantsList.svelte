<script lang="ts">
  import { onMount } from 'svelte';
  import {
    getImageVariants,
    deleteVariant,
    invalidateVariantCache as invalidateCache,
    regenerateVariant,
  } from '$lib/api/client';
  import { formatBytes, formatDate } from '$lib/utils/format';
  import { VARIANT_CONFIG, type VariantPreset } from '@pixflare/config';
  import { Image, Rocket, Eye, Copy, Download, RefreshCw, RotateCcw, Trash2 } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import ContextMenu from '$lib/components/ui/ContextMenu.svelte';
  import type { ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { buildImageUrl } from '$lib/utils/cdn';

  interface Props {
    imageId: string;
    owner: string;
    albumSlug: string;
    filename: string;
    onVariantSelect?: (
      variant: string | null,
      customParams?: Record<string, string | number>
    ) => void;
  }

  const { imageId, owner, albumSlug, filename, onVariantSelect }: Props = $props();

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

  // Context menu state
  let contextMenuOpen = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let selectedVariant = $state<{
    type: 'preset' | 'custom';
    key: string;
    url: string;
  } | null>(null);

  // Delete confirmation state
  let showDeleteConfirm = $state(false);
  let variantToDelete = $state<{ type: 'preset' | 'custom'; key: string } | null>(null);

  onMount(async () => {
    try {
      const data = await getImageVariants(imageId);
      presetVariants = data.preset;
      customVariants = data.custom;
    } catch (err) {
      error = err instanceof Error ? err.message : t(m.variants_loadError);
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

  /**
   * Parse variant string to extract variant name and format
   * Examples:
   * - "w256" -> { name: "w256", format: null }
   * - "w256.webp" -> { name: "w256", format: "webp" }
   * - "thumb.jpg" -> { name: "thumb", format: "jpg" }
   */
  function parseVariantString(variantStr: string): { name: string; format: string | null } {
    const lastDotIndex = variantStr.lastIndexOf('.');
    if (lastDotIndex === -1) {
      return { name: variantStr, format: null };
    }

    const name = variantStr.substring(0, lastDotIndex);
    const format = variantStr.substring(lastDotIndex + 1);

    // Check if this is actually a format extension or just part of the variant name
    const validFormats = ['webp', 'avif', 'png', 'jpg', 'jpeg'];
    if (validFormats.includes(format.toLowerCase())) {
      return { name, format };
    }

    // Not a valid format, treat whole string as variant name
    return { name: variantStr, format: null };
  }

  const hasVariants = $derived(presetVariants.length > 0 || customVariants.length > 0);

  // Build CDN URL for a variant
  function buildVariantUrl(variantKey: string): string {
    return buildImageUrl(owner, albumSlug, filename, variantKey);
  }

  // Context menu handlers
  function handleContextMenu(event: MouseEvent, variantKey: string, type: 'preset' | 'custom') {
    event.preventDefault();
    event.stopPropagation();

    contextMenuPosition = { x: event.clientX, y: event.clientY };
    selectedVariant = {
      type,
      key: variantKey,
      url: buildVariantUrl(variantKey),
    };
    contextMenuOpen = true;
  }

  function closeContextMenu() {
    contextMenuOpen = false;
    selectedVariant = null;
  }

  async function handlePreview() {
    if (!selectedVariant) return;

    // Capture variant data before closing menu
    const variantUrl = selectedVariant.url;
    closeContextMenu();

    // Open popup window
    const width = 800;
    const height = 600;
    const left = (window.innerWidth - width) / 2;
    const top = (window.innerHeight - height) / 2;
    const cacheBustedUrl = `${variantUrl}?t=${Date.now()}`;
    window.open(
      cacheBustedUrl,
      'variant-preview',
      `width=${width},height=${height},left=${left},top=${top}`
    );
  }

  async function handleCopyUrl() {
    if (!selectedVariant) return;

    // Capture variant data before closing menu
    const variantUrl = selectedVariant.url;
    closeContextMenu();

    try {
      await navigator.clipboard.writeText(variantUrl);
      toast.success(t(m.variants_toast_urlCopied));
    } catch (err) {
      handleError(err, { operation: 'Copy variant URL to clipboard' });
    }
  }

  async function handleDownload() {
    if (!selectedVariant) return;

    // Capture variant data before closing menu
    const variantUrl = selectedVariant.url;
    const variantKey = selectedVariant.key;
    closeContextMenu();

    try {
      const link = document.createElement('a');
      link.href = `${variantUrl}?t=${Date.now()}`;
      link.download = `${filename}-${variantKey}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(t(m.variants_toast_downloadStarted));
    } catch (err) {
      handleError(err, { operation: 'Download variant' });
    }
  }

  async function handleInvalidateCache() {
    if (!selectedVariant) return;

    // Capture variant data before closing menu
    const variantKey = selectedVariant.key;
    closeContextMenu();

    try {
      await invalidateCache(imageId, variantKey);
      toast.success(t(m.variants_toast_cacheInvalidated));
    } catch (err) {
      handleError(err, { operation: 'Invalidate variant cache' });
    }
  }

  async function handleRegenerate() {
    if (!selectedVariant) return;

    // Capture variant data before closing menu
    const variantKey = selectedVariant.key;
    closeContextMenu();

    try {
      const result = await regenerateVariant(imageId, variantKey);
      if (result.status === 'queued') {
        toast.success(t(m.variants_toast_regenerationQueued), { duration: 7000 });
      } else {
        toast.info(t(m.variants_toast_customVariantCleared), { duration: 7000 });
      }

      // Don't refresh the variant list immediately - the variant is being regenerated
      // For preset variants, it will reappear when the queue finishes processing
      // For custom variants, the user needs to manually re-request with parameters
    } catch (err) {
      handleError(err, { operation: 'Regenerate variant' });
    }
  }

  function handleDelete() {
    if (!selectedVariant) return;

    // Capture variant data before closing menu
    const variantType = selectedVariant.type;
    const variantKey = selectedVariant.key;
    closeContextMenu();

    variantToDelete = {
      type: variantType,
      key: variantKey,
    };
    showDeleteConfirm = true;
  }

  async function confirmDelete() {
    if (!variantToDelete) return;

    try {
      const result = await deleteVariant(imageId, variantToDelete.key);

      if (variantToDelete.type === 'preset') {
        toast.success(t(m.variants_toast_presetDeleted));
      } else {
        toast.success(t(m.variants_toast_customDeleted, { count: result.customVariantCount || 0 }));
      }

      // Refresh variant list
      const data = await getImageVariants(imageId);
      presetVariants = data.preset;
      customVariants = data.custom;
    } catch (err) {
      handleError(err, { operation: 'Delete variant' });
    } finally {
      showDeleteConfirm = false;
      variantToDelete = null;
    }
  }

  function cancelDelete() {
    showDeleteConfirm = false;
    variantToDelete = null;
  }

  // Context menu items
  const contextMenuItems: ContextMenuItem[] = [
    { label: t(m.common_preview), icon: Eye, action: handlePreview },
    { label: t(m.variants_contextMenu_copyUrl), icon: Copy, action: handleCopyUrl },
    { label: t(m.variants_contextMenu_download), icon: Download, action: handleDownload },
    {
      label: t(m.variants_contextMenu_invalidateCache),
      icon: RefreshCw,
      action: handleInvalidateCache,
      separator: true,
    },
    { label: t(m.variants_contextMenu_regenerate), icon: RotateCcw, action: handleRegenerate },
    {
      label: t(m.common_delete),
      icon: Trash2,
      action: handleDelete,
      danger: true,
      separator: true,
    },
  ];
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
          <p>{t(m.variants_noCachedYet)}</p>
          <p class="text-sm">{t(m.variants_appearAfterRequest)}</p>
        </div>
        <div class="alert alert-info alert-soft gap-2 items-center my-2">
          <Rocket class="w-4 h-4" />
          <div>
            <strong>{t(m.common_tip)}:</strong>
            <span class="text-base-content">{t(m.variants_speedUpLoading)}</span>
          </div>
        </div>
      </div>
    {:else}
      <p class="text-sm italic opacity-70">
        {t(m.variants_description)}
      </p>
      <div class="space-y-6">
        {#if presetVariants.length > 0}
          <div>
            <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
              {t(m.variants_presetVariants)} ({presetVariants.length})
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {#each presetVariants as variant}
                {@const variantInfo = parseVariantString(variant)}
                <button
                  class="btn h-auto py-1 bg-base-100 hover:bg-base-300 transition-colors justify-start flex flex-col gap-1"
                  onclick={() => handleVariantClick(variantInfo.name)}
                  oncontextmenu={(e) => handleContextMenu(e, variant, 'preset')}
                  title={t(m.variants_clickToSelect)}
                >
                  <span class="font-mono text-xs">
                    {variantInfo.name}{#if variantInfo.format}
                      - {variantInfo.format.toUpperCase()}{/if}
                  </span>
                  {#if isValidVariant(variantInfo.name)}
                    <span class="text-xs opacity-60">{VARIANT_CONFIG[variantInfo.name].label}</span>
                  {/if}
                </button>
              {/each}
            </div>
          </div>
        {/if}

        {#if customVariants.length > 0}
          <div>
            <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
              {t(m.variants_customVariants)} ({customVariants.length}/100)
            </h3>
            <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
              {#each customVariants as customVariant}
                <button
                  class="w-full text-left p-3 rounded-lg bg-base-100 hover:bg-base-300 transition-colors"
                  onclick={() => handleCustomVariantClick(customVariant.params)}
                  oncontextmenu={(e) => handleContextMenu(e, customVariant.key, 'custom')}
                  title={t(m.variants_clickToLoad)}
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
    <p class="mt-4 opacity-70">{t(m.common_tip)}: {t(m.variants_rightClickTip)}</p>
  </div>
</div>

<!-- Context Menu -->
<ContextMenu
  items={contextMenuItems}
  bind:isOpen={contextMenuOpen}
  position={contextMenuPosition}
/>

<!-- Delete Confirmation Dialog -->
{#if showDeleteConfirm}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg">{t(m.variants_deleteDialog_title)}</h3>
      <p class="py-4">
        {t(m.variants_deleteDialog_message)}
        <code class="bg-base-300 px-2 py-1 rounded">{variantToDelete?.key}</code>?
      </p>
      <p class="text-sm text-base-content/60 mb-4">
        {t(m.variants_deleteDialog_description)}
      </p>
      <div class="modal-action">
        <button class="btn" onclick={cancelDelete}>{t(m.common_cancel)}</button>
        <button class="btn btn-error" onclick={confirmDelete}>{t(m.common_delete)}</button>
      </div>
    </div>
  </div>
{/if}
