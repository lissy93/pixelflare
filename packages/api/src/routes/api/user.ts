/**
 * Pixelflare CDN - User API Router
 *
 * User account management endpoints
 */

import { getDb } from '@/lib/db';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import { invalidateUsageCache } from '@/lib/usage-limits';
import { bulkDeleteImagesRoute, deleteAccountRoute } from '@/schemas/user';
import { logAuditEntry } from '@/services/audit-logs/create';
import { bulkDeleteImages, deleteUserAccount } from '@/services/user-deletion';

export const userRouter = createRouter();

// Apply scope requirements based on HTTP method
userRouter.use('*', requireScopesByMethod());

/**
 * POST /images/bulk-delete - Bulk delete images
 */
userRouter.openapi(bulkDeleteImagesRoute, async (c) => {
  const auth = c.get('auth');
  // @ts-expect-error - Type inference issue with middleware, but runtime behavior is correct
  const body = c.req.valid('json') as { image_ids: string[] };
  const db = getDb(c.env.DB);

  const result = await bulkDeleteImages(
    db,
    c.env.R2_BUCKET,
    auth.owner,
    body.image_ids,
    c.env,
    c.env.CDN_PUBLIC_HOST,
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN
  );

  // Invalidate usage cache after successful deletion
  invalidateUsageCache(c.env.KV_CACHE, auth.owner).catch(() => {
    // Non-critical, ignore errors
  });

  // Audit log
  logAuditEntry(db, {
    owner: auth.owner,
    action: 'delete',
    resourceType: 'image',
    status: 'success',
    affectedCount: result.deleted,
    metadata: { operation: 'bulk_delete' },
  }).catch(() => {
    // Non-critical, ignore errors
  });

  return c.json(result);
});

/**
 * DELETE /user/account - Delete user account
 */
userRouter.openapi(deleteAccountRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Create audit log before deletion
  await logAuditEntry(db, {
    owner: auth.owner,
    action: 'delete',
    resourceType: 'user',
    status: 'success',
  }).catch(() => {
    // Non-critical, ignore errors
  });

  await deleteUserAccount(
    db,
    c.env.R2_BUCKET,
    auth.owner,
    c.env,
    c.env.CDN_PUBLIC_HOST,
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN
  );

  // Invalidate usage cache
  invalidateUsageCache(c.env.KV_CACHE, auth.owner).catch(() => {
    // Non-critical, ignore errors
  });

  return c.json({
    success: true,
    message: 'Account deleted successfully',
  });
});
