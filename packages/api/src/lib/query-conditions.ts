/**
 * Pixelflare CDN - Shared Query Conditions
 *
 * Reusable Drizzle ORM conditions for common filtering patterns.
 */

import { images } from '@database';
import { and, or, sql, isNull } from 'drizzle-orm';

/**
 * Condition that filters to only "visible" images — not soft-deleted and not expired.
 * Use this in any query that should only return images a user can see.
 */
export const imageIsVisible = and(
  isNull(images.deleted_at),
  or(
    isNull(images.expiration_date),
    sql`${images.expiration_date} > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
  )
)!;
