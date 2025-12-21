<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import AuthenticationMethodCard from '$lib/components/settings/account/AuthenticationMethodCard.svelte';
  import PublicProfileEditor from '$lib/components/settings/account/PublicProfileEditor.svelte';
  import DangerZoneCard from '$lib/components/settings/account/DangerZoneCard.svelte';
</script>

<PageMeta route="settings-account" />

<div class="space-y-6">
  <AuthenticationMethodCard />
  <PublicProfileEditor />
  <DangerZoneCard />
</div>
