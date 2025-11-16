<script lang="ts">
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import ThemeSelector from '$lib/components/settings/ThemeSelector.svelte';
  import AccessibilitySettings from '$lib/components/settings/AccessibilitySettings.svelte';
  import LanguageSelector from '$lib/components/settings/LanguageSelector.svelte';
  import { languageStore } from '$lib/stores/language.svelte';
  import * as m from '@pixflare/i18n/messages';

  // Create reactive translations that re-evaluate when currentLocale changes
  const title = $derived.by(() => {
    // Access currentLocale to create reactive dependency
    languageStore.currentLocale;
    return m.settings_app_appearance_title();
  });

  const description = $derived.by(() => {
    // Access currentLocale to create reactive dependency
    languageStore.currentLocale;
    return m.settings_app_appearance_description();
  });
</script>

<svelte:head>
  <title>{title} - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader {title} {description} />

  <!-- Theme -->
  <SettingsCard title="Theme" description="Choose your preferred color scheme">
    <ThemeSelector />
  </SettingsCard>

  <!-- Language -->
  <SettingsCard title="Language" description="Select your preferred language">
    <div class="mt-4">
      <LanguageSelector />
    </div>
  </SettingsCard>

  <!-- Accessibility -->
  <SettingsCard
    title="Accessibility"
    description="Customize visual and interaction preferences for better accessibility"
  >
    <div class="mt-4">
      <AccessibilitySettings />
    </div>
  </SettingsCard>
</div>
