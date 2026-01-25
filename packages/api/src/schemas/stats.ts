/**
 * Stats API Schemas
 *
 * Zod schemas and TypeScript types for global statistics endpoints
 */

import { z } from 'zod';

/**
 * Global stats response schema
 */
export const globalStatsResponseSchema = z.object({
  total_images: z.number().int().nonnegative(),
  total_users: z.number().int().nonnegative(),
  total_requests: z.number().int().nonnegative(),
  total_bandwidth_bytes: z.number().int().nonnegative(),
  cached_at: z.string().datetime(),
  cache_ttl_seconds: z.number().int().positive(),
});

export type GlobalStatsResponse = z.infer<typeof globalStatsResponseSchema>;
