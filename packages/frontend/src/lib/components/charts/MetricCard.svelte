<script lang="ts">
  /**
   * MetricCard Component
   *
   * Enhanced metric display card with trend indicator and icon.
   */

  import { TrendingUp, TrendingDown } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';
  import { formatPercentage } from '$lib/utils/chart-helpers';

  const {
    icon: Icon,
    title,
    value,
    trend,
    description,
    loading = false,
    color = '',
  }: {
    icon: ComponentType;
    title: string;
    value: string;
    trend?: number;
    description?: string;
    loading?: boolean;
    color?: string;
  } = $props();

  const TrendIcon = $derived(
    trend === undefined ? null : trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : null
  );

  const trendColor = $derived(
    trend === undefined ? '' : trend > 0 ? 'text-success' : trend < 0 ? 'text-error' : ''
  );

  const trendText = $derived(
    trend === undefined ? '' : `${formatPercentage(trend)} vs previous period`
  );
</script>

<div class="stats bg-base-200 overflow-hidden">
  <div class="stat gap-x-1">
    {#if loading}
      <div class="stat-title">
        <div class="skeleton h-4 w-24"></div>
      </div>
      <div class="stat-value">
        <div class="skeleton h-10 w-32"></div>
      </div>
      <div class="stat-desc">
        <div class="skeleton h-3 w-40"></div>
      </div>
    {:else}
      <div class="stat-figure {color}">
        <Icon class="h-8 w-8" />
      </div>
      <div class="stat-title">{title}</div>
      <div class="stat-value {color}">{value}</div>
      {#if trend !== undefined}
        <div class="stat-desc flex items-center gap-1 {trendColor}">
          {#if TrendIcon}
            <TrendIcon class="h-3 w-3" />
          {/if}
          <span>{trendText}</span>
        </div>
      {:else if description}
        <div class="stat-desc">{description}</div>
      {/if}
    {/if}
  </div>
</div>
