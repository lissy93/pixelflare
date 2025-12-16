<script lang="ts">
  import { onMount } from 'svelte';
  import { Folder, Image, User, Home } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ProgressiveImage from '$lib/components/ui/ProgressiveImage.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import {
    createImageGallerySchema,
    createBreadcrumbSchema,
    injectStructuredData,
  } from '$lib/utils/structured-data';
  import type { ImageResource } from '@pixflare/shared/types';

  const { data } = $props();

  const album = $derived(data.album);
  const images = $derived(data.images as ImageResource[]);
  const profile = $derived(data.profile);
  const owner = $derived(data.owner);

  const displayName = $derived.by(() => {
    return profile.name || profile.owner;
  });

  const currentUrl = $derived.by(() => {
    if (typeof window !== 'undefined') {
      return window.location.href;
    }
    return `https://pixflare.cc/u/${owner}/${album.album}`;
  });

  const firstImageUrl = $derived.by(() => {
    if (images.length > 0) {
      return images[0].urls.variants.w512 || images[0].urls.default;
    }
    return undefined;
  });

  onMount(() => {
    const gallerySchema = createImageGallerySchema({
      title: album.title,
      description: album.description || undefined,
      url: currentUrl,
      creatorName: displayName,
      creatorUrl: `${window.location.origin}/u/${owner}`,
      imageCount: images.length,
      datePublished: album.created_at,
    });

    const breadcrumbSchema = createBreadcrumbSchema([
      { name: 'Home', url: `${window.location.origin}/` },
      { name: displayName, url: `${window.location.origin}/u/${owner}` },
      { name: album.title, url: currentUrl },
    ]);

    injectStructuredData(gallerySchema);
    injectStructuredData(breadcrumbSchema);
  });
</script>

<PageMeta
  route="public-album"
  dynamic={{
    albumTitle: album.title,
    displayName,
    imageCount: images.length,
  }}
  ogContext={{
    imageUrl: firstImageUrl,
  }}
/>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <Breadcrumb items={[{ label: displayName, href: `/u/${owner}` }, { label: album.title }]} />

  <!-- Album Header -->
  <section aria-label="Album information" class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-start gap-4">
        <div class="p-3 bg-primary text-primary-content rounded-lg">
          <Folder class="w-8 h-8" />
        </div>
        <div class="flex-1">
          <h1 class="text-3xl font-bold">{album.title}</h1>
          <p class="text-sm opacity-70 mt-1">
            by <a href="/u/{owner}" class="link">{displayName}</a>
          </p>
          {#if album.description}
            <p class="mt-3 opacity-90">{album.description}</p>
          {/if}
          <div class="flex gap-6 mt-4 text-sm opacity-70">
            <div class="flex items-center gap-2">
              <Image class="w-4 h-4" />
              <span>{images.length} images</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Images Grid -->
  {#if images.length > 0}
    <section aria-labelledby="images-heading">
      <h2 id="images-heading" class="sr-only">Album images</h2>
      <div class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {#each images as image (image.id)}
          <a
            href="/u/{owner}/{album.album}/{image.filename}"
            class="card bg-base-200 shadow-lg hover:shadow-xl transition-all overflow-hidden group"
          >
            <ProgressiveImage
              src={image.urls.variants.w512 || image.urls.default}
              alt={image.alt || image.filename}
              thumbnailSrc={image.urls.variants.w256}
              width={image.info.width || undefined}
              height={image.info.height || undefined}
              class="transition-transform duration-300 group-hover:scale-105"
              aspectRatio="16/9"
            />
            <div class="card-body p-3">
              <p class="text-sm font-medium truncate">{image.filename}</p>
              {#if image.alt}
                <p class="text-xs opacity-70 line-clamp-2">{image.alt}</p>
              {/if}
            </div>
          </a>
        {/each}
      </div>
    </section>
  {:else}
    <EmptyState
      icon={Image}
      title="No images yet"
      description="This album doesn't have any public images yet. Check out the creator's other albums or explore more content."
      actions={[
        {
          text: `View @${owner}'s Profile`,
          href: `/u/${owner}`,
          icon: User,
          variant: 'btn-primary',
        },
        { text: 'Go Home', href: '/', icon: Home, variant: 'btn-ghost' },
      ]}
    />
  {/if}
</div>
