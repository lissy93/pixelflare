<script lang="ts">
  import { onMount } from 'svelte';
  import MiniDonutChart from '../MiniDonutChart.svelte';
  import CountriesCell from './CountriesCell.svelte';

  const {
    variantBreakdown,
    countryBreakdown,
    totalRequests,
    topCountries = 5,
    loading = false,
  }: {
    variantBreakdown: Record<string, number>;
    countryBreakdown: Record<string, number>;
    totalRequests: number;
    topCountries?: number;
    loading?: boolean;
  } = $props();

  const hasVariants = $derived(Object.keys(variantBreakdown).length >= 2);
  const hasCountries = $derived(Object.keys(countryBreakdown).length > 0);
  let isMobile = $state(false);

  onMount(() => {
    const checkMobile = () => {
      isMobile = window.innerWidth < 768;
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  });
</script>

<td class="hidden md:table-cell">
  {#if loading}
    <div class="skeleton h-12 w-12 rounded-full"></div>
  {:else if hasVariants && !isMobile}
    <MiniDonutChart data={variantBreakdown} total={totalRequests} />
  {:else if !hasVariants}
    <span class="text-xs text-base-content/40">N/A</span>
  {/if}
</td>

<td class="hidden md:table-cell">
  {#if loading}
    <div class="skeleton h-4 w-24"></div>
  {:else if !isMobile}
    <CountriesCell {countryBreakdown} limit={topCountries} />
  {/if}
</td>

<td class="md:hidden block">
  {#if loading}
    <div class="flex gap-4 mt-2">
      <div class="skeleton h-10 w-10 rounded-full"></div>
      <div class="skeleton h-6 w-24"></div>
    </div>
  {:else if isMobile}
    <div class="flex gap-4 items-center mt-2">
      {#if hasVariants}
        <div class="flex items-center gap-2 flex-col items-baseline flex-1">
          <span class="text-xs opacity-60">Variants</span>
          <MiniDonutChart data={variantBreakdown} total={totalRequests} size={40} />
        </div>
      {/if}
      {#if hasCountries}
        <div class="flex items-center gap-2 flex-col items-baseline flex-1">
          <span class="text-xs opacity-60">Countries</span>
          <CountriesCell {countryBreakdown} limit={3} />
        </div>
      {/if}
    </div>
  {/if}
</td>
