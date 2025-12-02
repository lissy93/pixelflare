<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import S3ConfigWrapper from '$lib/components/data-sync/S3ConfigWrapper.svelte';
</script>

<PageMeta route="settings-s3-backup" />

<S3ConfigWrapper />
