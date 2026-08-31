<script lang="ts">
  import { page } from '$app/stores';
  import { Folder, User, Home } from '@lucide/svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';
  import { t, m } from '$lib/utils/language';

  const status = $page.status;
  const username = $page.params.user;
  const albumSlug = $page.params.album;
</script>

<svelte:head>
  <title>{status === 404 ? t(m.public_albumNotFound) : 'Error'} - Pixflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title={t(m.public_albumNotFound)}
    message={`The album "${albumSlug}" could not be found in @${username}'s profile or is not publicly accessible.`}
    icon={Folder}
    actions={[
      { label: `@${username}'s Profile`, href: `/u/${username}`, variant: 'primary', icon: User },
      { label: t(m.common_goHome), href: '/', icon: Home },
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
          <a href="/u/{username}" class="btn btn-primary">{t(m.common_viewProfile)}</a>
          <a href="/" class="btn btn-ghost">{t(m.common_goHome)}</a>
        </div>
      </div>
    </div>
  </div>
{/if}
