/**
 * Format Helper Utilities
 *
 * Functions for analyzing and formatting image format statistics
 */

import type { UsageStatsResource } from '@pixflare/shared/types';
import { Zap, ImageIcon } from 'lucide-svelte';
import type { ComponentType } from 'svelte';

export interface FormatMetrics {
  format: string;
  label: string;
  requests: number;
  bandwidth: number;
  requestsPercent: number;
  bandwidthPercent: number;
  avgBytesPerRequest: number;
  efficiencyScore: number; // 0-100, higher is better
  isModern: boolean;
}

export interface FormatSavings {
  currentBandwidth: number;
  optimizedBandwidth: number;
  savings: number;
  savingsPercent: number;
  bestFormat: string;
  potentialSavings: Map<string, { bandwidth: number; savings: number; savingsPercent: number }>;
}

export interface FormatInsights {
  modernAdoption: number; // Percentage of requests using WebP/AVIF
  avgEfficiency: number; // Average efficiency score across all formats
  bestFormat: string;
  worstFormat: string;
  totalRequests: number;
  totalBandwidth: number;
  recommendationLevel: 'excellent' | 'good' | 'needs-improvement' | 'poor';
  recommendationMessage: string;
  actionItems: string[];
}

/**
 * Check if a format is considered modern (WebP or AVIF)
 */
export function isModernFormat(format: string): boolean {
  const normalized = format.toLowerCase();
  return normalized === 'webp' || normalized === 'avif';
}

/**
 * Get human-readable label for format
 */
export function getFormatLabel(format: string): string {
  const labels: Record<string, string> = {
    original: 'Original',
    webp: 'WebP',
    avif: 'AVIF',
    jpeg: 'JPEG',
    jpg: 'JPEG',
    png: 'PNG',
    gif: 'GIF',
    bmp: 'BMP',
    tiff: 'TIFF',
  };
  return labels[format.toLowerCase()] || format.toUpperCase();
}

/**
 * Get color for format based on efficiency
 */
export function getFormatColor(format: string): string {
  const normalized = format.toLowerCase();
  const colors: Record<string, string> = {
    avif: '#10b981', // emerald-500 - most efficient
    webp: '#3b82f6', // blue-500 - very efficient
    jpeg: '#f59e0b', // amber-500 - moderate
    jpg: '#f59e0b',
    png: '#ef4444', // red-500 - less efficient
    gif: '#ef4444',
    original: '#dc2626', // red-600 - least efficient
  };
  return colors[normalized] || '#6b7280'; // gray-500 default
}

/**
 * Get icon for format
 */
export function getFormatIcon(format: string): ComponentType {
  const normalized = format.toLowerCase();
  if (normalized === 'avif' || normalized === 'webp') {
    return Zap; // Modern formats
  }
  return ImageIcon; // Legacy formats
}

/**
 * Calculate efficiency score for a format (0-100)
 * Lower avgBytesPerRequest = higher efficiency
 */
function calculateEfficiencyScore(avgBytesPerRequest: number, allAvgSizes: number[]): number {
  if (allAvgSizes.length === 0) return 0;

  const minSize = Math.min(...allAvgSizes);
  const maxSize = Math.max(...allAvgSizes);

  if (maxSize === minSize) return 100;

  // Invert the scale: smaller size = higher score
  // Clamp between 0 and 1 to handle edge cases
  const normalizedScore = Math.max(
    0,
    Math.min(1, 1 - (avgBytesPerRequest - minSize) / (maxSize - minSize))
  );
  return Math.round(normalizedScore * 100);
}

/**
 * Calculate comprehensive format metrics from usage stats
 */
export function calculateFormatMetrics(stats: UsageStatsResource | null): FormatMetrics[] {
  if (!stats || !stats.requests.by_format) {
    return [];
  }

  const formatRequests = stats.requests.by_format || {};
  const totalRequests = Object.values(formatRequests).reduce((sum, count) => sum + count, 0);

  // Aggregate bandwidth by format from time series
  const formatBandwidth = new Map<string, number>();
  if (stats.bandwidth.by_format_by_day) {
    for (const item of stats.bandwidth.by_format_by_day) {
      const current = formatBandwidth.get(item.format) || 0;
      formatBandwidth.set(item.format, current + item.bytes);
    }
  }

  const totalBandwidth = Array.from(formatBandwidth.values()).reduce(
    (sum, bytes) => sum + bytes,
    0
  );

  // Calculate metrics for each format - first pass to collect avgBytesPerRequest
  const allAvgSizes: number[] = [];
  const formatData: Array<{
    format: string;
    requests: number;
    bandwidth: number;
    avgBytesPerRequest: number;
  }> = [];

  for (const [format, requests] of Object.entries(formatRequests)) {
    if (requests === 0) continue;
    const bandwidth = formatBandwidth.get(format) || 0;
    const avgBytesPerRequest = bandwidth / requests;
    allAvgSizes.push(avgBytesPerRequest);
    formatData.push({ format, requests, bandwidth, avgBytesPerRequest });
  }

  // Second pass to calculate efficiency scores with full context
  const metrics: FormatMetrics[] = formatData.map(
    ({ format, requests, bandwidth, avgBytesPerRequest }) => ({
      format,
      label: getFormatLabel(format),
      requests,
      bandwidth,
      requestsPercent: totalRequests > 0 ? (requests / totalRequests) * 100 : 0,
      bandwidthPercent: totalBandwidth > 0 ? (bandwidth / totalBandwidth) * 100 : 0,
      avgBytesPerRequest,
      efficiencyScore: calculateEfficiencyScore(avgBytesPerRequest, allAvgSizes),
      isModern: isModernFormat(format),
    })
  );

  // Sort by requests descending
  return metrics.sort((a, b) => b.requests - a.requests);
}

/**
 * Calculate potential bandwidth savings if all requests used optimal formats
 */
export function calculateFormatSavings(metrics: FormatMetrics[]): FormatSavings | null {
  if (metrics.length === 0) {
    return null;
  }

  const totalRequests = metrics.reduce((sum, m) => sum + m.requests, 0);
  const totalBandwidth = metrics.reduce((sum, m) => sum + m.bandwidth, 0);

  // Find best format (smallest avgBytesPerRequest among non-original formats)
  const nonOriginalFormats = metrics.filter((m) => m.format.toLowerCase() !== 'original');
  if (nonOriginalFormats.length === 0) {
    return null;
  }

  const bestFormat = nonOriginalFormats.sort(
    (a, b) => a.avgBytesPerRequest - b.avgBytesPerRequest
  )[0];

  // Calculate savings for each format conversion
  const potentialSavings = new Map<
    string,
    { bandwidth: number; savings: number; savingsPercent: number }
  >();

  for (const format of ['webp', 'avif']) {
    const formatMetric = metrics.find((m) => m.format.toLowerCase() === format);
    if (formatMetric) {
      const optimizedBandwidth = formatMetric.avgBytesPerRequest * totalRequests;
      const savings = totalBandwidth - optimizedBandwidth;
      const savingsPercent = totalBandwidth > 0 ? (savings / totalBandwidth) * 100 : 0;

      potentialSavings.set(format, {
        bandwidth: optimizedBandwidth,
        savings,
        savingsPercent,
      });
    }
  }

  const optimizedBandwidth = bestFormat.avgBytesPerRequest * totalRequests;
  const savings = totalBandwidth - optimizedBandwidth;
  const savingsPercent = totalBandwidth > 0 ? (savings / totalBandwidth) * 100 : 0;

  return {
    currentBandwidth: totalBandwidth,
    optimizedBandwidth,
    savings,
    savingsPercent,
    bestFormat: bestFormat.format,
    potentialSavings,
  };
}

/**
 * Generate actionable insights from format metrics
 */
export function generateFormatInsights(metrics: FormatMetrics[]): FormatInsights {
  if (metrics.length === 0) {
    return {
      modernAdoption: 0,
      avgEfficiency: 0,
      bestFormat: 'unknown',
      worstFormat: 'unknown',
      totalRequests: 0,
      totalBandwidth: 0,
      recommendationLevel: 'poor',
      recommendationMessage: 'No format data available',
      actionItems: [],
    };
  }

  const totalRequests = metrics.reduce((sum, m) => sum + m.requests, 0);
  const totalBandwidth = metrics.reduce((sum, m) => sum + m.bandwidth, 0);

  // Calculate modern format adoption
  const modernRequests = metrics.filter((m) => m.isModern).reduce((sum, m) => sum + m.requests, 0);
  const modernAdoption = totalRequests > 0 ? (modernRequests / totalRequests) * 100 : 0;

  // Calculate average efficiency
  const avgEfficiency =
    metrics.reduce((sum, m) => sum + m.efficiencyScore * m.requests, 0) / totalRequests;

  // Find best and worst formats
  const sortedByEfficiency = [...metrics].sort((a, b) => b.efficiencyScore - a.efficiencyScore);
  const bestFormat = sortedByEfficiency[0]?.format || 'unknown';
  const worstFormat = sortedByEfficiency[sortedByEfficiency.length - 1]?.format || 'unknown';

  // Determine recommendation level
  let recommendationLevel: FormatInsights['recommendationLevel'];
  let recommendationMessage: string;
  const actionItems: string[] = [];

  if (modernAdoption >= 80) {
    recommendationLevel = 'excellent';
    recommendationMessage = `Excellent! ${modernAdoption.toFixed(0)}% of requests use modern formats (WebP/AVIF).`;
    actionItems.push('Continue monitoring format performance');
    actionItems.push('Consider testing newer formats as they become available');
  } else if (modernAdoption >= 60) {
    recommendationLevel = 'good';
    recommendationMessage = `Good format adoption at ${modernAdoption.toFixed(0)}%, but there's room for improvement.`;
    actionItems.push('Enable AVIF for Chrome and Firefox users (typically 40-50% of traffic)');
    actionItems.push('Add WebP with JPEG fallback for remaining users');
    actionItems.push(`Potential to save ${(100 - modernAdoption).toFixed(0)}% more bandwidth`);
  } else if (modernAdoption >= 40) {
    recommendationLevel = 'needs-improvement';
    recommendationMessage = `Only ${modernAdoption.toFixed(0)}% use modern formats. Missing significant bandwidth savings.`;
    actionItems.push('Implement <picture> elements with WebP/AVIF sources');
    actionItems.push('Enable automatic format conversion on your CDN');
    actionItems.push('Use Accept header to serve optimal formats');
    actionItems.push('Could reduce bandwidth by up to 45% with full modern format adoption');
  } else {
    recommendationLevel = 'poor';
    recommendationMessage = `Critical: ${(100 - modernAdoption).toFixed(0)}% of requests use legacy formats.`;
    actionItems.push('Immediately enable WebP support (compatible with 95%+ of browsers)');
    actionItems.push('Add AVIF support for Chromium browsers');
    actionItems.push('Implement Content Negotiation based on Accept header');
    actionItems.push('Expected bandwidth reduction: 40-50%');
  }

  return {
    modernAdoption,
    avgEfficiency,
    bestFormat,
    worstFormat,
    totalRequests,
    totalBandwidth,
    recommendationLevel,
    recommendationMessage,
    actionItems,
  };
}
