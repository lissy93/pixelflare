<script lang="ts">
  import { page } from '$app/stores';
  import { User, House, Search } from '@lucide/svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';
  import { t, m } from '$lib/utils/language';

  const status = $page.status;
  const username = $page.params.user;
</script>

<svelte:head>
  <title>{status === 404 ? t(m.public_userNotFound) : t(m.common_error)} - Pixflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title={t(m.public_userNotFound)}
    message={`@${username} either doesn't exist or is set to private`}
    icon={User}
    actions={[
      { label: t(m.common_goHome), href: '/', variant: 'primary', icon: House },
      { label: t(m.public_findUser), href: '/u', icon: Search },
    ]}
  />
{:else}
  <div class="flex items-center justify-center min-h-[60vh]">
    <div class="card bg-base-200 shadow-md max-w-md w-full">
      <div class="card-body text-center space-y-4">
        <h2 class="text-2xl font-bold">Error {status}</h2>
        <p class="opacity-70">
          {$page.error?.message || t(m.error_unexpectedError)}
        </p>
        <a href="/" class="btn btn-primary">{t(m.common_goHome)}</a>
      </div>
    </div>
  </div>
{/if}
