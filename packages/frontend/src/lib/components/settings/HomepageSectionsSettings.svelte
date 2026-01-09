<script lang="ts">
  /* eslint-disable prefer-const */
  import {
    getSectionState,
    setSectionState,
    type SectionState,
  } from '$lib/utils/homepage-sections';

  interface Section {
    id: string;
    label: string;
  }

  const sections: Section[] = [
    { id: 'quick-upload', label: 'Quick Upload' },
    { id: 'recent-images', label: 'Recent Images' },
    { id: 'mini-stats', label: 'Stats Overview' },
    { id: 'albums', label: 'Albums' },
    { id: 'favourites', label: 'Favourites' },
  ];

  let sectionStates = $state<Record<string, SectionState>>(
    Object.fromEntries(sections.map((s) => [s.id, getSectionState(s.id)]))
  );

  function setState(sectionId: string, state: SectionState) {
    sectionStates[sectionId] = state;
    setSectionState(sectionId, state);
  }
</script>

<div class="space-y-3">
  {#each sections as section (section.id)}
    <div class="flex items-center justify-between p-3 rounded-lg bg-base-200">
      <span class="font-medium">{section.label}</span>
      <div class="join">
        <button
          type="button"
          onclick={() => setState(section.id, 'visible')}
          class="join-item btn btn-sm"
          class:btn-primary={sectionStates[section.id] === 'visible'}
          aria-label={`Show ${section.label}`}
        >
          Visible
        </button>
        <button
          type="button"
          onclick={() => setState(section.id, 'collapsed')}
          class="join-item btn btn-sm"
          class:btn-primary={sectionStates[section.id] === 'collapsed'}
          aria-label={`Collapse ${section.label}`}
        >
          Collapsed
        </button>
        <button
          type="button"
          onclick={() => setState(section.id, 'hidden')}
          class="join-item btn btn-sm"
          class:btn-primary={sectionStates[section.id] === 'hidden'}
          aria-label={`Hide ${section.label}`}
        >
          Hidden
        </button>
      </div>
    </div>
  {/each}
</div>

<div class="alert alert-info mt-4">
  <div class="text-sm">
    <strong>Visible:</strong> Section appears expanded.
    <strong>Collapsed:</strong> Section appears but is collapsed.
    <strong>Hidden:</strong> Section doesn't appear at all.
  </div>
</div>
