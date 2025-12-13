<script lang="ts" generics="T extends string | number | null">
  interface Option {
    value: T;
    label: string;
  }

  interface Props {
    value: T;
    options: Option[];
    label?: string;
    id?: string;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    onchange?: (value: T) => void;
  }

  /* eslint-disable prefer-const */
  let {
    value = $bindable(),
    options,
    label,
    id,
    placeholder,
    required = false,
    disabled = false,
    onchange,
  }: Props = $props();
  /* eslint-enable prefer-const */

  function handleChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    const newValue = target.value as T;
    value = newValue;
    onchange?.(newValue);
  }
</script>

<div class="form-control w-full">
  {#if label}
    <label class="label" for={id}>
      <span class="label-text font-medium">{label}</span>
    </label>
  {/if}
  <select
    {id}
    value={value ?? ''}
    onchange={handleChange}
    {required}
    {disabled}
    aria-label={label || placeholder}
    class="select select-bordered w-full
           focus:select-primary focus:outline-none
           transition-colors duration-200
           disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {#if placeholder}
      <option value="" disabled selected hidden>{placeholder}</option>
    {/if}
    {#each options as option}
      <option value={option.value}>
        {option.label}
      </option>
    {/each}
  </select>
</div>
