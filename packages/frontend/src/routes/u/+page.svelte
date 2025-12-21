<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import UserSearchCard from '$lib/components/public-profile/UserSearchCard.svelte';
  import PublicProfileIntro from '$lib/components/public-profile/PublicProfileIntro.svelte';
  import LoggedInPublicDashboard from '$lib/components/public-profile/LoggedInPublicDashboard.svelte';
  import { authStore } from '$lib/stores/auth.svelte';

  const isLoggedIn = $derived(authStore.isAuthenticated);
</script>

<PageMeta route="public-user-search" />

<div class="min-h-[60vh] flex items-center justify-center p-4">
  <div class="flex flex-col md:flex-row justify-center w-fit gap-4 flex-wrap w-fit">
    <div class="flex justify-center flex-1">
      <UserSearchCard />
    </div>

    <div class="flex justify-center flex-1">
      {#if isLoggedIn}
        <LoggedInPublicDashboard />
      {:else}
        <PublicProfileIntro />
      {/if}
    </div>
  </div>
</div>
