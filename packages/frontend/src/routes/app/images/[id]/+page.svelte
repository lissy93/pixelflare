<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { Copy, Trash2 } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import { getImage, deleteImage } from '$lib/api/client';
  import { formatDateTime, formatBytes, copyToClipboard } from '$lib/utils/format';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource } from '$shared/types';

  const imageId = $page.params.id;
  let loading = $state(true);
  let image = $state<ImageResource | null>(null);
  let copied = $state(false);
  let activeTab = $state(0);

  onMount(async () => {
    await tick();
    console.log('Loading image with ID:', imageId);
    try {
      image = await getImage(imageId);
    } catch (err) {
      handleError(err, {
        operation: 'Load image details',
        component: 'ImageDetailPage'
      });
      toast.fromError(err);
    } finally {
      loading = false;
    }
  });

  async function handleCopy(text: string) {
    const success = await copyToClipboard(text);
    if (success) {
      copied = true;
      toast.success('Copied to clipboard');
      setTimeout(() => copied = false, 2000);
    } else {
      toast.error('Failed to copy to clipboard');
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this image? This action cannot be undone.')) return;

    try {
      await deleteImage(imageId);
      toast.success('Image deleted successfully');
      goto('/app/images');
    } catch (err) {
      handleError(err, {
        operation: 'Delete image',
        component: 'ImageDetailPage'
      });
      toast.fromError(err);
    }
  }

  const embedCodes = $derived.by(() => {
    if (!image) return [];
    return [
      { label: 'Direct URL', value: image.urls.default },
      { label: 'Markdown', value: `![${image.alt || image.filename}](${image.urls.default})` },
      { label: 'HTML', value: `<img src="${image.urls.default}" alt="${image.alt || image.filename}" />` }
    ];
  });
</script>

<svelte:head>
  <title>{image?.filename || 'Image'} - PixelFlare CDN</title>
</svelte:head>



{#if loading}
  <LoadingSpinner />
{:else if !image}
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body text-center">
      <p class="opacity-70">Image not found</p>
    </div>
  </div>
{:else}
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold mb-1">{image.filename}</h1>
        <div class="flex items-center gap-2">
          <span class="badge badge-primary">{image.album}</span>
          {#each image.tags as tag}
            <span class="badge badge-ghost">{tag}</span>
          {/each}
        </div>
      </div>
      <button class="btn btn-error" onclick={handleDelete}>
        <Trash2 class="w-4 h-4" />
        Delete
      </button>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Image Preview -->
      <div class="card bg-base-200 shadow-lg">
        <figure class="p-4">
          <img
            src={image.urls.default}
            alt={image.alt || image.filename}
            class="w-full rounded-lg"
          />
        </figure>
      </div>

      <!-- Details -->
      <div class="space-y-4">
        <div class="card bg-base-200 shadow-lg">
          <div class="card-body">
            <h2 class="card-title">Details</h2>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="opacity-70">Image ID</dt>
                <dd class="font-mono">{image.id}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="opacity-70">Created</dt>
                <dd>{formatDateTime(image.created_at)}</dd>
              </div>
              {#if image.info.size_bytes}
                <div class="flex justify-between">
                  <dt class="opacity-70">Size</dt>
                  <dd>{formatBytes(image.info.size_bytes)}</dd>
                </div>
              {/if}
              {#if image.info.width && image.info.height}
                <div class="flex justify-between">
                  <dt class="opacity-70">Dimensions</dt>
                  <dd>{image.info.width} × {image.info.height}</dd>
                </div>
              {/if}
            </dl>
          </div>
        </div>

        <div class="card bg-base-200 shadow-lg">
          <div class="card-body">
            <h2 class="card-title">Embed Codes</h2>

            <div role="tablist" class="tabs tabs-boxed">
              {#each embedCodes as embed, i}
                <button
                  role="tab"
                  class="tab"
                  class:tab-active={activeTab === i}
                  onclick={() => activeTab = i}
                >
                  {embed.label}
                </button>
              {/each}
            </div>

            <div class="mt-4">
              {#each embedCodes as embed, i}
                {#if activeTab === i}
                  <div class="flex gap-2">
                    <input
                      type="text"
                      value={embed.value}
                      readonly
                      class="input input-bordered flex-1 font-mono text-sm"
                    />
                    <button class="btn btn-ghost" onclick={() => handleCopy(embed.value)}>
                      <Copy class="w-4 h-4" />
                    </button>
                  </div>
                {/if}
              {/each}
            </div>

            {#if copied}
              <p class="mt-2 text-sm text-success">Copied to clipboard!</p>
            {/if}
          </div>
        </div>

        {#if Object.keys(image.urls.variants).length > 0}
          <div class="card bg-base-200 shadow-lg">
            <div class="card-body">
              <h2 class="card-title">
                Variants ({image.status.variants_ready.length})
              </h2>
              <div class="space-y-2">
                {#each Object.entries(image.urls.variants) as [variant, url]}
                  <div class="flex items-center justify-between text-sm">
                    <span class="font-mono">{variant}</span>
                    <button class="btn btn-xs btn-ghost" onclick={() => handleCopy(url)}>
                      Copy URL
                    </button>
                  </div>
                {/each}
              </div>
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
