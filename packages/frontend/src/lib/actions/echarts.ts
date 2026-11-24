/**
 * ECharts Svelte Action
 *
 * Initializes and manages ECharts instances with automatic cleanup and responsive behavior.
 */

import * as echarts from 'echarts';
import type { EChartsOption, ECharts, ECElementEvent } from 'echarts';

export interface EChartsActionParams {
  option: EChartsOption;
  loading?: boolean;
  theme?: 'light' | 'dark' | object;
  notMerge?: boolean;
  lazyUpdate?: boolean;
  onClick?: (event: ECElementEvent) => void;
}

/**
 * Svelte action for initializing and managing ECharts instances
 *
 * Usage:
 * <div use:echartsAction={{ option: chartOptions, loading: isLoading }} />
 */
export function echartsAction(node: HTMLElement, params: EChartsActionParams) {
  let chart: ECharts | null = null;
  let resizeObserver: ResizeObserver | null = null;
  // Looked up on each click, so update() can swap the handler without rebinding
  let onClick = params.onClick;

  function init() {
    if (chart) {
      chart.dispose();
    }

    // Check if element is visible before initializing
    // Skip initialization if element has no dimensions (hidden)
    const rect = node.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      // Schedule retry for when element becomes visible
      return;
    }

    // Initialize chart
    chart = echarts.init(node, params.theme, {
      renderer: 'canvas',
    });

    chart.on('click', (event) => onClick?.(event));

    // Set options
    if (params.option) {
      chart.setOption(params.option, {
        notMerge: params.notMerge ?? false,
        lazyUpdate: params.lazyUpdate ?? false,
      });
    }

    // Handle loading state
    if (params.loading) {
      chart.showLoading('default', {
        text: 'Loading...',
        color: 'oklch(var(--p))',
        maskColor: 'rgba(0, 0, 0, 0.05)',
      });
    } else {
      chart.hideLoading();
    }

    // Setup resize observer for responsive charts
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        // If chart wasn't initialized (was hidden), try to initialize now
        if (!chart) {
          const rect = node.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            init();
          }
        } else {
          chart.resize();
        }
      });
      resizeObserver.observe(node);
    }

    // Fallback resize on window resize
    window.addEventListener('resize', handleResize);
  }

  function handleResize() {
    // If chart wasn't initialized (was hidden), try to initialize now
    if (!chart) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        init();
      }
    } else {
      chart.resize();
    }
  }

  function cleanup() {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', handleResize);
    if (chart) {
      chart.dispose();
      chart = null;
    }
  }

  // Initialize on mount
  init();

  return {
    update(newParams: EChartsActionParams) {
      onClick = newParams.onClick;
      if (!chart) return;

      // Update options if changed
      if (newParams.option) {
        chart.setOption(newParams.option, {
          notMerge: newParams.notMerge ?? false,
          lazyUpdate: newParams.lazyUpdate ?? false,
        });
      }

      // Update loading state
      if (newParams.loading) {
        chart.showLoading('default', {
          text: 'Loading...',
          color: 'oklch(var(--p))',
          maskColor: 'rgba(0, 0, 0, 0.05)',
        });
      } else {
        chart.hideLoading();
      }
    },
    destroy() {
      cleanup();
    },
  };
}

/**
 * Get chart instance from a node (for advanced usage)
 */
export function getChartInstance(node: HTMLElement): ECharts | undefined {
  return echarts.getInstanceByDom(node);
}
