<script lang="ts">
  import { onMount } from 'svelte';
  import { User, Folder, Image, Globe, Github } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ProgressiveImage from '$lib/components/ui/ProgressiveImage.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import {
    createPersonSchema,
    createBreadcrumbSchema,
    injectStructuredData,
  } from '$lib/utils/structured-data';
  import type { AlbumResource, ImageResource } from '@pixflare/shared/types';

  const { data } = $props();

  const profile = $derived(data.profile);
  const albums = $derived(data.albums as AlbumResource[]);
  const images = $derived(data.images as ImageResource[]);

  const profileImage = $derived.by(() => {
    if (profile.profile_picture) return profile.profile_picture;
    return null;
  });

  const displayName = $derived.by(() => {
    return profile.name || profile.owner;
  });

  const githubUrl = $derived.by(() => {
    if (!profile.github) return null;
    if (profile.github.startsWith('http')) return profile.github;
    return `https://github.com/${profile.github}`;
  });

  const currentUrl = $derived.by(() => {
    if (typeof window !== 'undefined') {
      return window.location.href;
    }
    return `https://pixflare.cc/u/${profile.owner}`;
  });

  onMount(() => {
    const personSchema = createPersonSchema({
      name: displayName,
      username: profile.owner,
      url: currentUrl,
      imageUrl: profileImage || undefined,
      bio: profile.bio || undefined,
      website: profile.website || undefined,
      githubUrl: githubUrl || undefined,
    });

    const breadcrumbSchema = createBreadcrumbSchema([
      { name: 'Home', url: `${window.location.origin}/` },
      { name: displayName, url: currentUrl },
    ]);

    injectStructuredData(personSchema);
    injectStructuredData(breadcrumbSchema);
  });
</script>

<PageMeta
  route="public-profile"
  dynamic={{
    displayName,
    username: profile.owner,
    albumCount: profile.public_albums_count,
    imageCount: profile.public_images_count,
  }}
  ogContext={{
    imageUrl: profileImage || undefined,
  }}
/>

<div class="space-y-6">
  <!-- Breadcrumb -->
  <Breadcrumb items={[{ label: displayName }]} />

  <!-- Profile Header -->
  <section aria-label="Profile information" class="card bg-base-200">
    <div class="card-body">
      <div class="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <!-- Avatar -->
        {#if profileImage}
          <div class="avatar">
            <div
              class="w-24 h-24 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2"
            >
              <img src={profileImage} alt={displayName} />
            </div>
          </div>
        {:else}
          <div class="avatar placeholder">
            <div
              class="bg-neutral text-neutral-content rounded-full w-24 h-24 flex items-center justify-center"
            >
              <User class="w-12 h-12" />
            </div>
          </div>
        {/if}

        <!-- Profile Info -->
        <div class="flex-1 space-y-2">
          <h1 class="text-3xl font-bold">{displayName}</h1>
          <p class="text-sm opacity-70">@{profile.owner}</p>

          {#if profile.bio}
            <p class="text-base opacity-90 mt-2">{profile.bio}</p>
          {/if}

          <!-- Links -->
          <div class="flex flex-wrap gap-4 mt-4">
            {#if profile.website}
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-sm btn-ghost gap-2"
              >
                <Globe class="w-4 h-4" />
                Website
              </a>
            {/if}

            {#if githubUrl}
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-sm btn-ghost gap-2"
              >
                <Github class="w-4 h-4" />
                GitHub
              </a>
            {/if}
          </div>

          <!-- Stats -->
          <div class="flex gap-6 mt-4 text-sm">
            <div class="flex items-center gap-2">
              <Folder class="w-4 h-4 opacity-70" />
              <span><strong>{profile.public_albums_count}</strong> public albums</span>
            </div>
            <div class="flex items-center gap-2">
              <Image class="w-4 h-4 opacity-70" />
              <span><strong>{profile.public_images_count}</strong> public images</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Public Albums -->
  {#if albums.length > 0}
    <section aria-labelledby="albums-heading" class="space-y-4">
      <h2 id="albums-heading" class="text-2xl font-bold flex items-center gap-2">
        <Folder class="w-6 h-6" />
        Public Albums
      </h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each albums as album (album.album)}
          <a
            href="/u/{profile.owner}/{album.album}"
            class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow"
          >
            <div class="card-body flex-row items-start gap-4">
              <div class="p-3 bg-primary text-primary-content rounded-lg">
                <Folder class="w-6 h-6" />
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="font-semibold truncate">{album.title}</h3>
                {#if album.description}
                  <p class="text-sm opacity-70 line-clamp-2 mt-1">{album.description}</p>
                {/if}
                <div class="text-xs opacity-70 mt-2">
                  {album.count} images
                </div>
              </div>
            </div>
          </a>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Public Images -->
  {#if images.length > 0}
    <section aria-labelledby="images-heading" class="space-y-4">
      <h2 id="images-heading" class="text-2xl font-bold flex items-center gap-2">
        <Image class="w-6 h-6" />
        Public Images
      </h2>
      <div class="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {#each images as image (image.id)}
          <a
            href="/u/{profile.owner}/{image.album}/{image.filename}"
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
  {/if}

  <!-- Empty State -->
  {#if albums.length === 0 && images.length === 0}
    <EmptyState
      icon={User}
      title="No public content yet"
      description="{displayName} hasn't shared any public albums or images yet. Check back later or explore other creators."
      actions={[
        { text: 'Explore Public Content', href: '/explore', icon: Globe, variant: 'btn-primary' },
      ]}
    />
  {/if}
</div>
