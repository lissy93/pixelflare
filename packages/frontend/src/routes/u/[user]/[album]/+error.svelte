<script lang="ts">
  import { page } from '$app/stores';
  import { Folder, User, Home } from 'lucide-svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';

  const status = $page.status;
  const username = $page.params.user;
  const albumSlug = $page.params.album;
</script>

<svelte:head>
  <title>{status === 404 ? 'Album Not Found' : 'Error'} - Pixflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title="Album Not Found"
    message={`The album "${albumSlug}" could not be found in @${username}'s profile or is not publicly accessible.`}
    icon={Folder}
    actions={[
      { label: `@${username}'s Profile`, href: `/u/${username}`, variant: 'primary', icon: User },
      { label: 'Go Home', href: '/', icon: Home },
    ]}
  />
{:else}
  <div class="flex items-center justify-center min-h-[60vh]">
    <div class="card bg-base-200 shadow-md max-w-md w-full">
      <div class="card-body text-center space-y-4">
        <h2 class="text-2xl font-bold">Error {status}</h2>
        <p class="opacity-70">
          {$page.error?.message || 'An unexpected error occurred while loading this album'}
        </p>
        <div class="flex gap-2 justify-center">
          <a href="/u/{username}" class="btn btn-primary">View Profile</a>
          <a href="/" class="btn btn-ghost">Go Home</a>
        </div>
      </div>
    </div>
  </div>
{/if}
