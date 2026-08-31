<script lang="ts">
  import { page } from '$app/stores';
  import { Album } from '@lucide/svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';
  import { t, m } from '$lib/utils/language';

  const status = $page.status;
  const albumSlug = $page.params.album;
</script>

<svelte:head>
  <title>{status === 404 ? t(m.albums_notFound) : 'Error'} - Pixelflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title={t(m.albums_notFound)}
    message={`The album "${albumSlug}" could not be found.`}
    icon={Album}
    actions={[
      { label: t(m.albums_all), href: '/app/albums', variant: 'primary', icon: Album },
      { label: t(m.images_all), href: '/app/images' },
    ]}
  />
{:else}
  <!-- Fallback for other errors -->
  <div class="flex items-center justify-center min-h-[60vh]">
    <div class="card bg-base-200 shadow-md max-w-md w-full">
      <div class="card-body text-center space-y-4">
        <h2 class="text-2xl font-bold">Error {status}</h2>
        <p class="opacity-70">
          {$page.error?.message || 'An unexpected error occurred'}
        </p>
        <a href="/app/albums" class="btn btn-primary">{t(m.albums_goBackToAlbums)}</a>
      </div>
    </div>
  </div>
{/if}
