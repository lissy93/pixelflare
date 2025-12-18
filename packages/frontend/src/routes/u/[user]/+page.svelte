<script lang="ts">
  import { onMount } from 'svelte';
  import { User, House, UserRoundSearch } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import ProfileHeader from '$lib/components/public-profile/ProfileHeader.svelte';
  import PublicAlbums from '$lib/components/public-profile/PublicAlbums.svelte';
  import PublicImages from '$lib/components/public-profile/PublicImages.svelte';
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

<div class="space-y-6 mt-2">
  <Breadcrumb items={[{ label: displayName }]} />

  <ProfileHeader {profile} {displayName} {profileImage} {githubUrl} />

  <PublicAlbums {albums} owner={profile.owner} />

  <PublicImages {images} owner={profile.owner} />

  {#if albums.length === 0 && images.length === 0}
    <EmptyState
      icon={User}
      fullWidth
      title="No public content yet"
      description="{displayName} hasn't shared any public albums or images yet. Check back later or explore other creators."
      actions={[
        { text: 'Back Home', href: '/', icon: House, variant: 'btn-primary' },
        { text: 'Find user', href: '/u', icon: UserRoundSearch, variant: 'btn-soft' },
      ]}
    />
  {/if}
</div>
