<script lang="ts">
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import ThemeSelector from '$lib/components/settings/ThemeSelector.svelte';
  import AccessibilitySettings from '$lib/components/settings/AccessibilitySettings.svelte';
  import LanguageSelector from '$lib/components/settings/LanguageSelector.svelte';
  import HomepageSectionsSettings from '$lib/components/settings/HomepageSectionsSettings.svelte';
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
  <SettingsCard id="appearance-theme" title={themeTitle} description={themeDescription}>
    <ThemeSelector />
  </SettingsCard>

  <!-- Language -->
  <SettingsCard id="appearance-language" title={languageTitle} description={languageDescription}>
    <div class="mt-4">
      <LanguageSelector />
    </div>
  </SettingsCard>

  <!-- Accessibility -->
  <SettingsCard
    id="appearance-accessibility"
    title={accessibilityTitle}
    description={accessibilityDescription}
  >
    <div class="mt-4">
      <AccessibilitySettings />
    </div>
  </SettingsCard>

  <!-- Homepage Sections -->
  <SettingsCard
    id="appearance-homepage-sections"
    title={t(m.settings_homepageSections)}
    description="Choose which sections are visible on your dashboard homepage"
  >
    <div class="mt-4">
      <HomepageSectionsSettings />
    </div>
  </SettingsCard>
</div>
