<script lang="ts">
  import { formatCompactNumber, getCountryName } from '$lib/utils/chart-helpers';

  const {
    countryBreakdown,
    limit = 5,
  }: {
    countryBreakdown: Record<string, number>;
    limit?: number;
  } = $props();

  const totalRequests = $derived(
    Object.values(countryBreakdown).reduce((sum, count) => sum + count, 0)
  );

  const topCountries = $derived(
    Object.entries(countryBreakdown)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .filter(([code]) => code && code.toLowerCase() !== 'xx')
  );

  const getPercentage = (count: number) =>
    totalRequests > 0 ? Math.round((count / totalRequests) * 100) : 0;
</script>

{#if topCountries.length > 0}
  <div class="flex gap-1">
    {#each topCountries as [code, count]}
      <div
        class="tooltip"
        data-tip="{getCountryName(code)}: {getPercentage(count)}% ({formatCompactNumber(count)})"
      >
        <img
          src="https://flagcdn.com/w40/{code.toLowerCase()}.png"
          alt={getCountryName(code)}
          class="inline outline-none border-none h-3 w-5 rounded-xs object-cover"
        />
      </div>
    {/each}
  </div>
{:else}
  <span class="text-xs text-base-content/40">-</span>
{/if}
