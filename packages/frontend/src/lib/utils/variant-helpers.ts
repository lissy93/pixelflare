/**
 * Variant Helper Utilities
 *
 * Functions for classifying, analyzing, and formatting variant data
 */

import type { UsageStatsResource } from '@pixflare/shared/types';
import { VARIANT_PRESETS, VARIANT_CONFIG, type VariantConfig } from '@pixflare/config';

export interface VariantMetrics {
  name: string;
  type: 'preset' | 'dynamic';
  label: string;
  description?: string;
  requests: number;
  bandwidth: number;
  requestsPercent: number;
  bandwidthPercent: number;
  avgBytesPerRequest: number;
  config?: VariantConfig;
  dimensions?: {
    width?: number;
    height?: number;
  };
}

export interface VariantClassification {
  presets: VariantMetrics[];
  dynamic: VariantMetrics[];
  all: VariantMetrics[];
  totalRequests: number;
  totalBandwidth: number;
}

export interface VariantSummary {
  totalVariants: number;
  presetCount: number;
  dynamicCount: number;
  mostUsedVariant: string;
  leastUsedVariant: string;
  bandwidthSaved: number;
  optimizationScore: number;
}

/**
 * Check if a variant name is a preset variant
 */
export function isPresetVariant(name: string): boolean {
  return (VARIANT_PRESETS as readonly string[]).includes(name);
}

/**
 * Get variant configuration for preset variants
 */
export function getVariantConfig(name: string): VariantConfig | null {
  if (!isPresetVariant(name)) return null;
  return VARIANT_CONFIG[name as keyof typeof VARIANT_CONFIG] || null;
}

/**
 * Get display label for a variant
 */
export function getVariantLabel(name: string): string {
  const config = getVariantConfig(name);
  if (config) return config.label;

  // For dynamic variants, parse and format nicely
  const dims = parseDynamicVariantDimensions(name);
  if (dims.width && dims.height) {
    return `Custom - ${dims.width}×${dims.height}px`;
  } else if (dims.width) {
    return `Custom - ${dims.width}px width`;
  } else if (dims.height) {
    return `Custom - ${dims.height}px height`;
  }

  return `Custom - ${name}`;
}

/**
 * Parse dimensions from dynamic variant names
 * Supports formats: w512, h512, w512h384, 512x384, etc.
 */
export function parseDynamicVariantDimensions(name: string): {
  width?: number;
  height?: number;
} {
  const result: { width?: number; height?: number } = {};

  // Match w512, w1024, etc.
  const wMatch = name.match(/w(\d+)/i);
  if (wMatch) {
    result.width = parseInt(wMatch[1], 10);
  }

  // Match h512, h1024, etc.
  const hMatch = name.match(/h(\d+)/i);
  if (hMatch) {
    result.height = parseInt(hMatch[1], 10);
  }

  // Match 512x384, 1024x768, etc.
  const dimMatch = name.match(/^(\d+)x(\d+)$/i);
  if (dimMatch && !result.width && !result.height) {
    result.width = parseInt(dimMatch[1], 10);
    result.height = parseInt(dimMatch[2], 10);
  }

  return result;
}

/**
 * Classify and calculate metrics for all variants
 */
export function classifyVariants(stats: UsageStatsResource | null): VariantClassification {
  if (!stats?.bandwidth?.by_variant_by_day || stats.bandwidth.by_variant_by_day.length === 0) {
    return {
      presets: [],
      dynamic: [],
      all: [],
      totalRequests: 0,
      totalBandwidth: 0,
    };
  }

  // Aggregate bandwidth by variant
  const variantBandwidth = new Map<string, number>();
  for (const item of stats.bandwidth.by_variant_by_day) {
    const variant = item.variant || 'original';
    variantBandwidth.set(variant, (variantBandwidth.get(variant) || 0) + item.bytes);
  }

  // Aggregate requests by variant from image_flow
  const variantRequests = new Map<string, number>();
  if (stats.image_flow) {
    for (const item of stats.image_flow) {
      const variant = item.variant || 'original';
      variantRequests.set(variant, (variantRequests.get(variant) || 0) + item.requests);
    }
  }

  const totalBandwidth = Array.from(variantBandwidth.values()).reduce((sum, v) => sum + v, 0);
  const totalRequests = Array.from(variantRequests.values()).reduce((sum, v) => sum + v, 0);

  // Build metrics for each variant
  const allMetrics: VariantMetrics[] = [];
  const variants = new Set([...variantBandwidth.keys(), ...variantRequests.keys()]);

  for (const name of variants) {
    const requests = variantRequests.get(name) || 0;
    const bandwidth = variantBandwidth.get(name) || 0;
    const type = isPresetVariant(name) ? 'preset' : 'dynamic';
    const config = getVariantConfig(name);

    allMetrics.push({
      name,
      type,
      label: getVariantLabel(name),
      description: config?.description,
      requests,
      bandwidth,
      requestsPercent: totalRequests > 0 ? (requests / totalRequests) * 100 : 0,
      bandwidthPercent: totalBandwidth > 0 ? (bandwidth / totalBandwidth) * 100 : 0,
      avgBytesPerRequest: requests > 0 ? bandwidth / requests : 0,
      config: config || undefined,
      dimensions: type === 'dynamic' ? parseDynamicVariantDimensions(name) : undefined,
    });
  }

  // Sort by requests descending
  allMetrics.sort((a, b) => b.requests - a.requests);

  return {
    presets: allMetrics.filter((v) => v.type === 'preset'),
    dynamic: allMetrics.filter((v) => v.type === 'dynamic'),
    all: allMetrics,
    totalRequests,
    totalBandwidth,
  };
}

/**
 * Calculate high-level variant summary metrics
 */
export function calculateVariantSummary(
  classification: VariantClassification,
  stats: UsageStatsResource | null
): VariantSummary {
  const { all, totalRequests, totalBandwidth } = classification;

  if (all.length === 0 || !stats) {
    return {
      totalVariants: 0,
      presetCount: 0,
      dynamicCount: 0,
      mostUsedVariant: 'N/A',
      leastUsedVariant: 'N/A',
      bandwidthSaved: 0,
      optimizationScore: 0,
    };
  }

  const presetCount = classification.presets.length;
  const dynamicCount = classification.dynamic.length;

  // Most and least used variants
  const mostUsed = all[0]?.name || 'N/A';
  const leastUsed = all[all.length - 1]?.name || 'N/A';

  // Calculate bandwidth savings
  const originalVariant = all.find((v) => v.name === 'original');
  const originalRequests = originalVariant?.requests || 0;
  const originalAvgBytes = originalVariant?.avgBytesPerRequest || 0;

  // Hypothetical bandwidth if all requests used original
  const hypotheticalBandwidth = originalAvgBytes * totalRequests;
  const bandwidthSaved = Math.max(0, hypotheticalBandwidth - totalBandwidth);

  // Optimization score: percentage of requests NOT using original
  const optimizationScore =
    totalRequests > 0 ? ((totalRequests - originalRequests) / totalRequests) * 100 : 0;

  return {
    totalVariants: all.length,
    presetCount,
    dynamicCount,
    mostUsedVariant: mostUsed,
    leastUsedVariant: leastUsed,
    bandwidthSaved,
    optimizationScore: Math.round(optimizationScore),
  };
}

/**
 * Get color for variant type
 */
export function getVariantTypeColor(type: 'preset' | 'dynamic'): string {
  return type === 'preset' ? 'primary' : 'accent';
}

/**
 * Get optimization recommendation based on usage patterns
 */
export function getOptimizationRecommendation(
  summary: VariantSummary,
  classification: VariantClassification
): {
  level: 'excellent' | 'good' | 'needs-improvement' | 'poor';
  message: string;
  tips: string[];
} {
  const { optimizationScore } = summary;
  const originalVariant = classification.all.find((v) => v.name === 'original');
  const originalPercent = originalVariant?.requestsPercent || 0;

  if (optimizationScore >= 80) {
    return {
      level: 'excellent',
      message: 'Excellent variant optimization! Most requests use optimized variants.',
      tips: ['Keep monitoring variant usage', 'Consider A/B testing new variants'],
    };
  } else if (optimizationScore >= 60) {
    return {
      level: 'good',
      message: 'Good variant usage, but there is room for improvement.',
      tips: [
        `${Math.round(originalPercent)}% of requests use original resolution`,
        'Consider implementing responsive images with srcset',
        'Use smaller variants for thumbnails and previews',
      ],
    };
  } else if (optimizationScore >= 40) {
    return {
      level: 'needs-improvement',
      message: 'Many requests are using original resolution images.',
      tips: [
        `${Math.round(originalPercent)}% of requests fetch full resolution`,
        'Add /w512 or /w1024 to image URLs for better performance',
        'Use thumbnail variants for image galleries',
        'Implement lazy loading with smaller initial variants',
      ],
    };
  } else {
    return {
      level: 'poor',
      message: 'Most requests are using original resolution. Significant optimization opportunity!',
      tips: [
        `${Math.round(originalPercent)}% of requests use unoptimized images`,
        'Start using variant URLs immediately (e.g., /w512, /w1024)',
        'Original images should only be used when absolutely necessary',
        'Could save significant bandwidth with proper variant usage',
      ],
    };
  }
}
