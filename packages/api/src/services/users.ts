/**
 * PixelFlare CDN - User Service
 *
 * Handles user creation and management.
 */

import { eq } from 'drizzle-orm';
import { users } from '../../../database/schema';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Ensure a user record exists in the database.
 * Creates one if it doesn't exist (upsert pattern).
 */
export async function ensureUserExists(
  owner: string,
  email: string,
  displayName?: string,
  db?: Database,
  cfSub?: string
): Promise<void> {
  if (!db) {
    return;
  }

  const logger = createLogger({ operation: 'ensureUserExists', owner });

  try {
    const now = new Date().toISOString();

    // Try to insert the user with cf_sub if provided
    // Use try-catch for backward compatibility (cf_sub column may not exist)
    try {
      await db
        .insert(users)
        .values({
          owner,
          cf_sub: cfSub || null,
          email,
          display_name: displayName || owner,
          created_at: now,
          updated_at: now,
        })
        .onConflictDoNothing()
        .run();
    } catch (insertError) {
      // If cf_sub column doesn't exist, try without it
      await db
        .insert(users)
        .values({
          owner,
          email,
          display_name: displayName || owner,
          created_at: now,
          updated_at: now,
        })
        .onConflictDoNothing()
        .run();
    }

    logger.debug('User ensured', { owner, email, cf_sub: cfSub });
  } catch (error) {
    // Log but don't fail - user might already exist
    logger.warn('Failed to ensure user exists', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Get user by owner slug
 */
export async function getUser(owner: string, db: Database) {
  const result = await db.select().from(users).where(eq(users.owner, owner)).limit(1);

  return result[0] || null;
}

/**
 * Update user profile
 */
export async function updateUser(
  owner: string,
  updates: { display_name?: string; email?: string },
  db: Database
) {
  const now = new Date().toISOString();

  await db
    .update(users)
    .set({
      ...updates,
      updated_at: now,
    })
    .where(eq(users.owner, owner))
    .run();
}
