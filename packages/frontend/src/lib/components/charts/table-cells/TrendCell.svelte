<script lang="ts">
  import { onMount } from 'svelte';
  import SparkBar from '../SparkBar.svelte';

  const {
    requestsByDay,
    loading = false,
    days,
  }: {
    requestsByDay: Array<{ date: string; value: number }>;
    loading?: boolean;
    days?: number;
  } = $props();

  const hasEnoughData = $derived(requestsByDay.length >= 4);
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
    <div class="skeleton h-5 w-20"></div>
  {:else if hasEnoughData && !isMobile}
    <div class="w-20">
      <SparkBar data={requestsByDay} height="20px" {days} />
    </div>
  {:else}
    <span class="text-xs text-base-content/40">-</span>
  {/if}
</td>

<td class="md:hidden block">
  {#if loading}
    <div class="skeleton h-8 w-full mt-2"></div>
  {:else if hasEnoughData && isMobile}
    <div class="mt-2">
      <div class="text-xs opacity-60 mb-1">Trend</div>
      <SparkBar data={requestsByDay} height="32px" {days} />
    </div>
  {/if}
</td>
