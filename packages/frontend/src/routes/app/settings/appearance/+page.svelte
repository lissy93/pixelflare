<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import ThemeSelector from '$lib/components/settings/ThemeSelector.svelte';
  import AccessibilitySettings from '$lib/components/settings/AccessibilitySettings.svelte';
  import LanguageSelector from '$lib/components/settings/LanguageSelector.svelte';
  import ImageViewEmbedSettings from '$lib/components/settings/ImageViewEmbedSettings.svelte';
  import SavedVariantsSettings from '$lib/components/settings/SavedVariantsSettings.svelte';
  import { t, m } from '$lib/utils/language';

  const themeTitle = $derived.by(() => t(m.settings_theme_title));
  const themeDescription = $derived.by(() => t(m.settings_theme_description));
  const languageTitle = $derived.by(() => t(m.settings_language_title));
  const languageDescription = $derived.by(() => t(m.settings_language_description));
  const accessibilityTitle = $derived.by(() => t(m.settings_accessibility_title));
  const accessibilityDescription = $derived.by(() => t(m.settings_accessibility_description));
</script>

<PageMeta route="settings-appearance" />

<div class="space-y-6">
  <!-- Theme -->
  <SettingsCard title={themeTitle} description={themeDescription}>
    <ThemeSelector />
  </SettingsCard>

  <!-- Language -->
  <SettingsCard title={languageTitle} description={languageDescription}>
    <div class="mt-4">
      <LanguageSelector />
    </div>
  </SettingsCard>

  <!-- Accessibility -->
  <SettingsCard title={accessibilityTitle} description={accessibilityDescription}>
    <div class="mt-4">
      <AccessibilitySettings />
    </div>
  </SettingsCard>

  <!-- Image View & Embed Preferences -->
  <SettingsCard
    title="Image View & Embed Preferences"
    description="Customize how images are displayed and how embed codes are generated"
  >
    <div class="mt-4">
      <ImageViewEmbedSettings />
    </div>
  </SettingsCard>

  <!-- Saved Custom Variants -->
  <SettingsCard
    title="Saved Custom Variants"
    description="Manage your saved custom transform parameter combinations"
  >
    <div class="mt-4">
      <SavedVariantsSettings />
    </div>
  </SettingsCard>
</div>
