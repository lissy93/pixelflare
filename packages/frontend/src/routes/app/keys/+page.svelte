<script lang="ts">
  import APIKeysWrapper from '$lib/components/data-sync/APIKeysWrapper.svelte';
  import S3ConfigWrapper from '$lib/components/data-sync/S3ConfigWrapper.svelte';
</script>

<svelte:head>
  <title>API Keys - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-12">
  <APIKeysWrapper />

  <div class="divider"></div>

  <S3ConfigWrapper />
</div>
