import { users } from '@database';
import { eq } from 'drizzle-orm';
import { MAX_OWNER_USERNAME_LENGTH } from '@pixflare/config';
import { sanitizeUsername, hashUsername } from '../common';
import type { Database } from '@/lib/db';

/**
 * Generate owner ID for Auth.js authentication
 * Strategy: OAuth name > email prefix, with digit suffix for conflicts
 * Allows same email to reuse owner ID across OAuth providers
 * 1. Try username from OAuth provider
 * 2. Try email prefix
 * 3. Append digits (1, 2, 3...) until unique
 */
export async function generateOwnerIdForAuthJS(
  db: Database,
  email: string,
  name?: string
): Promise<string> {
  const isOwnerAvailable = async (ownerId: string): Promise<boolean> => {
    const existing = await db.select().from(users).where(eq(users.owner, ownerId)).limit(1);
    return existing.length === 0 || existing[0].email === email;
  };

  const clean = (str: string) =>
    sanitizeUsername(str).slice(0, MAX_OWNER_USERNAME_LENGTH);

  if (name) {
    const username = clean(name);
    if (username && (await isOwnerAvailable(username))) {
      return username;
    }
  }

  const emailPrefix = clean(email.split('@')[0]);
  if (emailPrefix && (await isOwnerAvailable(emailPrefix))) {
    return emailPrefix;
  }

  const base = emailPrefix || clean(email.split('@')[0]) || 'user';
  for (let i = 1; i < 1000; i++) {
    const candidate = `${base}${i}`;
    if (await isOwnerAvailable(candidate)) {
      return candidate;
    }
  }

  return base + (await hashUsername(email, 6));
}
