<script lang="ts">
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import ThemeSelector from '$lib/components/settings/ThemeSelector.svelte';
  import AccessibilitySettings from '$lib/components/settings/AccessibilitySettings.svelte';
  import LanguageSelector from '$lib/components/settings/LanguageSelector.svelte';
  import { t, m } from '$lib/utils/language';

  const title = $derived.by(() => t(m.settings_appearance_title));
  const description = $derived.by(() => t(m.settings_appearance_description));
  const themeTitle = $derived.by(() => t(m.settings_theme_title));
  const themeDescription = $derived.by(() => t(m.settings_theme_description));
  const languageTitle = $derived.by(() => t(m.settings_language_title));
  const languageDescription = $derived.by(() => t(m.settings_language_description));
  const accessibilityTitle = $derived.by(() => t(m.settings_accessibility_title));
  const accessibilityDescription = $derived.by(() => t(m.settings_accessibility_description));
</script>

<svelte:head>
  <title>{title} - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader {title} {description} />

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
</div>
