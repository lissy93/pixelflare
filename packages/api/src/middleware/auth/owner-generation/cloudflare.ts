import { users } from '@database';
import { eq } from 'drizzle-orm';
import {
  MAX_OWNER_USERNAME_LENGTH,
  OWNER_USERNAME_HASH_LENGTH,
  OWNER_USERNAME_PREFIX_LENGTH,
} from '@pixflare/config';
import type { Database } from '@/lib/db';
import { sanitizeUsername, hashUsername } from '../common';
import type { AccessJwtClaims } from '../types';

async function findExistingUser(db: Database, claims: AccessJwtClaims): Promise<string | null> {
  try {
    const bySub = await db.select().from(users).where(eq(users.cf_sub, claims.sub)).limit(1);
    if (bySub.length) return bySub[0].owner;
  } catch {
    // cf_sub column might not exist yet
  }

  try {
    const byEmail = await db.select().from(users).where(eq(users.email, claims.email)).limit(1);
    if (byEmail.length) {
      try {
        await db
          .update(users)
          .set({ cf_sub: claims.sub })
          .where(eq(users.owner, byEmail[0].owner))
          .run();
      } catch {
        // cf_sub column might not exist yet
      }
      return byEmail[0].owner;
    }
  } catch {
    // Query failed
  }

  return null;
}

/**
 * Generate owner ID for Cloudflare Access authentication
 * Strategy: custom username > email prefix, with hash suffix for conflicts
 * Tracks cf_sub to allow same user to reclaim their owner ID
 */
async function generateUniqueOwner(db: Database, claims: AccessJwtClaims): Promise<string> {
  const username = claims.custom?.username || claims.email.split('@')[0];
  const usernameSlug = sanitizeUsername(username).slice(0, MAX_OWNER_USERNAME_LENGTH);

  if (!usernameSlug) {
    return hashUsername(claims.sub, OWNER_USERNAME_HASH_LENGTH);
  }

  try {
    const existing = await db.select().from(users).where(eq(users.owner, usernameSlug)).limit(1);

    if (!existing.length) return usernameSlug;

    if (existing[0].cf_sub === claims.sub) return usernameSlug;
  } catch {
    return usernameSlug;
  }

  const hash = await hashUsername(claims.sub, OWNER_USERNAME_HASH_LENGTH);
  return `${usernameSlug.slice(0, OWNER_USERNAME_PREFIX_LENGTH)}-${hash}`;
}

export async function extractOwnerFromClaims(
  claims: AccessJwtClaims,
  db: Database
): Promise<string> {
  const existing = await findExistingUser(db, claims);
  if (existing) return existing;

  return generateUniqueOwner(db, claims);
}
