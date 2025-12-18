<script lang="ts">
  import { page } from '$app/stores';
  import { User, House, Search } from 'lucide-svelte';
  import NotFound from '$lib/components/ui/NotFound.svelte';

  const status = $page.status;
  const username = $page.params.user;
</script>

<svelte:head>
  <title>{status === 404 ? 'User Not Found' : 'Error'} - Pixflare CDN</title>
</svelte:head>

{#if status === 404}
  <NotFound
    title="User Not Found"
    message={`The user "@${username}" could not be found or doesn't have any public content.`}
    icon={User}
    actions={[
      { label: 'Go Home', href: '/', variant: 'primary', icon: House },
      { label: 'Explore Public Content', href: '/explore', icon: Search },
    ]}
  />
{:else}
  <div class="flex items-center justify-center min-h-[60vh]">
    <div class="card bg-base-200 shadow-md max-w-md w-full">
      <div class="card-body text-center space-y-4">
        <h2 class="text-2xl font-bold">Error {status}</h2>
        <p class="opacity-70">
          {$page.error?.message || 'An unexpected error occurred while loading this profile'}
        </p>
        <a href="/" class="btn btn-primary">Go Home</a>
      </div>
    </div>
  </div>
{/if}
