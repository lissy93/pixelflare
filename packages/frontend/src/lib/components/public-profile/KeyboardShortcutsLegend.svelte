<script lang="ts">
  import { Keyboard, ChevronDown, ChevronUp } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Shortcut {
    keys: string[];
    description: string;
  }

  interface Props {
    shortcuts: Shortcut[];
  }

  const { shortcuts }: Props = $props();

  let expanded = $state(true);

  function toggleExpanded() {
    expanded = !expanded;
  }
</script>

<div class="card bg-base-200">
  <div class="card-body p-4">
    <button
      onclick={toggleExpanded}
      class="flex items-center justify-between w-full text-left"
      aria-expanded={expanded}
      aria-controls="keyboard-shortcuts-content"
    >
      <div class="flex items-center gap-2">
        <Keyboard class="w-4 h-4" />
        <span class="text-sm font-medium">{t(m.public_keyboardShortcuts)}</span>
      </div>
      {#if expanded}
        <ChevronUp class="w-4 h-4" />
      {:else}
        <ChevronDown class="w-4 h-4" />
      {/if}
    </button>

    {#if expanded}
      <div id="keyboard-shortcuts-content" class="mt-3 space-y-2">
        {#each shortcuts as shortcut}
          <div class="flex items-center justify-between text-sm">
            <span class="opacity-70">{shortcut.description}</span>
            <div class="flex gap-1">
              {#each shortcut.keys as key}
                <kbd class="kbd kbd-sm">{key}</kbd>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
