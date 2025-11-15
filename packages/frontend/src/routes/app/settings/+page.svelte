<script lang="ts">
  import { Globe } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import OptionButton from '$lib/components/settings/OptionButton.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
  import ThemeSelector from '$lib/components/settings/ThemeSelector.svelte';
  import { getLanguage, setLanguage } from '$lib/utils/userSettings';
  import type { Language } from '$lib/utils/userSettings';
  import { onMount } from 'svelte';

  let selectedLanguage = $state<Language>('en');

  const languages: { value: Language; label: string; description: string }[] = [
    {
      value: 'en',
      label: 'English',
      description: 'English (US)',
    },
  ];

  onMount(() => {
    selectedLanguage = getLanguage() || 'en';
  });

  function handleLanguageChange(language: Language) {
    selectedLanguage = language;
    setLanguage(language);
  }
</script>

<svelte:head>
  <title>App & Appearance - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader
    title="App & Appearance"
    description="Customize how PixelFlare looks and feels"
  />

  <!-- Theme -->
  <SettingsCard title="Theme" description="Choose your preferred color scheme">
    <ThemeSelector />
  </SettingsCard>

  <!-- Language -->
  <SettingsCard title="Language" description="Select your preferred language">
    <ComingSoonAlert
      type="info"
      message="Internationalization is coming soon! Currently only English is supported."
    />

    <div class="grid gap-3 mt-4">
      {#each languages as language}
        <OptionButton
          label={language.label}
          description={language.description}
          icon={Globe}
          isActive={selectedLanguage === language.value}
          onClick={() => handleLanguageChange(language.value)}
          disabled={language.value !== 'en'}
        />
      {/each}
    </div>
  </SettingsCard>

  <!-- Accessibility (Placeholder) -->
  <SettingsCard
    title="Accessibility"
    description="Accessibility settings will be added in a future update"
  >
    <ComingSoonAlert
      message="We're working on adding more accessibility options including reduced motion, high contrast mode, and screen reader optimizations."
    />
  </SettingsCard>
</div>
