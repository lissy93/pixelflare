/**
 * Pixelflare CDN - User Service
 *
 * Handles user creation and management.
 */

import { users } from '@database';
import { eq } from 'drizzle-orm';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Ensure a user record exists in the database.
 * Creates one if it doesn't exist (upsert pattern).
 * Supports both Cloudflare Access (cfSub) and Auth.js (authjsUserId).
 */
export async function ensureUserExists(
  db: Database | undefined,
  owner: string,
  email: string,
  displayName?: string,
  cfSub?: string,
  authjsUserId?: string
): Promise<void> {
  if (!db) {
    return;
  }

  const logger = createLogger({ operation: 'ensureUserExists', owner });

  try {
    const now = new Date().toISOString();

    // Try to insert the user with all optional fields
    // Use try-catch for backward compatibility (cf_sub/authjs_user_id columns may not exist)
    try {
      await db
        .insert(users)
        .values({
          owner,
          cf_sub: cfSub || null,
          authjs_user_id: authjsUserId || null,
          email,
          display_name: displayName || owner,
          created_at: now,
          updated_at: now,
        })
        .onConflictDoNothing()
        .run();
    } catch {
      // If cf_sub/authjs_user_id columns don't exist, try without them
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

    logger.debug('User ensured', { owner, email, cf_sub: cfSub, authjs_user_id: authjsUserId });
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
export async function getUser(db: Database, owner: string) {
  const result = await db.select().from(users).where(eq(users.owner, owner)).limit(1);

  return result[0] || null;
}

/**
 * Update user profile
 */
export async function updateUser(
  db: Database,
  owner: string,
  updates: { display_name?: string; email?: string }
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
