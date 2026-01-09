<script lang="ts">
  import { page } from '$app/stores';
  import { User, House, UserRoundSearch } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
  import ProfileHeader from '$lib/components/public-profile/ProfileHeader.svelte';
  import PublicAlbums from '$lib/components/public-profile/PublicAlbums.svelte';
  import PublicImages from '$lib/components/public-profile/PublicImages.svelte';
  import {
    createPersonSchema,
    createProfilePageSchema,
    createBreadcrumbSchema,
    schemasToHtml,
  } from '$lib/utils/structured-data';
  import type { AlbumResource, ImageResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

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

  const currentUrl = $derived($page.url.href);

  const personSchema = $derived(
    createPersonSchema({
      name: displayName,
      username: profile.owner,
      url: currentUrl,
      imageUrl: profileImage || undefined,
      bio: profile.bio || undefined,
      website: profile.website || undefined,
      githubUrl: githubUrl || undefined,
    })
  );

  const profilePageSchema = $derived(createProfilePageSchema(personSchema));

  const breadcrumbSchema = $derived(
    createBreadcrumbSchema([
      { name: 'Home', url: $page.url.origin },
      { name: displayName, url: currentUrl },
    ])
  );

  // Safe to use @html here: JSON.stringify() escapes all dangerous characters
  // JSON-LD context cannot execute scripts, only contains structured data
  const structuredDataHtml = $derived(schemasToHtml([profilePageSchema, breadcrumbSchema]));
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html structuredDataHtml}
</svelte:head>

<PageMeta
  route="public-profile"
  dynamic={{
    displayName,
    username: profile.owner,
    albumCount: profile.public_albums_count,
    imageCount: profile.public_images_count,
    bio: profile.bio || '',
  }}
  ogContext={{
    imageUrl: profileImage || undefined,
  }}
  profileUsername={profile.owner}
  authorName={displayName}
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
      title={t(m.public_noPublicContent)}
      description={t(m.public_noContentDescription, { name: displayName })}
      actions={[
        { text: t(m.common_backHome), href: '/', icon: House, variant: 'btn-primary' },
        { text: t(m.public_findUser), href: '/u', icon: UserRoundSearch, variant: 'btn-soft' },
      ]}
    />
  {/if}
</div>
