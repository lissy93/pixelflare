<script lang="ts">
  import SettingsCard from './SettingsCard.svelte';
  import Select from '$lib/components/form/Select.svelte';

  interface Option {
    key: string;
    name: string;
    description: string;
  }

  interface Props {
    title: string;
    description: string;
    id: string;
    label: string;
    value: string;
    options: readonly Option[];
  }

  // eslint-disable-next-line prefer-const -- Because we're binding it to the parent component
  let { title, description, id, label, value = $bindable(''), options }: Props = $props();
</script>

<SettingsCard {title} {description}>
  <div class="mt-4">
    <Select {id} {label} bind:value>
      {#each options as option}
        <option value={option.key} title={option.description}>
          {option.name}
        </option>
      {/each}
    </Select>
  </div>
</SettingsCard>
