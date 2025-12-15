<script lang="ts">
  import { X } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    label: string;
    id: string;
    tags?: string[];
    suggestedTags?: string[];
    placeholder?: string;
    hint?: string;
    error?: string;
    disabled?: boolean;
  }

  /* eslint-disable prefer-const */
  let {
    label,
    id,
    tags = $bindable([]),
    suggestedTags = [],
    placeholder = 'Type and press Enter',
    hint,
    error,
    disabled = false,
  }: Props = $props();
  /* eslint-enable prefer-const */

  let inputValue = $state('');
  let containerRef: HTMLDivElement;
  let _isFocused = $state(false);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      addTag();
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      // Remove last tag if backspace on empty input
      tags = tags.slice(0, -1);
    }
  }

  function handleInput(e: Event) {
    const target = e.target as HTMLInputElement;
    const value = target.value;

    // Check if the last character is comma or space
    if (value.endsWith(',') || value.endsWith(' ')) {
      addTag();
    }
  }

  function normalizeTag(tag: string): string {
    return tag
      .toLowerCase()
      .replace(/[._]/g, '-') // Replace . and _ with hyphen
      .replace(/[^a-z0-9-]/g, '') // Remove any character that's not letter, number, or hyphen
      .replace(/-+/g, '-') // Replace multiple consecutive hyphens with single hyphen
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  }

  function addTag() {
    // Remove trailing commas and spaces, then trim
    const tag = inputValue.replace(/[,\s]+$/, '').trim();
    const normalizedTag = normalizeTag(tag);
    if (normalizedTag && !tags.includes(normalizedTag)) {
      tags = [...tags, normalizedTag];
      inputValue = '';
    }
  }

  function removeTag(tagToRemove: string) {
    tags = tags.filter((t) => t !== tagToRemove);
  }
</script>

<div class="form-control w-full">
  <label for={id} class="label">
    <span class="label-text font-medium">{label}</span>
  </label>

  <div
    bind:this={containerRef}
    role="button"
    tabindex="0"
    class="input input-bordered w-full flex flex-wrap gap-2 p-2 min-h-12 h-auto
           focus-within:input-primary focus-within:outline-none
           transition-colors duration-200"
    class:input-error={error}
    onclick={() => containerRef?.querySelector('input')?.focus()}
    onkeydown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        containerRef?.querySelector('input')?.focus();
      }
    }}
  >
    {#each tags as tag}
      <div class="badge badge-primary gap-1 pr-1">
        <span>{tag}</span>
        <button
          type="button"
          onclick={() => removeTag(tag)}
          {disabled}
          class="btn btn-ghost btn-xs btn-circle"
          aria-label={t(m.form_remove_tag, { tag })}
        >
          <X class="w-3 h-3" />
        </button>
      </div>
    {/each}

    <input
      {id}
      type="text"
      bind:value={inputValue}
      {placeholder}
      {disabled}
      list="{id}-suggestions"
      class="flex-1 min-w-32 bg-transparent outline-none border-none
             focus:outline-none focus:border-none focus:shadow-none focus:ring-0"
      onkeydown={handleKeydown}
      oninput={handleInput}
      onblur={() => {
        _isFocused = false;
        addTag();
      }}
      onfocus={() => (_isFocused = true)}
    />
  </div>

  {#if suggestedTags.length > 0}
    <datalist id="{id}-suggestions">
      {#each suggestedTags as tag}
        <option value={tag}></option>
      {/each}
    </datalist>
  {/if}

  {#if error}
    <label for={id} class="label">
      <span class="label-text-alt text-error">{error}</span>
    </label>
  {:else if hint}
    <label for={id} class="label">
      <span class="label-text-alt opacity-70 text-wrap">{hint}</span>
    </label>
  {/if}
</div>

<style>
  .border-none:focus-within {
    border: none !important;
  }
  .outline-none:focus-within {
    outline: none !important;
  }
</style>
