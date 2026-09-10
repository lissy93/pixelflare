<script module lang="ts">
  import type { Component } from 'svelte';

  export interface PickerItem {
    icon: Component;
    title: string;
    description: string;
  }
</script>

<script lang="ts" generics="T extends PickerItem">
  /**
   * Two sheets side by side: pick a feature on the left, see it on the right.
   * The preview snippet gets the selected item, so each caller draws its own.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    items: T[];
    pickerLabel: string;
    previewLabel: string;
    preview: Snippet<[T]>;
  }

  const { items, pickerLabel, previewLabel, preview }: Props = $props();

  const uid = $props.id();
  const tabs: HTMLButtonElement[] = [];
  let selected = $state(0);
  const current = $derived(items[selected]);

  // Roving focus, per the ARIA vertical tabs pattern
  function moveFocus(event: KeyboardEvent) {
    const offset = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const next = offset
      ? (selected + offset + items.length) % items.length
      : { Home: 0, End: items.length - 1 }[event.key];
    if (next === undefined) return;

    event.preventDefault();
    selected = next;
    tabs[next]?.focus();
  }
</script>

<div class="spread">
  <div class="pf-sheet picker">
    <span class="pf-sheet-tab">{pickerLabel}</span>
    <div class="rows" role="tablist" aria-orientation="vertical" aria-label={pickerLabel}>
      {#each items as item, i (item.title)}
        {@const Icon = item.icon}
        <button
          bind:this={tabs[i]}
          type="button"
          role="tab"
          class="pf-row"
          id={`${uid}-tab-${i}`}
          aria-controls={`${uid}-panel`}
          aria-selected={selected === i}
          tabindex={selected === i ? 0 : -1}
          onclick={() => (selected = i)}
          onmouseenter={() => (selected = i)}
          onkeydown={moveFocus}
        >
          <span class="pf-icon" class:pf-icon--red={selected === i}>
            <Icon size={18} strokeWidth={2.25} />
          </span>
          <span>
            <span class="row-title">{item.title}</span>
            <span class="row-text">{item.description}</span>
          </span>
        </button>
      {/each}
    </div>
  </div>

  <div
    class="pf-sheet panel"
    role="tabpanel"
    id={`${uid}-panel`}
    aria-labelledby={`${uid}-tab-${selected}`}
  >
    <span class="pf-sheet-tab pf-sheet-tab--red">{previewLabel}</span>
    {#key selected}
      <div class="panel-inner pf-page-in">{@render preview(current)}</div>
    {/key}
  </div>
</div>

<style>
  .spread {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 1.5rem;
    align-items: stretch;
  }

  .picker {
    padding: 2.25rem 0.75rem 0.75rem;
  }

  .rows {
    display: grid;
    gap: 0.2rem;
  }

  .row-title {
    display: block;
    font-weight: 700;
    font-size: 0.95rem;
    line-height: 1.3;
  }

  .row-text {
    display: block;
    font-size: 0.82rem;
    line-height: 1.45;
    color: var(--pf-paper-muted);
    margin-top: 0.15rem;
  }

  .panel {
    display: flex;
    flex-direction: column;
    padding-top: 2rem;
    overflow: hidden;
  }

  .panel-inner {
    display: flex;
    flex-direction: column;
    flex: 1;
  }

  /* Whatever the caller renders fills the sheet */
  .panel-inner > :global(*) {
    flex: 1;
  }

  @media (max-width: 900px) {
    .spread {
      grid-template-columns: 1fr;
    }
  }
</style>
