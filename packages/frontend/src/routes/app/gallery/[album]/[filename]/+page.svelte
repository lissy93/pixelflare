<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { Trash2, Pencil, Album } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import CopyInput from '$lib/components/ui/CopyInput.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import { listImages, deleteImage, updateImage, listTags } from '$lib/api/client';
  import { formatDateTime, formatBytes } from '$lib/utils/format';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource, TagResource } from '$shared/types';
  import { LICENSES, VISIBILITY_OPTIONS, EXPIRATION_OPTIONS } from '@pixflare/config';
  import { EMBED_FORMATS, formatEmbedCode } from '$lib/utils/embedCodes';

  const album = $page.params.album;
  const filename = $page.params.filename;

  // Define size options with friendly names
  const SIZE_OPTIONS = [
    { value: null, label: 'Original — Full resolution' },
    { value: 'w128', label: 'Tiny — 128px' },
    { value: 'w256', label: 'Small — 256px' },
    { value: 'w512', label: 'Medium — 512px' },
    { value: 'w1024', label: 'Large — 1024px' },
    { value: 'w1536', label: 'X-Large — 1536px' },
    { value: 'w2048', label: 'XX-Large — 2048px' },
    { value: 'thumb', label: 'Thumbnail — 128×128' },
    { value: 'og-image', label: 'Social — 1200×630' },
  ];

  let loading = $state(true);
  let image = $state<ImageResource | null>(null);
  let tags = $state<TagResource[]>([]);
  let selectedSize = $state<string | null>(null);
  let embedFormat = $state('url');
  let showDeleteDialog = $state(false);
  let showEditModal = $state(false);

  // Create a performant tags map for O(1) color lookups
  let tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  onMount(async () => {
    try {
      // Find the image by album and filename
      // Use a reasonable limit since we're filtering client-side
      const [imagesRes, tagsRes] = await Promise.all([
        listImages({ album, limit: 200 }),
        listTags()
      ]);

      const found = imagesRes.data.find(img => img.filename === filename);

      if (!found) {
        toast.error('Image not found');
        goto('/app/images');
        return;
      }

      image = found;
      tags = tagsRes.data;
    } catch (err) {
      console.error('Gallery page error:', err);
      handleError(err, {
        operation: 'Load image details',
        component: 'GalleryImagePage'
      });
      toast.fromError(err);
      // On error, redirect to images list
      goto('/app/images');
    } finally {
      loading = false;
    }
  });

  // Get the URL for the selected size
  function getImageUrl(baseUrl: string): string {
    if (!selectedSize) return baseUrl;
    // Append variant to URL path
    return `${baseUrl}/${selectedSize}`;
  }

  function openEditModal() {
    showEditModal = true;
  }

  async function handleEditSave(data: { tags: string[]; alt: string }) {
    if (!image) return;

    try {
      await updateImage(image.id, {
        tags: data.tags,
        alt: data.alt
      });

      // Update local image state to reflect changes
      image = {
        ...image,
        tags: data.tags,
        alt: data.alt
      };

      toast.success('Image updated successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Update image',
        component: 'GalleryImagePage'
      });
      toast.fromError(err);
      throw err; // Re-throw so modal knows save failed
    }
  }

  function handleEditCancel() {
    showEditModal = false;
  }

  function openDeleteDialog() {
    showDeleteDialog = true;
  }

  async function confirmDelete() {
    if (!image) return;

    try {
      await deleteImage(image.id);
      toast.success('Image deleted successfully');
      goto('/app/images');
    } catch (err) {
      handleError(err, {
        operation: 'Delete image',
        component: 'GalleryImagePage'
      });
      toast.fromError(err);
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }

  // Helper functions to get friendly names
  function getLicenseName(key: string): string {
    return LICENSES.find(l => l.key === key)?.name || key;
  }

  function getVisibilityName(key: string): string {
    return VISIBILITY_OPTIONS.find(v => v.key === key)?.name || key;
  }

  function getExpirationName(key: string | null): string {
    if (!key) return 'Never';
    return EXPIRATION_OPTIONS.find(e => e.key === key)?.name || key;
  }

  const embedCode = $derived.by(() => {
    if (!image) return '';
    const url = getImageUrl(image.urls.default);
    const alt = image.alt || image.filename;
    return formatEmbedCode(url, embedFormat, alt);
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
          <a href="/app/gallery/{image.album}" class="badge badge-primary gap-1 hover:badge-primary hover:brightness-110 transition-all">
            <Album class="w-3 h-3" />
            {image.album}
          </a>
          {#each image.tags as tag (tag)}
            <TagChip {tag} color={tagsMap.get(tag)?.color} />
          {/each}
        </div>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-info" onclick={openEditModal}>
          <Pencil class="w-4 h-4" />
          Edit
        </button>
        <button class="btn btn-error" onclick={openDeleteDialog}>
          <Trash2 class="w-4 h-4" />
          Delete
        </button>
      </div>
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
              {#if image.info.content_type}
                <div class="flex justify-between">
                  <dt class="opacity-70">Content Type</dt>
                  <dd>{image.info.content_type}</dd>
                </div>
              {/if}
              <div class="flex justify-between">
                <dt class="opacity-70">License</dt>
                <dd>{getLicenseName(image.license)}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="opacity-70">Visibility</dt>
                <dd>{getVisibilityName(image.visibility)}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="opacity-70">Expiration</dt>
                <dd>{getExpirationName(image.expiration_date)}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="opacity-70">NSFW</dt>
                <dd>
                  {#if image.nsfw}
                    <span class="badge badge-warning badge-sm">Yes</span>
                  {:else}
                    <span class="badge badge-ghost badge-sm">No</span>
                  {/if}
                </dd>
              </div>
              {#if image.alt}
                <div class="flex justify-between gap-2">
                  <dt class="opacity-70">Alt Text</dt>
                  <dd class="text-right">{image.alt}</dd>
                </div>
              {/if}
            </dl>
          </div>
        </div>

        <div class="card bg-base-200 shadow-lg">
          <div class="card-body">
            <h2 class="card-title mb-4">Embed Codes</h2>

            <!-- Size Selector -->
            <Select
              bind:value={selectedSize}
              options={SIZE_OPTIONS}
              label="Image Size"
              id="size-select"
            />

            <!-- Embed Format Selector -->
            <Select
              bind:value={embedFormat}
              options={EMBED_FORMATS}
              label="Embed Format"
              id="embed-format-select"
            />

            <!-- Embed Code -->
            <div class="mt-6">
              <CopyInput
                value={embedCode}
                label={EMBED_FORMATS.find(f => f.value === embedFormat)?.label || 'Embed Code'}
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
{/if}

<!-- Edit Image Modal -->
<EditImageModal
  bind:isOpen={showEditModal}
  image={image}
  onSave={handleEditSave}
  onCancel={handleEditCancel}
/>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Image?"
  message="Are you sure you want to delete '{image?.filename}'? This action cannot be undone."
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
