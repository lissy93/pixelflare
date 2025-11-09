/**
 * PixelFlare CDN - D1 Database Client
 *
 * Drizzle ORM setup and query helpers.
 */

import { drizzle } from 'drizzle-orm/d1';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '../../../database/schema';

export type Database = DrizzleD1Database<typeof schema>;

/**
 * Get Drizzle database instance
 */
export function getDb(d1: D1Database): Database {
  return drizzle(d1, { schema });
}

/**
 * Check if a database error is a unique constraint violation
 */
export function isUniqueConstraintError(error: unknown): boolean {
  if (error instanceof Error) {
    return error.message.includes('UNIQUE constraint failed');
  }
  return false;
}

/**
 * Check if a database error is a foreign key constraint violation
 */
export function isForeignKeyError(error: unknown): boolean {
  if (error instanceof Error) {
    return error.message.includes('FOREIGN KEY constraint failed');
  }
  return false;
}
