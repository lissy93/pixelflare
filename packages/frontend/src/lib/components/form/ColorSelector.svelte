<script lang="ts">
  import { tooltip } from '$lib/actions/tooltip';
  import { TAG_COLORS, getTagColorClass } from '$lib/constants/colors';

  interface Props {
    id?: string;
    label: string;
    value: string | null;
    disabled?: boolean;
    hint?: string;
  }

  // eslint-disable-next-line prefer-const
  let { id, label, value = $bindable(), disabled = false, hint }: Props = $props();
</script>

<div class="form-control w-full">
  <label for={id} class="label">
    <span class="label-text font-medium">{label}</span>
    {#if value}
      <button
        type="button"
        onclick={() => (value = null)}
        class="label-text-alt link link-hover"
        {disabled}
      >
        Clear
      </button>
    {/if}
  </label>
  <div class="flex flex-wrap gap-1">
    {#each TAG_COLORS as tagColor}
      <button
        use:tooltip={tagColor.name}
        type="button"
        onclick={() => (value = tagColor.value)}
        class={[
          'w-8 h-8 rounded-lg border-2 transition-all cursor-pointer',
          'focus:outline-primary focus:outline-2 focus:outline-offset-2',
          getTagColorClass(tagColor.value),
          value === tagColor.value
            ? 'border-base-content scale-110'
            : 'border-base-300 hover:scale-105',
        ].join(' ')}
        {disabled}
        title={tagColor.name}
        aria-label={`Select ${tagColor.name}`}
      >
      </button>
    {/each}
  </div>
  {#if hint}
    <div class="label flex-col items-start">
      <span class="label-text-alt opacity-70 text-wrap">{hint}</span>
    </div>
  {/if}
</div>
