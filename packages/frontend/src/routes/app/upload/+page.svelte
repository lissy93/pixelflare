<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { CloudUpload } from 'lucide-svelte';
  import { createImage, uploadImageFile, listAlbums } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import Input from '$lib/components/form/Input.svelte';
  import Textarea from '$lib/components/form/Textarea.svelte';
  import Select from '$lib/components/form/Select.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import { onMount } from 'svelte';

  let albums = $state<string[]>([]);
  let selectedFile = $state<File | null>(null);
  let filename = $state('');
  let album = $state('images');
  let tags = $state<string[]>([]);
  let alt = $state('');
  let uploading = $state(false);

  // Validation errors
  let errors = $state<{ [key: string]: string }>({});

  onMount(async () => {
    // Set album from URL parameter if provided
    const albumParam = $page.url.searchParams.get('album');
    if (albumParam) {
      album = albumParam;
    }

    try {
      const response = await listAlbums();
      albums = response.data.map(a => a.album);
    } catch (err) {
      handleError(err, {
        operation: 'Load albums',
        component: 'UploadPage'
      });
      // Don't show toast - not critical for upload functionality
    }
  });

  /**
   * Extract image dimensions from File
   */
  async function extractImageMetadata(file: File): Promise<{ width?: number; height?: number }> {
    return new Promise((resolve) => {
      // For SVG, we can't reliably extract dimensions
      if (file.type === 'image/svg+xml') {
        resolve({});
        return;
      }

      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        });
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({});
      };

      img.src = url;
    });
  }

  function handleFileSelect(e: Event) {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];

    if (file) {
      // Validate file
      const maxSize = 100 * 1024 * 1024; // 100MB
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml', 'image/heic'];

      if (!allowedTypes.includes(file.type)) {
        errors.file = 'Please select a valid image file (JPEG, PNG, WebP, AVIF, GIF, SVG, or HEIC)';
        selectedFile = null;
        return;
      }

      if (file.size > maxSize) {
        errors.file = 'File size must be less than 100MB';
        selectedFile = null;
        return;
      }

      selectedFile = file;
      errors.file = '';

      if (!filename) {
        filename = file.name;
      }
    }
  }

  function validateForm(): boolean {
    errors = {};
    let isValid = true;

    if (!selectedFile) {
      errors.file = 'Please select an image file';
      isValid = false;
    }

    if (!filename.trim()) {
      errors.filename = 'Filename is required';
      isValid = false;
    }

    if (!album.trim()) {
      errors.album = 'Album is required';
      isValid = false;
    }

    return isValid;
  }

  async function handleUpload() {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    uploading = true;

    try {
      // Extract image metadata from file
      const metadata = selectedFile ? await extractImageMetadata(selectedFile) : {};

      // Create image metadata
      const imageResponse = await createImage({
        filename: filename.trim(),
        album: album.trim() || 'images',
        tags: tags,
        alt: alt.trim() || undefined,
        width: metadata.width,
        height: metadata.height,
        size_bytes: selectedFile?.size,
        content_type: selectedFile?.type
      });

      // Upload file to signed URL
      if (imageResponse.upload && selectedFile) {
        await uploadImageFile(imageResponse.upload.upload_url, selectedFile);
      }

      toast.success('Image uploaded successfully');
      // Navigate to image detail
      goto(`/app/gallery/${imageResponse.album}/${imageResponse.filename}`);
    } catch (err) {
      handleError(err, {
        operation: 'Upload image',
        component: 'UploadPage'
      });
      toast.fromError(err);
    } finally {
      uploading = false;
    }
  }
</script>

<svelte:head>
  <title>Upload Image - PixelFlare CDN</title>
</svelte:head>

<div class="max-w-2xl mx-auto">
  <div class="mb-8">
    <h1 class="text-3xl font-bold mb-2">
      Upload Image
    </h1>
    <p class="opacity-70">
      Add a new image to your CDN
    </p>
  </div>

  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <form onsubmit={(e) => { e.preventDefault(); handleUpload(); }} class="space-y-6">
        <!-- File Upload -->
        <Input
          id="file"
          label="Image File"
          type="file"
          required
          disabled={uploading}
          error={errors.file}
          hint="Supported formats: JPEG, PNG, WebP, AVIF, GIF, SVG, HEIC (max 100MB)"
          accept="image/*"
          onchange={handleFileSelect}
        />

        <!-- Filename -->
        <Input
          id="filename"
          label="Filename"
          bind:value={filename}
          placeholder="beach-sunset.jpg"
          required
          disabled={uploading}
          error={errors.filename}
        />

        <!-- Album -->
        <Select
          id="album"
          label="Album"
          bind:value={album}
          required
          disabled={uploading}
          error={errors.album}
          hint="Create new albums from the Albums page"
        >
          <option value="images">images (default)</option>
          {#each albums.filter(a => a !== 'images') as albumOption}
            <option value={albumOption}>{albumOption}</option>
          {/each}
        </Select>

        <!-- Tags -->
        <TagInput
          id="tags"
          label="Tags"
          bind:tags
          disabled={uploading}
          hint="Press Enter to add tags, Backspace to remove"
        />

        <!-- Alt Text -->
        <Textarea
          id="alt"
          label="Alt Text"
          bind:value={alt}
          placeholder="Sunset over the beach"
          rows={2}
          disabled={uploading}
          hint="Describe the image for accessibility"
        />

        <div class="flex gap-4">
          <button
            type="submit"
            class="btn btn-primary flex-1"
            disabled={!selectedFile || uploading}
          >
            {#if uploading}
              <span class="loading loading-spinner loading-sm"></span>
              Uploading...
            {:else}
              <CloudUpload class="w-5 h-5" />
              Upload Image
            {/if}
          </button>

          <a href="/app" class="btn btn-ghost">Cancel</a>
        </div>
      </form>
    </div>
  </div>
</div>
