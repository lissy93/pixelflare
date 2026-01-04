<script lang="ts">
  import { page } from '$app/stores';
  import { Folder, Image, User, Home } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import PublicImageCard from '$lib/components/public-profile/PublicImageCard.svelte';
  import {
    createCollectionPageSchema,
    createItemListSchema,
    createBreadcrumbSchema,
    schemasToHtml,
  } from '$lib/utils/structured-data';
  import type { ImageResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  const { data } = $props();

  const album = $derived(data.album);
  const images = $derived(data.images as ImageResource[]);
  const profile = $derived(data.profile);
  const owner = $derived(data.owner);

  const displayName = $derived.by(() => {
    return profile.name || profile.owner;
  });

  const currentUrl = $derived($page.url.href);

  const firstImageUrl = $derived.by(() => {
    if (images.length > 0) {
      return images[0].urls.variants.w512 || images[0].urls.default;
    }
    return undefined;
  });

  const itemList = $derived(
    images.length > 0
      ? createItemListSchema({
          images: images.map((img) => ({
            filename: img.filename,
            pageUrl: `${$page.url.origin}/u/${owner}/${album.album}/${img.filename}`,
            imageUrl: img.urls.default,
            thumbnailUrl: img.urls.variants.w256 || img.urls.default,
          })),
        })
      : undefined
  );

  const collectionSchema = $derived(
    createCollectionPageSchema({
      title: album.title,
      description: album.description || undefined,
      url: currentUrl,
      creatorName: displayName,
      creatorUrl: `${$page.url.origin}/u/${owner}`,
      datePublished: album.created_at,
      dateModified: album.updated_at,
      itemList,
    })
  );

  const breadcrumbSchema = $derived(
    createBreadcrumbSchema([
      { name: 'Home', url: $page.url.origin },
      { name: displayName, url: `${$page.url.origin}/u/${owner}` },
      { name: album.title, url: currentUrl },
    ])
  );

  // Safe to use @html here: JSON.stringify() escapes all dangerous characters
  // JSON-LD context cannot execute scripts, only contains structured data
  const structuredDataHtml = $derived(schemasToHtml([collectionSchema, breadcrumbSchema]));
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html structuredDataHtml}
</svelte:head>

<PageMeta
  route="public-album"
  dynamic={{
    albumTitle: album.title,
    displayName,
    imageCount: images.length,
    description: album.description || '',
  }}
  ogContext={{
    imageUrl: firstImageUrl,
  }}
  publishedTime={album.created_at}
  modifiedTime={album.updated_at}
  authorName={displayName}
  authorUrl={`${$page.url.origin}/u/${owner}`}
/>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <Breadcrumb items={[{ label: displayName, href: `/u/${owner}` }, { label: album.title }]} />

  <!-- Album Header -->
  <section aria-label={t(m.public_albumInfo)} class="card bg-base-200">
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
      <h2 id="images-heading" class="sr-only">{t(m.public_albumImages)}</h2>
      <div class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {#each images as image (image.id)}
          <PublicImageCard {image} {owner} album={album.album} />
        {/each}
      </div>
    </section>
  {:else}
    <EmptyState
      icon={Image}
      title={t(m.public_noImagesYet)}
      description={t(m.public_noImagesDescription)}
      actions={[
        {
          text: t(m.public_viewUserProfile, { username: owner }),
          href: `/u/${owner}`,
          icon: User,
          variant: 'btn-primary',
        },
        { text: 'Go Home', href: '/', icon: Home, variant: 'btn-ghost' },
      ]}
    />
  {/if}
</div>
