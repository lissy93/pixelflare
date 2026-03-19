<script lang="ts">
  import { Eye, Type, Sparkles, Link, Focus, Droplet, Hand } from 'lucide-svelte';
  import ToggleSetting from './ToggleSetting.svelte';
  import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';
  import { setAccessibilitySetting, type AccessibilitySettings } from '$lib/utils/userSettings';
  import { settingsStore } from '$lib/stores/ui-state/settings.svelte';
  import { t, m } from '$lib/utils/language';
  import type { ComponentType } from 'svelte';

  const settings = $derived(accessibilityStore.settings);

  function toggleSetting(key: keyof AccessibilitySettings) {
    const newValue = !settings[key];
    setAccessibilitySetting(key, newValue); // Update localStorage immediately
    accessibilityStore.update(key, newValue);
    settingsStore.updateAccessibility(key, newValue); // Save to API (debounced)
  }

  type AccessibilityOption = {
    key: keyof AccessibilitySettings;
    icon: ComponentType;
    titleKey: () => string;
    descriptionKey: () => string;
  };

  const accessibilityOptions: AccessibilityOption[] = [
    {
      key: 'reduceMotion',
      icon: Sparkles,
      titleKey: m.settings_accessibility_reduceMotion,
      descriptionKey: m.settings_accessibility_reduceMotion_description,
    },
    {
      key: 'highContrast',
      icon: Eye,
      titleKey: m.settings_accessibility_highContrast,
      descriptionKey: m.settings_accessibility_highContrast_description,
    },
    {
      key: 'largeText',
      icon: Type,
      titleKey: m.settings_accessibility_largeText,
      descriptionKey: m.settings_accessibility_largeText_description,
    },
    {
      key: 'dyslexiaFont',
      icon: Type,
      titleKey: m.settings_accessibility_dyslexiaFont,
      descriptionKey: m.settings_accessibility_dyslexiaFont_description,
    },
    {
      key: 'underlineLinks',
      icon: Link,
      titleKey: m.settings_accessibility_underlineLinks,
      descriptionKey: m.settings_accessibility_underlineLinks_description,
    },
    {
      key: 'enhancedFocus',
      icon: Focus,
      titleKey: m.settings_accessibility_enhancedFocus,
      descriptionKey: m.settings_accessibility_enhancedFocus_description,
    },
    {
      key: 'reducedTransparency',
      icon: Droplet,
      titleKey: m.settings_accessibility_reducedTransparency,
      descriptionKey: m.settings_accessibility_reducedTransparency_description,
    },
    {
      key: 'touchTargets',
      icon: Hand,
      titleKey: m.settings_accessibility_largerTargets,
      descriptionKey: m.settings_accessibility_largerTargets_description,
    },
  ];
</script>

<div class="space-y-4">
  {#each accessibilityOptions as option}
    {@const IconComponent = option.icon}
    <div class="card bg-base-200">
      <div class="card-body p-0">
        <div class="flex items-center gap-3">
          <div class="flex-shrink-0 opacity-70">
            <IconComponent class="w-5 h-5" aria-hidden="true" />
          </div>
          <div class="flex-1">
            <ToggleSetting
              title={t(option.titleKey)}
              description={t(option.descriptionKey)}
              checked={settings[option.key]}
              onToggle={() => toggleSetting(option.key)}
            />
          </div>
        </div>
      </div>
    </div>
  {/each}
</div>
