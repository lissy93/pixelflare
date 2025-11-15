<script lang="ts">
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
</script>

<svelte:head>
  <title>Data - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader title="Data" description="Manage your data, statistics, and backups" />

  <!-- Statistics -->
  <SettingsCard title="Statistics" description="View detailed usage and storage statistics">
    <ComingSoonAlert
      message="Detailed statistics about your images, storage usage, and bandwidth will be available here."
    />
  </SettingsCard>

  <!-- Import -->
  <SettingsCard
    title="Import Data"
    description="Import images and metadata from other services or backups"
  >
    <ComingSoonAlert
      message="Bulk import from ZIP archives, other CDNs, or JSON metadata files will be supported soon."
    />
  </SettingsCard>

  <!-- Export -->
  <SettingsCard
    title="Export Data"
    description="Export all your images and metadata for backup or migration"
  >
    <ComingSoonAlert
      message="Export your entire library as a ZIP archive with JSON metadata for easy backup and portability."
    />
  </SettingsCard>
</div>
