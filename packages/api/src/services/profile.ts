/**
 * User Profile Service
 * Handles user public profile information
 */

import type { D1Database } from '@cloudflare/workers-types';
import type { ProfileResource, UpdateProfileRequest } from '@pixflare/shared/types';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';

/**
 * Get user profile
 */
export async function getProfile(
  db: D1Database,
  owner: string
): Promise<ProfileResource> {
  const stmt = db.prepare(
    `SELECT owner, name, profile_picture, bio, website, github, profile_visibility
     FROM users
     WHERE owner = ?`
  );

  const result = await stmt.bind(owner).first<{
    owner: string;
    name: string | null;
    profile_picture: string | null;
    bio: string | null;
    website: string | null;
    github: string | null;
    profile_visibility: 'public' | 'private';
  }>();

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
    profile_visibility: result.profile_visibility,
  };
}

/**
 * Update user profile
 */
export async function updateProfile(
  db: D1Database,
  owner: string,
  updates: UpdateProfileRequest
): Promise<ProfileResource> {
  // Validate bio length
  if (updates.bio !== undefined && updates.bio !== null && updates.bio.length > 256) {
    throw new ValidationError('Bio must be 256 characters or less');
  }

  // Build update query dynamically
  const fields: string[] = [];
  const values: (string | null)[] = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }

  if (updates.profile_picture !== undefined) {
    fields.push('profile_picture = ?');
    values.push(updates.profile_picture);
  }

  if (updates.bio !== undefined) {
    fields.push('bio = ?');
    values.push(updates.bio);
  }

  if (updates.website !== undefined) {
    fields.push('website = ?');
    values.push(updates.website);
  }

  if (updates.github !== undefined) {
    fields.push('github = ?');
    values.push(updates.github);
  }

  if (updates.profile_visibility !== undefined) {
    fields.push('profile_visibility = ?');
    values.push(updates.profile_visibility);
  }

  // Add updated_at
  fields.push('updated_at = ?');
  values.push(new Date().toISOString());

  // Add owner for WHERE clause
  values.push(owner);

  if (fields.length === 1) {
    // Only updated_at, nothing to update
    return getProfile(db, owner);
  }

  const stmt = db.prepare(
    `UPDATE users
     SET ${fields.join(', ')}
     WHERE owner = ?`
  );

  try {
    logger.debug('Updating profile', { owner, fields: fields.join(', '), values });
    const result = await stmt.bind(...values).run();
    logger.debug('Update result', { owner, success: result.success, meta: result.meta });
  } catch (err) {
    logger.error('Failed to update profile', err, { owner });
    throw err;
  }

  return getProfile(db, owner);
}
