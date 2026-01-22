<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import ProfileVisibilityCard from '$lib/components/settings/profile/ProfileVisibilityCard.svelte';
  import ProfileInformationCard from '$lib/components/settings/profile/ProfileInformationCard.svelte';
</script>

<PageMeta route="settings-profile" />

<div class="space-y-6">
  <ProfileVisibilityCard />
  <ProfileInformationCard />
</div>
