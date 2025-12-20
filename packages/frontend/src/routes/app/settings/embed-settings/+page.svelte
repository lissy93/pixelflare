<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import ImageViewSettings from '$lib/components/settings/ImageViewSettings.svelte';
  import EmbedUrlSettings from '$lib/components/settings/EmbedUrlSettings.svelte';
  import EmbedFormatsSettings from '$lib/components/settings/EmbedFormatsSettings.svelte';
  import SavedVariantsSettings from '$lib/components/settings/SavedVariantsSettings.svelte';
  import { t, m } from '$lib/utils/language';

  const imageViewTitle = $derived.by(() => t(m.settings_image_view_title));
  const imageViewDescription = $derived.by(() => t(m.settings_image_view_description));
  const embedUrlTitle = $derived.by(() => t(m.settings_embed_url_title));
  const embedUrlDescription = $derived.by(() => t(m.settings_embed_url_description));
  const embedFormatsTitle = $derived.by(() => t(m.settings_embed_formats_title));
  const embedFormatsDescription = $derived.by(() => t(m.settings_embed_formats_description));
  const savedVariantsTitle = $derived.by(() => t(m.settings_saved_variants_title));
  const savedVariantsDescription = $derived.by(() => t(m.settings_saved_variants_description));
</script>

<PageMeta route="settings-embed-settings" />

<div class="space-y-6">
  <!-- Image View Mode -->
  <SettingsCard id="embed-image-view" title={imageViewTitle} description={imageViewDescription}>
    <div class="mt-4">
      <ImageViewSettings />
    </div>
  </SettingsCard>

  <!-- Embed URL Preferences -->
  <SettingsCard id="embed-url" title={embedUrlTitle} description={embedUrlDescription}>
    <div class="mt-4">
      <EmbedUrlSettings />
    </div>
  </SettingsCard>

  <!-- Enabled Embed Formats -->
  <SettingsCard id="embed-formats" title={embedFormatsTitle} description={embedFormatsDescription}>
    <div class="mt-4">
      <EmbedFormatsSettings />
    </div>
  </SettingsCard>

  <!-- Saved Custom Variants -->
  <SettingsCard
    id="embed-variants"
    title={savedVariantsTitle}
    description={savedVariantsDescription}
  >
    <div class="mt-4">
      <SavedVariantsSettings />
    </div>
  </SettingsCard>
</div>
