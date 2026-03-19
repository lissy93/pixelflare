<script lang="ts">
  import { onMount } from 'svelte';
  import Select from '$lib/components/form/Select.svelte';
  import { LICENSES } from '@pixflare/config';
  import { licenseStore } from '$lib/stores/library-state/licenses.svelte';

  interface Props {
    value: string;
    id?: string;
    label?: string;
    disabled?: boolean;
    tooltip?: string;
    onchange?: () => void;
  }

  /* eslint-disable prefer-const */
  let {
    value = $bindable(),
    id = 'license',
    label = 'License',
    disabled = false,
    tooltip = 'Choose a license for this image',
    onchange,
  }: Props = $props();
  /* eslint-enable prefer-const */

  onMount(() => {
    licenseStore.load();
  });

  const customLicenses = $derived(licenseStore.customLicenses);
</script>

<Select {id} {label} bind:value {disabled} {tooltip} {onchange}>
  <optgroup label="Standard Licenses">
    {#each LICENSES as license}
      <option value={license.key} title={license.description}>{license.name}</option>
    {/each}
  </optgroup>
  {#if customLicenses.length > 0}
    <optgroup label="Custom Licenses">
      {#each customLicenses as license}
        <option value={`custom:${license.id}`} title={license.spdx_identifier || 'Custom license'}
          >{license.name}</option
        >
      {/each}
    </optgroup>
  {/if}
</Select>
