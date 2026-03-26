/**
 * User Profile Service
 * Handles user public profile information
 */

import { users } from '@database';
import { eq } from 'drizzle-orm';
import type { ProfileResource, UpdateProfileRequest } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';
import { NotFoundError, ValidationError } from '@/lib/errors';

/**
 * Get user profile
 */
export async function getProfile(db: Database, owner: string): Promise<ProfileResource> {
  const result = await db
    .select({
      owner: users.owner,
      name: users.name,
      profile_picture: users.profile_picture,
      bio: users.bio,
      website: users.website,
      github: users.github,
      profile_visibility: users.profile_visibility,
    })
    .from(users)
    .where(eq(users.owner, owner))
    .get();

  if (!result) {
    throw new NotFoundError('User not found');
  }

  return {
    owner: result.owner,
    name: result.name,
    profile_picture: result.profile_picture,
    bio: result.bio,
    website: result.website,
    github: result.github,
    profile_visibility: (result.profile_visibility ?? 'public') as 'public' | 'private',
  };
}

/**
 * Update user profile
 */
export async function updateProfile(
  db: Database,
  owner: string,
  updates: UpdateProfileRequest
): Promise<ProfileResource> {
  if (updates.bio !== undefined && updates.bio !== null && updates.bio.length > 256) {
    throw new ValidationError('Bio must be 256 characters or less');
  }

  const set: Partial<Record<string, string | null>> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.name !== undefined) set.name = updates.name;
  if (updates.profile_picture !== undefined) set.profile_picture = updates.profile_picture;
  if (updates.bio !== undefined) set.bio = updates.bio;
  if (updates.website !== undefined) set.website = updates.website;
  if (updates.github !== undefined) set.github = updates.github;
  if (updates.profile_visibility !== undefined) set.profile_visibility = updates.profile_visibility;

  // Only updated_at — nothing to change
  if (Object.keys(set).length === 1) {
    return getProfile(db, owner);
  }

  await db.update(users).set(set).where(eq(users.owner, owner)).run();

  return getProfile(db, owner);
}
