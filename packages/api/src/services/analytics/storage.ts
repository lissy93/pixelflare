/**
 * Analytics Service - Storage Queries
 *
 * Functions for querying storage usage from D1
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from D1 */

import { images } from '@database';
import { and, eq, isNull } from 'drizzle-orm';

/**
 * Get user's total storage usage from D1
 * Uses Drizzle ORM for querying
 */
export async function getStorageUsage(
  drizzleDb: any,
  owner: string
): Promise<{ total_images: number; total_bytes: number }> {
  const result = await drizzleDb
    .select({ bytes: images.size_bytes })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.uploaded, 1), isNull(images.deleted_at)))
    .all();

  const total_images = result.length;
  const total_bytes = result.reduce((acc: number, row: any) => acc + (row.bytes || 0), 0);

  return { total_images, total_bytes };
}
