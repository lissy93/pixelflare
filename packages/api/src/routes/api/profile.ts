/**
 * Pixelflare CDN - Profile API Router
 *
 * User profile management endpoints with OpenAPI documentation
 */

import type { UpdateProfileRequest } from '@pixflare/shared/types';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import { getProfileRoute, updateProfileRoute } from '@/schemas/profile';
import { getProfile, updateProfile } from '@/services/profile';

export const profileRouter = createRouter();

// Apply scope requirements based on HTTP method
profileRouter.use('*', requireScopesByMethod());

/**
 * GET /profile - Get user profile
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
profileRouter.openapi(getProfileRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');

  const profile = await getProfile(db, auth.owner);

  return c.json(profile);
});

/**
 * PATCH /profile - Update user profile
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
profileRouter.openapi(updateProfileRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const body = c.req.valid('json') as UpdateProfileRequest;

  const profile = await updateProfile(db, auth.owner, body);

  return c.json(profile);
});
