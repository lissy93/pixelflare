/**
 * AI Image Processing Utilities
 *
 * Utilities for preparing images for AI analysis:
 * - Downscaling images for cost optimization
 * - Extracting dominant colors using k-means clustering
 */

import { AI_PROCESSING, AI_COLORS } from '@pixflare/config';
import type { RGBColor } from '@pixflare/shared/types';

/**
 * Downscale an image to a specified width using Cloudflare Image Resizing
 * Returns the downscaled image as an ArrayBuffer
 */
export async function downscaleImage(
  imageData: ArrayBuffer,
  targetWidth: number = AI_PROCESSING.DOWNSCALE_WIDTH,
  r2CustomDomain?: string
): Promise<ArrayBuffer> {
  if (!r2CustomDomain) {
    throw new Error('R2 custom domain required for image downscaling');
  }

  const blob = new Blob([imageData], { type: 'image/jpeg' });
  const formData = new FormData();
  formData.append('file', blob);

  const response = await fetch(`https://${r2CustomDomain}/resize`, {
    method: 'POST',
    body: formData,
    cf: {
      image: {
        width: targetWidth,
        fit: 'scale-down',
        format: 'jpeg',
        quality: 85,
      },
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to downscale image: ${response.statusText}`);
  }

  return response.arrayBuffer();
}

/**
 * Extract dominant colors from an image using k-means clustering
 * Returns array of RGB colors with their percentages
 */
export function extractDominantColors(
  imageData: Uint8Array,
  width: number,
  height: number,
  maxColors: number = AI_COLORS.MAX_COLORS
): RGBColor[] {
  const sampleSize = AI_COLORS.SAMPLE_SIZE;
  const sampledPixels: Array<[number, number, number]> = [];

  const stepX = Math.max(1, Math.floor(width / sampleSize));
  const stepY = Math.max(1, Math.floor(height / sampleSize));

  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * 4;
      if (idx + 2 < imageData.length) {
        // eslint-disable-next-line security/detect-object-injection -- Array index access is safe
        sampledPixels.push([imageData[idx], imageData[idx + 1], imageData[idx + 2]]);
      }
    }
  }

  if (sampledPixels.length === 0) {
    return [];
  }

  const clusters = kMeansClustering(sampledPixels, maxColors, AI_COLORS.KMEANS_ITERATIONS);

  const totalPixels = sampledPixels.length;
  const colors: RGBColor[] = clusters
    .map((cluster) => ({
      r: Math.round(cluster.centroid[0]),
      g: Math.round(cluster.centroid[1]),
      b: Math.round(cluster.centroid[2]),
      percentage: cluster.count / totalPixels,
    }))
    .filter((color) => color.percentage >= AI_COLORS.COLOR_THRESHOLD)
    .sort((a, b) => b.percentage - a.percentage);

  return colors;
}

/**
 * K-means clustering algorithm for color quantization
 */
function kMeansClustering(
  pixels: Array<[number, number, number]>,
  k: number,
  maxIterations: number
): Array<{ centroid: [number, number, number]; count: number }> {
  const centroids: Array<[number, number, number]> = [];
  for (let i = 0; i < k; i++) {
    const randomPixel = pixels[Math.floor(Math.random() * pixels.length)];
    centroids.push([...randomPixel]);
  }

  for (let iter = 0; iter < maxIterations; iter++) {
    const clusters: Array<Array<[number, number, number]>> = Array(k)
      .fill(null)
      .map(() => []);

    for (const pixel of pixels) {
      let minDist = Infinity;
      let closestCentroid = 0;

      for (let i = 0; i < k; i++) {
        // eslint-disable-next-line security/detect-object-injection -- Array index is numeric loop counter
        const dist = euclideanDistance(pixel, centroids[i]);
        if (dist < minDist) {
          minDist = dist;
          closestCentroid = i;
        }
      }

      // eslint-disable-next-line security/detect-object-injection -- closestCentroid is controlled numeric value
      clusters[closestCentroid].push(pixel);
    }

    let hasChanged = false;
    for (let i = 0; i < k; i++) {
      // eslint-disable-next-line security/detect-object-injection -- Array index is numeric loop counter
      if (clusters[i].length === 0) continue;

      // eslint-disable-next-line security/detect-object-injection -- Array index is numeric loop counter
      const newCentroid = calculateCentroid(clusters[i]);
      // eslint-disable-next-line security/detect-object-injection -- Array index is numeric loop counter
      if (!arraysEqual(centroids[i], newCentroid)) {
        // eslint-disable-next-line security/detect-object-injection -- Array index is numeric loop counter
        centroids[i] = newCentroid;
        hasChanged = true;
      }
    }

    if (!hasChanged) break;
  }

  const result = centroids.map((centroid, i) => {
    const cluster = pixels.filter((pixel) => {
      let minDist = Infinity;
      let closestCentroid = 0;
      for (let j = 0; j < k; j++) {
        // eslint-disable-next-line security/detect-object-injection -- Array index is numeric loop counter
        const dist = euclideanDistance(pixel, centroids[j]);
        if (dist < minDist) {
          minDist = dist;
          closestCentroid = j;
        }
      }
      return closestCentroid === i;
    });

    return {
      centroid,
      count: cluster.length,
    };
  });

  return result.filter((r) => r.count > 0);
}

/**
 * Calculate Euclidean distance between two RGB colors
 */
function euclideanDistance(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

/**
 * Calculate centroid (average) of a cluster of pixels
 */
function calculateCentroid(pixels: Array<[number, number, number]>): [number, number, number] {
  const sum = pixels.reduce(
    (acc, pixel) => {
      acc[0] += pixel[0];
      acc[1] += pixel[1];
      acc[2] += pixel[2];
      return acc;
    },
    [0, 0, 0]
  );

  const count = pixels.length;
  return [sum[0] / count, sum[1] / count, sum[2] / count];
}

/**
 * Check if two arrays are equal
 */
function arraysEqual(a: [number, number, number], b: [number, number, number]): boolean {
  return Math.abs(a[0] - b[0]) < 1 && Math.abs(a[1] - b[1]) < 1 && Math.abs(a[2] - b[2]) < 1;
}
