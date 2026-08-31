<script lang="ts">
  import { User, Settings, LayoutDashboard, UserPen } from '@lucide/svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import CopyInput from '../ui/CopyInput.svelte';
  import { t, m } from '$lib/utils/language';

  const username = $derived(authStore.userInfo?.owner);
</script>

<div class="w-full max-w-md space-y-4 bg-base-200 p-8 rounded-lg shadow-lg">
  <div class="text-center space-y-3">
    <div class="flex justify-center">
      <div class="p-4 bg-primary/10 rounded-full">
        <UserPen class="w-12 h-12 text-primary" />
      </div>
    </div>
    <h2 class="text-3xl font-bold">{t(m.public_yourPublicProfile)}</h2>
  </div>

  <div class="space-y-4">
    <div
      class="alert flex flex-col items-start gap-0 text-sm text-base-content bg-base-100 border-none shadow-md p-2"
    >
      <p class="font-semibold">{t(m.public_whatAreProfiles)}</p>
      <p class="text-xs opacity-80 mt-1">
        Share selected albums and images with anyone using a clean, shareable URL. Perfect for
        portfolios, galleries, and showcasing your work.
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      {#if username}
        <a href={`/u/${username}`} class="btn btn-sm btn-soft btn-primary gap-1">
          <User class="w-4 h-4" />
          View Profile
        </a>
      {/if}

      <a href="/app/settings/account" class="btn btn-sm btn-soft btn-accent gap-1">
        <Settings class="w-4 h-4" />
        Manage
      </a>

      <a href="/app" class="btn btn-sm btn-soft btn-secondary gap-1">
        <LayoutDashboard class="w-4 h-4" />
        Dashboard
      </a>
    </div>

    {#if username}
      <CopyInput label="Public Profile URL" value={`https://pixelflare.cc/u/${username}`} />
    {/if}
  </div>
</div>
