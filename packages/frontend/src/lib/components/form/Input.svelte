<script lang="ts">
  interface Props {
    label: string;
    id: string;
    type?: 'text' | 'email' | 'password' | 'url' | 'tel' | 'number' | 'file';
    value?: string | number;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    error?: string;
    hint?: string;
    maxlength?: number;
    accept?: string;
    onchange?: (e: Event) => void;
    oninput?: (e: Event) => void;
  }

  /* eslint-disable prefer-const */
  let {
    label,
    id,
    type = 'text',
    value = $bindable(''),
    placeholder,
    required = false,
    disabled = false,
    error,
    hint,
    maxlength,
    accept,
    onchange,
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

  {#if type === 'file'}
    <input
      {id}
      type="file"
      class="file-input file-input-bordered w-full transition-all duration-100 focus:outline-none focus:border-primary focus:border-2"
      class:file-input-error={error}
      class:animate-shake={error}
      {required}
      {disabled}
      {accept}
      {onchange}
    />
  {:else}
    <input
      {id}
      {type}
      bind:value
      {placeholder}
      {required}
      {disabled}
      {maxlength}
      class="input w-full transition-all duration-100 focus:outline-none focus:border-primary focus:border-2"
      class:input-error={error}
      class:animate-shake={error}
      {oninput}
      {onchange}
    />
  {/if}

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
