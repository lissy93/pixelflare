<script lang="ts">
  import { page } from '$app/stores';
  import { Album } from 'lucide-svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';

  const status = $page.status;
  const albumSlug = $page.params.album;
</script>

<svelte:head>
  <title>{status === 404 ? 'Album Not Found' : 'Error'} - Pixelflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title="Album Not Found"
    message={`The album "${albumSlug}" could not be found.`}
    icon={Album}
    actions={[
      { label: 'All Albums', href: '/app/albums', variant: 'primary', icon: Album },
      { label: 'All Images', href: '/app/images' },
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
        <a href="/app/albums" class="btn btn-primary">Go Back to Albums</a>
      </div>
    </div>
  </div>
{/if}
