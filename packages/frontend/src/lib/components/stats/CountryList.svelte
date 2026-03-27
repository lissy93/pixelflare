<script lang="ts">
  import { formatNumber } from '$lib/utils/format';

  interface CountryData {
    flag: string;
    name: string;
    code: string;
    value: number;
  }

  const { countries }: { countries: CountryData[] } = $props();

  const totalCount = $derived(countries.reduce((sum, c) => sum + c.value, 0) || 1);
</script>

<div class="space-y-2">
  {#each countries as country}
    {@const percentage = (country.value / totalCount) * 100}
    <div class="flex items-center gap-2">
      <div class="w-24 truncate" title={country.name}>
        <img
          src={`https://flagcdn.com/w40/${country.code}.png`}
          alt={country.flag}
          class="inline outline-none border-none h-3 w-5 mr-1 rounded-xs object-cover"
        />
        {country.name}
      </div>
      <div class="flex-1 bg-base-300 rounded-full h-2 overflow-hidden">
        <div
          class="bg-primary/80 h-full rounded-full transition-all duration-300 hover:bg-primary"
          style="width: {percentage}%"
        ></div>
      </div>
      <div class="text-md text-base-content/70 w-16 text-right">
        {formatNumber(country.value)}
      </div>
    </div>
  {/each}
</div>
