<script lang="ts">
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import ImageLookupCard from '$lib/components/image-embed/ImageLookupCard.svelte';
  import ImagePreview from '$lib/components/image-embed/ImagePreview.svelte';
  import EmbedCodesSection from '$lib/components/image-details/EmbedCodesSection.svelte';
  import type { ImageResource } from '@pixflare/shared/types';

  let manualImageId = $state<string | null>(null);
  let selectedImage = $state<ImageResource | null>(null);

  // Extract from URL - this is instant and reactive
  const initialImageId = $derived.by(() => {
    const urlParams = $page.url.searchParams;
    const idFromUrl = urlParams.get('id') || urlParams.keys().next().value;
    if (idFromUrl && /^[a-z0-9]{6}$/i.test(idFromUrl)) {
      return idFromUrl.toLowerCase();
    }
    return null;
  });

  // Selected ID is either from URL or manual input - instant derivation
  const selectedImageId = $derived(manualImageId || initialImageId);

  function createMockImage(imageId: string): ImageResource {
    const mockUrl =
      typeof window !== 'undefined'
        ? `${window.location.protocol}//${window.location.host}/i/${imageId}`
        : `/i/${imageId}`;

    return {
      id: imageId,
      owner: 'unknown',
      album: 'unknown',
      filename: `${imageId}.jpg`,
      alt: null,
      urls: { default: mockUrl, variants: {}, original: '' },
      upload: null,
      info: { content_type: null, size_bytes: null, width: null, height: null },
      status: { uploaded: false, is_encrypted: false, deleted_at: null, variants_ready: [] },
      visibility: 'private',
      permission: 'private',
      nsfw: false,
      license: '',
      expiration_date: null,
      is_private: true,
      is_favourited: false,
      tags: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  const onImageStarted = (imageId: string) => {
    manualImageId = imageId;
    selectedImage = null;
    const url = new URL($page.url);
    url.searchParams.set('id', imageId);
    goto(url.toString(), { replaceState: true, noScroll: true, keepFocus: true });
  };

  const onImageFetched = (image: ImageResource) => {
    selectedImage = image;
  };

  const onImageError = () => {
    selectedImage = null;
    // Clear the URL parameter to hide components
    const url = new URL($page.url);
    url.searchParams.delete('id');
    goto(url.toString(), { replaceState: true, noScroll: true, keepFocus: true });
  };
</script>

<PageMeta route="image-embed-lookup" />

<div class="min-h-[60vh] flex items-center justify-center">
  <div class="flex flex-col xl:flex-row justify-center items-center xl:items-stretch gap-6 w-full">
    <div class="flex-1 w-full max-w-2xl">
      <ImageLookupCard
        {onImageStarted}
        {onImageFetched}
        {onImageError}
        initialId={initialImageId}
      />
    </div>

    {#if selectedImageId}
      <div class="flex-1 w-full max-w-2xl">
        <EmbedCodesSection
          image={selectedImage || createMockImage(selectedImageId)}
          simpleView
          idOnlyMode
        />
      </div>
      <div class="flex-1 w-full max-w-2xl">
        <ImagePreview image={selectedImage} id={selectedImageId} loading={!selectedImage} />
      </div>
    {/if}
  </div>
</div>
