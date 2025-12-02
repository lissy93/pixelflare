<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
</script>

<PageMeta route="settings-custom-domain" />

<div class="space-y-6">
  <SettingsCard title="Custom Domain" description="Connect your own domain for CDN requests">
    <div class="mt-4">
      <p class="text-base-content/70">
        Custom domain configuration coming soon. This will allow you to serve images from your own
        domain.
      </p>
    </div>
  </SettingsCard>
</div>
