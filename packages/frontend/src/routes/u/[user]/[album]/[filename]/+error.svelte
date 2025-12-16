<script lang="ts">
  import { page } from '$app/stores';
  import { Image as ImageIcon, Folder, User } from 'lucide-svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';

  const status = $page.status;
  const username = $page.params.user;
  const albumSlug = $page.params.album;
  const filename = $page.params.filename;
</script>

<svelte:head>
  <title>{status === 404 ? 'Image Not Found' : 'Error'} - Pixflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title="Image Not Found"
    message={`The image "${filename}" could not be found in the album "${albumSlug}" or is not publicly accessible.`}
    icon={ImageIcon}
    actions={[
      {
        label: 'View Album',
        href: `/u/${username}/${albumSlug}`,
        variant: 'primary',
        icon: Folder,
      },
      { label: `@${username}'s Profile`, href: `/u/${username}`, icon: User },
    ]}
  />
{:else}
  <div class="flex items-center justify-center min-h-[60vh]">
    <div class="card bg-base-200 shadow-md max-w-md w-full">
      <div class="card-body text-center space-y-4">
        <h2 class="text-2xl font-bold">Error {status}</h2>
        <p class="opacity-70">
          {$page.error?.message || 'An unexpected error occurred while loading this image'}
        </p>
        <div class="flex gap-2 justify-center">
          <a href="/u/{username}/{albumSlug}" class="btn btn-primary">View Album</a>
          <a href="/u/{username}" class="btn btn-ghost">View Profile</a>
        </div>
      </div>
    </div>
  </div>
{/if}
