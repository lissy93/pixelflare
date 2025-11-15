<script lang="ts">
  import { BarChart3, HardDrive, Zap, Image } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
</script>

<svelte:head>
  <title>Usage - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader title="Usage" description="Monitor your storage and bandwidth usage" />

  <ComingSoonAlert
    type="info"
    title="Usage Statistics Coming Soon"
    message="Detailed usage metrics and analytics will be available in a future update."
  />

  <!-- Storage Usage (Placeholder) -->
  <SettingsCard
    title="Storage Usage"
    description="Track how much storage space your images are using"
  >
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <div class="stat bg-base-300 rounded-lg">
        <div class="stat-figure text-primary">
          <Image class="w-8 h-8" />
        </div>
        <div class="stat-title">Total Images</div>
        <div class="stat-value text-primary">---</div>
        <div class="stat-desc">Across all albums</div>
      </div>

      <div class="stat bg-base-300 rounded-lg">
        <div class="stat-figure text-secondary">
          <HardDrive class="w-8 h-8" />
        </div>
        <div class="stat-title">Storage Used</div>
        <div class="stat-value text-secondary">--- GB</div>
        <div class="stat-desc">Of unlimited storage</div>
      </div>
    </div>
  </SettingsCard>

  <!-- Bandwidth Usage (Placeholder) -->
  <SettingsCard title="Bandwidth Usage" description="Monitor your data transfer and requests">
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <div class="stat bg-base-300 rounded-lg">
        <div class="stat-figure text-accent">
          <Zap class="w-8 h-8" />
        </div>
        <div class="stat-title">This Month</div>
        <div class="stat-value text-accent">--- GB</div>
        <div class="stat-desc">Bandwidth used</div>
      </div>

      <div class="stat bg-base-300 rounded-lg">
        <div class="stat-figure text-info">
          <BarChart3 class="w-8 h-8" />
        </div>
        <div class="stat-title">Requests</div>
        <div class="stat-value text-info">---</div>
        <div class="stat-desc">Total this month</div>
      </div>
    </div>
  </SettingsCard>

  <!-- Usage History (Placeholder) -->
  <SettingsCard title="Usage History" description="View your usage trends over time">
    <div class="flex items-center justify-center h-48 bg-base-300 rounded-lg mt-4">
      <div class="text-center text-base-content/50">
        <BarChart3 class="w-16 h-16 mx-auto mb-3 opacity-50" />
        <p>Usage charts will appear here</p>
      </div>
    </div>
  </SettingsCard>
</div>
