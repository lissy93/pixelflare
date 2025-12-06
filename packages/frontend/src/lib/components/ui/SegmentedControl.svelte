<script lang="ts" generics="T extends string">
  interface Option<T> {
    value: T;
    label: string;
  }

  interface Props {
    options: Option<T>[];
    value: T;
    onchange?: (value: T) => void;
    label?: string;
  }

  // eslint-disable-next-line prefer-const -- value is bindable and requires let
  let { options, value = $bindable(), onchange, label }: Props = $props();

  const controlId = `segmented-${Math.random().toString(36).substring(2, 9)}`;

  function handleSelect(newValue: T) {
    value = newValue;
    onchange?.(newValue);
  }
</script>

{#if label}
  <label class="label" for={controlId}>
    <span class="label-text">{label}</span>
  </label>
{/if}

<div class="join join-horizontal" id={controlId} role="group" aria-label={label}>
  {#each options as option}
    <button
      type="button"
      class="btn btn-xs join-item"
      class:btn-primary={value === option.value}
      class:btn-soft={value !== option.value}
      onclick={() => handleSelect(option.value)}
      aria-pressed={value === option.value}
    >
      {option.label}
    </button>
  {/each}
</div>
