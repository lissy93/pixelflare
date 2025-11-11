<script lang="ts">
  interface Props {
    label: string;
    id: string;
    value?: string;
    placeholder?: string;
    rows?: number;
    required?: boolean;
    disabled?: boolean;
    error?: string;
    hint?: string;
    oninput?: (e: Event) => void;
  }

  /* eslint-disable prefer-const */
  let {
    label,
    id,
    value = $bindable(''),
    placeholder,
    rows = 3,
    required = false,
    disabled = false,
    error,
    hint,
    oninput,
  }: Props = $props();
  /* eslint-enable prefer-const */
</script>

<div class="form-control w-full">
  <label for={id} class="label">
    <span class="label-text font-medium">
      {label}
      {#if required}<span class="text-error">*</span>{/if}
    </span>
  </label>

  <textarea
    {id}
    bind:value
    {placeholder}
    {rows}
    {required}
    {disabled}
    class="textarea textarea-bordered w-full transition-all duration-100 focus:border-primary focus:border-2 focus:outline-none"
    class:textarea-error={error}
    class:animate-shake={error}
    {oninput}
  ></textarea>

  {#if error}
    <div class="label animate-fade-in flex-col items-start">
      <span class="label-text-alt text-error">{error}</span>
    </div>
  {:else if hint}
    <div class="label flex-col items-start">
      <span class="label-text-alt opacity-70 text-wrap">{hint}</span>
    </div>
  {/if}
</div>
