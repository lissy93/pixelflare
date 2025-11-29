<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label: string;
    id: string;
    value?: string;
    required?: boolean;
    disabled?: boolean;
    error?: string;
    hint?: string;
    tooltip?: string;
    onchange?: () => void;
    children: Snippet;
  }

  /* eslint-disable prefer-const */
  let {
    label,
    id,
    value = $bindable(''),
    required = false,
    disabled = false,
    error,
    hint,
    tooltip,
    onchange,
    children,
  }: Props = $props();
  /* eslint-enable prefer-const */
</script>

<div class="form-control w-full">
  <label for={id} class="label">
    <span
      class="label-text font-medium"
      class:tooltip
      class:tooltip-right={tooltip}
      data-tip={tooltip}
    >
      {label}
      {#if required}<span class="text-error">*</span>{/if}
    </span>
  </label>

  <select
    {id}
    bind:value
    {required}
    {disabled}
    {onchange}
    class="select select-bordered w-full
           focus:select-primary focus:outline-none focus-within:select-primary focus-within:outline-none
           transition-colors duration-200"
    class:select-error={error}
  >
    {@render children()}
  </select>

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
