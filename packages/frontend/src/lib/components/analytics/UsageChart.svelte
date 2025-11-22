<script lang="ts">
  import { BarChart3 } from 'lucide-svelte';

  const {
    data,
    metric,
    loading = false,
  }: {
    data: Array<{ date: string; value: number }>;
    metric: 'bandwidth' | 'requests';
    loading?: boolean;
  } = $props();

  // Format bytes to human-readable
  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  }

  // Format number with commas
  function formatNumber(num: number): string {
    return num.toLocaleString();
  }

  // Calculate max value for scaling
  const maxValue = $derived(data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0);

  // Format date to short form
  function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
</script>

{#if loading}
  <div class="flex items-center justify-center h-64 bg-base-300 rounded-lg">
    <span class="loading loading-spinner loading-lg"></span>
  </div>
{:else if data.length === 0}
  <div class="flex items-center justify-center h-64 bg-base-300 rounded-lg">
    <div class="text-center text-base-content/50">
      <BarChart3 class="w-16 h-16 mx-auto mb-3 opacity-50" />
      <p>No data available for this period</p>
    </div>
  </div>
{:else}
  <div class="bg-base-300 rounded-lg p-4">
    <div class="flex items-end justify-between h-48 gap-1">
      {#each data as item}
        {@const height = maxValue > 0 ? (item.value / maxValue) * 100 : 0}
        <div class="flex flex-col items-center flex-1 group">
          <div class="relative w-full">
            <div
              class="w-full bg-primary rounded-t transition-all hover:bg-primary-focus cursor-pointer"
              style="height: {height}%"
              title="{formatDate(item.date)}: {metric === 'bandwidth'
                ? formatBytes(item.value)
                : formatNumber(item.value)} {metric === 'requests' ? 'requests' : ''}"
            ></div>
          </div>
          <div class="text-xs text-base-content/50 mt-2 truncate w-full text-center">
            {formatDate(item.date)}
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}
