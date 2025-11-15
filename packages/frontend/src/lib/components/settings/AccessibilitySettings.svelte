<script lang="ts">
  import { Eye, MousePointer, Type, Sparkles, Link, Focus, Droplet, Hand } from 'lucide-svelte';
  import ToggleSetting from './ToggleSetting.svelte';
  import { accessibilityStore } from '$lib/stores/accessibility.svelte';
  import { setAccessibilitySetting, type AccessibilitySettings } from '$lib/utils/userSettings';

  // Use the global accessibility store's settings
  const settings = $derived(accessibilityStore.settings);

  function toggleSetting(key: keyof AccessibilitySettings) {
    const newValue = !settings[key];
    setAccessibilitySetting(key, newValue);
    accessibilityStore.update(key, newValue);
  }

  const accessibilityOptions = [
    {
      key: 'reduceMotion' as const,
      icon: Sparkles,
      title: 'Reduce Motion',
      description: 'Minimize animations and transitions for a calmer experience',
    },
    {
      key: 'highContrast' as const,
      icon: Eye,
      title: 'High Contrast',
      description: 'Increase visual contrast for better readability',
    },
    {
      key: 'largeText' as const,
      icon: Type,
      title: 'Large Text',
      description: 'Increase font size across the application',
    },
    {
      key: 'dyslexiaFont' as const,
      icon: Type,
      title: 'Dyslexia-Friendly Font',
      description: 'Use OpenDyslexic font for improved readability',
    },
    {
      key: 'underlineLinks' as const,
      icon: Link,
      title: 'Always Underline Links',
      description: 'Show underlines on all links, not just on hover',
    },
    {
      key: 'enhancedFocus' as const,
      icon: Focus,
      title: 'Enhanced Focus Indicators',
      description: 'Make keyboard focus more visible for easier navigation',
    },
    {
      key: 'reducedTransparency' as const,
      icon: Droplet,
      title: 'Reduced Transparency',
      description: 'Reduce transparency effects for improved clarity',
    },
    {
      key: 'touchTargets' as const,
      icon: Hand,
      title: 'Larger Touch Targets',
      description: 'Expand clickable areas for easier interaction on touch devices',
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
              title={option.title}
              description={option.description}
              checked={settings[option.key]}
              onToggle={() => toggleSetting(option.key)}
            />
          </div>
        </div>
      </div>
    </div>
  {/each}
</div>
