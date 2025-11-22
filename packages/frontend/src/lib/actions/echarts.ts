/**
 * ECharts Svelte Action
 *
 * Initializes and manages ECharts instances with automatic cleanup and responsive behavior.
 */

import * as echarts from 'echarts';
import type { EChartsOption, ECharts } from 'echarts';

export interface EChartsActionParams {
	option: EChartsOption;
	loading?: boolean;
	theme?: 'light' | 'dark' | object;
	notMerge?: boolean;
	lazyUpdate?: boolean;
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

	function init() {
		if (chart) {
			chart.dispose();
		}

		// Initialize chart
		chart = echarts.init(node, params.theme, {
			renderer: 'canvas',
		});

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
				chart?.resize();
			});
			resizeObserver.observe(node);
		}

		// Fallback resize on window resize
		window.addEventListener('resize', handleResize);
	}

	function handleResize() {
		chart?.resize();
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
