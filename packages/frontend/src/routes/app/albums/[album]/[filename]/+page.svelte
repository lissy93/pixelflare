<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { Trash2, Pencil, Album, ClipboardCopy, ImageDown } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import ImagePreview from '$lib/components/image-details/ImagePreview.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import ImageDetailsSection from '$lib/components/image-details/ImageDetailsSection.svelte';
  import ExifViewer from '$lib/components/image-details/ExifViewer.svelte';
  import { listImages, deleteImage, updateImage, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource, TagResource } from '$shared/types';

  const album = $page.params.album;
  const filename = $page.params.filename;

  let loading = $state(true);
  let image = $state<ImageResource | null>(null);
  let tags = $state<TagResource[]>([]);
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

  async function copyUrl() {
    if (!image) return;

    try {
      await navigator.clipboard.writeText(image.urls.default);
      toast.success('URL copied to clipboard');
    } catch (err) {
      console.error('Failed to copy URL:', err);
      toast.error('Failed to copy URL');
    }
  }

  async function downloadImage() {
    if (!image) return;

    try {
      // Fetch image as blob to work around CORS download restrictions
      const response = await fetch(image.urls.default);
      const blob = await response.blob();

      // Create object URL from blob
      const blobUrl = URL.createObjectURL(blob);

      // Create temporary anchor element
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = image.filename;

      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up object URL
      URL.revokeObjectURL(blobUrl);

      toast.success('Download started');
    } catch (err) {
      console.error('Failed to download image:', err);
      toast.error('Failed to download image');
    }
  }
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
          <a href="/app/albums/{image.album}" class="badge badge-primary gap-1 hover:badge-primary hover:brightness-110 transition-all">
            <Album class="w-3 h-3" />
            {image.album}
          </a>
          {#each image.tags as tag (tag)}
            <TagChip {tag} color={tagsMap.get(tag)?.color} />
          {/each}
        </div>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-primary" onclick={copyUrl}>
          <ClipboardCopy class="w-4 h-4" />
          Copy URL
        </button>
        <button class="btn btn-accent" onclick={downloadImage}>
          <ImageDown class="w-4 h-4" />
          Download
        </button>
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
      <ImagePreview {image} />

      <!-- Details -->
      <div class="space-y-4">
        <!-- Embed Codes -->
        <EmbedCodesSection {image} />

        <!-- Image Details -->
        <ImageDetailsSection {image} />

        <!-- EXIF Metadata -->
        <ExifViewer {image} />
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
