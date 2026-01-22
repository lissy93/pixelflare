<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import DeletionIntroCard from '$lib/components/settings/deletion/DeletionIntroCard.svelte';
  import DeleteImagesCard from '$lib/components/settings/deletion/DeleteImagesCard.svelte';
  import DeleteAccountCard from '$lib/components/settings/deletion/DeleteAccountCard.svelte';
</script>

<PageMeta route="settings-deletion-tools" />

<div class="space-y-6">
  <DeletionIntroCard />
  <DeleteImagesCard />
  <DeleteAccountCard />
</div>
