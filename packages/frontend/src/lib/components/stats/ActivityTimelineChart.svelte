<script lang="ts">
  /**
   * ActivityTimelineChart Component
   *
   * Stacked bar chart showing audit log activity over time,
   * broken down by action type (create, update, delete, restore).
   */

  import { Activity } from '@lucide/svelte';
  import { echartsAction } from '$lib/actions/echarts';
  import { getEChartsBaseOptions, getEChartsTheme } from '$lib/utils/echarts-theme';
  import { formatChartDate } from '$lib/utils/chart-helpers';
  import type { AuditLogTimelineEntry } from '$shared/types';
  import type { EChartsOption } from 'echarts';

  const {
    data,
    loading = false,
  }: {
    data: AuditLogTimelineEntry[];
    loading?: boolean;
  } = $props();

  // Action type display config (label + color)
  const ACTION_CONFIG: Record<string, { label: string; color: string }> = {
    create: { label: 'Create', color: '#22c55e' }, // green-500
    update: { label: 'Update', color: '#3b82f6' }, // blue-500
    delete: { label: 'Delete', color: '#ef4444' }, // red-500
    restore: { label: 'Restore', color: '#f59e0b' }, // amber-500
  };

  const KNOWN_ACTIONS = ['create', 'update', 'delete', 'restore'];

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    if (!data || data.length === 0) return baseOptions;

    // Collect all unique dates and action types
    const datesSet = new Set(data.map((d) => d.date));
    const actionsSet = new Set(data.map((d) => d.action));

    const dates = Array.from(datesSet).sort();
    // Put known actions first in a consistent order, then any unknown ones
    const actions = [
      ...KNOWN_ACTIONS.filter((a) => actionsSet.has(a)),
      ...Array.from(actionsSet).filter((a) => !KNOWN_ACTIONS.includes(a)),
    ];

    // Build a lookup map: date -> action -> count
    const lookup = new Map<string, Map<string, number>>();
    for (const entry of data) {
      if (!lookup.has(entry.date)) lookup.set(entry.date, new Map());
      lookup.get(entry.date)!.set(entry.action, entry.count);
    }

    const series = actions.map((action) => {
      const cfg = ACTION_CONFIG[action] ?? { label: action, color: '#94a3b8' };
      return {
        name: cfg.label,
        type: 'bar' as const,
        stack: 'total',
        itemStyle: { color: cfg.color },
        data: dates.map((date) => lookup.get(date)?.get(action) ?? 0),
      };
    });

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'axis',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: { color: theme.neutralContent },
        formatter: (params: unknown) => {
          const p = params as Array<{
            axisValue: string;
            seriesName: string;
            value: number;
            marker: string;
          }>;
          if (!p || p.length === 0) return '';
          const total = p.reduce((sum, item) => sum + item.value, 0);
          let html = `<b>${p[0].axisValue}</b><br/>Total: <b>${total}</b><br/><br/>`;
          for (const item of p) {
            if (item.value > 0) {
              html += `${item.marker}${item.seriesName}: <b>${item.value}</b><br/>`;
            }
          }
          return html;
        },
      },
      legend: {
        bottom: 0,
        data: actions.map((a) => ACTION_CONFIG[a]?.label ?? a),
        textStyle: { color: theme.baseContent },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 50 },
      xAxis: {
        type: 'category',
        data: dates.map(formatChartDate),
        axisLabel: { color: theme.baseContent },
        axisLine: { lineStyle: { color: theme.base300 } },
        boundaryGap: true,
      },
      yAxis: {
        type: 'value',
        name: 'Actions',
        minInterval: 1,
        axisLabel: { color: theme.baseContent },
        nameTextStyle: { color: theme.baseContent },
        splitLine: { lineStyle: { color: theme.base300 } },
      },
      series,
    };
  });

  const hasData = $derived(data && data.length > 0);
  const totalActions = $derived(data?.reduce((sum, d) => sum + d.count, 0) ?? 0);
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body">
    <div class="flex items-center justify-between mb-4">
      <h2 class="card-title">
        <Activity class="w-5 h-5" />
        Library Activity
      </h2>
      {#if hasData}
        <span class="text-xs text-base-content/60">{totalActions} total actions</span>
      {/if}
    </div>

    {#if loading}
      <div class="flex items-center justify-center" style="height: 250px;">
        <span class="loading loading-spinner loading-md"></span>
      </div>
    {:else if !hasData}
      <div class="flex flex-col items-center justify-center py-8 text-base-content/60">
        <Activity class="w-12 h-12 mb-2 opacity-30" />
        <p class="text-sm">No activity data available for this period</p>
      </div>
    {:else}
      <div use:echartsAction={{ option: chartOption }} style="width: 100%; height: 250px;"></div>
    {/if}
  </div>
</div>
