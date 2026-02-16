/**
 * Analytics Service - Storage Queries
 *
 * Functions for querying storage usage from D1
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from D1 */

import { images } from '@database';
import { and, eq, isNull, sql } from 'drizzle-orm';

/**
 * Get user's total storage usage from D1
 * Uses Drizzle ORM with SQL aggregation for performance
 */
export async function getStorageUsage(
  drizzleDb: any,
  owner: string
): Promise<{ total_images: number; total_bytes: number }> {
  const result = await drizzleDb
    .select({
      total_images: sql<number>`COUNT(*)`,
      total_bytes: sql<number>`COALESCE(SUM(${images.size_bytes}), 0)`,
    })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.uploaded, 1), isNull(images.deleted_at)))
    .get();

  return {
    total_images: Number(result?.total_images ?? 0),
    total_bytes: Number(result?.total_bytes ?? 0),
  };
}
