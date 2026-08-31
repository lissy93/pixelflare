<script lang="ts">
  import { onMount } from 'svelte';
  import { echartsAction } from '$lib/actions/echarts';
  import {
    getEChartsBaseOptions,
    getEChartsTheme,
    getChartColorPalette,
  } from '$lib/utils/echarts-theme';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { Lightbulb } from '@lucide/svelte';
  import type { EChartsOption } from 'echarts';

  const {
    requestsByVariant,
    bandwidthByVariant,
    height = '280px',
  }: {
    requestsByVariant: Record<string, number>;
    bandwidthByVariant: Record<string, number>;
    height?: string;
  } = $props();

  let isMobile = $state(false);

  onMount(() => {
    const checkMobile = () => {
      isMobile = window.innerWidth < 768;
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  });

  const variants = $derived(Object.keys(requestsByVariant));
  const colors = getChartColorPalette();
  const variantColors = $derived(
    Object.fromEntries(variants.map((v, i) => [v, colors[i % colors.length]]))
  );

  const chartHeight = $derived(isMobile ? '380px' : height);

  const totalRequests = $derived(
    Object.values(requestsByVariant).reduce((sum, val) => sum + val, 0)
  );

  const originalPct = $derived(() => {
    const originalRequests = requestsByVariant['original'] || 0;
    return totalRequests > 0 ? (originalRequests / totalRequests) * 100 : 0;
  });

  const alertType = $derived(() => {
    if (totalRequests === 0) return 'info';
    if (originalPct() > 60) return 'error';
    if (originalPct() > 40) return 'warning';
    return 'success';
  });

  const optimizationTip = $derived(() => {
    if (totalRequests === 0) return 'Not enough data to provide optimization tips yet.';
    const pct = Math.round(originalPct());
    if (originalPct() > 60) {
      return `${pct}% of requests fetch full resolution. Use smaller variants to speed up your site and reduce bandwidth.`;
    }
    if (originalPct() > 40) {
      return `${pct}% of requests use full resolution. Consider optimizing with smaller variants for better performance.`;
    }
    return `Great! Only ${pct}% use full resolution. Optimized variants improve load times and reduce bandwidth.`;
  });

  const chartOption = $derived.by((): EChartsOption => {
    const baseOptions = getEChartsBaseOptions();
    const theme = getEChartsTheme();

    const requestsData = variants.map((v) => ({
      name: v,
      value: requestsByVariant[v],
      itemStyle: { color: variantColors[v] },
    }));

    const bandwidthData = variants.map((v) => ({
      name: v,
      value: bandwidthByVariant[v] || 0,
      itemStyle: { color: variantColors[v] },
    }));

    const topVariants = [...variants]
      .sort((a, b) => requestsByVariant[b] - requestsByVariant[a])
      .slice(0, 8);

    return {
      ...baseOptions,
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.neutral,
        borderColor: theme.neutral,
        textStyle: { color: theme.neutralContent },
      },
      legend: {
        orient: isMobile ? 'horizontal' : 'vertical',
        right: isMobile ? 'center' : '-10%',
        bottom: isMobile ? 0 : undefined,
        top: isMobile ? undefined : 'center',
        textStyle: { color: theme.baseContent },
        data: topVariants,
        formatter: (name: string) => {
          const req = requestsByVariant[name];
          const bw = bandwidthByVariant[name];
          return isMobile ? name : `${name}\n${formatNumber(req)} req · ${formatBytes(bw)}`;
        },
      },
      series: [
        {
          name: 'Requests',
          type: 'pie',
          radius: ['55%', '75%'],
          center: isMobile ? ['50%', '45%'] : ['25%', '50%'],
          itemStyle: {
            borderRadius: 0,
            borderColor: baseOptions.backgroundColor,
            borderWidth: 0,
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold',
              formatter: '{b}\n{d}%',
            },
          },
          data: requestsData,
          tooltip: {
            formatter: (params: unknown) => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const p = params as any;
              return `<b>${p.name}</b><br>Requests: ${formatNumber(p.value)} (${p.percent}%)`;
            },
          },
        },
        {
          name: 'Bandwidth',
          type: 'pie',
          radius: ['0%', '48%'],
          center: isMobile ? ['50%', '45%'] : ['25%', '50%'],
          itemStyle: {
            borderRadius: 1,
            borderColor: baseOptions.backgroundColor,
            borderWidth: 1,
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold',
              formatter: '{b}\n{d}%',
            },
          },
          data: bandwidthData,
          tooltip: {
            formatter: (params: unknown) => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const p = params as any;
              return `<b>${p.name}</b><br>Bandwidth: ${formatBytes(p.value)} (${p.percent}%)`;
            },
          },
        },
      ],
    };
  });
</script>

<div class="grid grid-cols-1 gap-4">
  <div style="height: {chartHeight}" use:echartsAction={{ option: chartOption }}></div>

  <div role="alert" class="alert alert-soft alert-{alertType()}">
    <Lightbulb class="w-5 h-5" />
    <div class="text-sm">
      {optimizationTip()}
    </div>
  </div>
</div>
