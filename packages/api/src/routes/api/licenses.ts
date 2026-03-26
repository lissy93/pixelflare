/**
 * Custom Licenses API Routes
 * CRUD endpoints for user-defined license management
 */

import type {
  CreateCustomLicenseRequest,
  UpdateCustomLicenseRequest,
} from '@pixflare/shared/types';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import {
  createCustomLicenseRoute,
  listCustomLicensesRoute,
  updateCustomLicenseRoute,
  deleteCustomLicenseRoute,
} from '@/schemas/licenses';
import {
  listCustomLicenses,
  createCustomLicense,
  updateCustomLicense,
  deleteCustomLicense,
} from '@/services/licenses';

export const licensesRouter = createRouter();

licensesRouter.use('*', requireScopesByMethod());

/**
 * POST /licenses - Create custom license
 */
licensesRouter.openapi(createCustomLicenseRoute, async (c) => {
  const auth = c.get('auth');
  const request = c.req.valid('json') as CreateCustomLicenseRequest;

  const license = await createCustomLicense(c.get('db'), auth.owner, request);

  return c.json(license, 201);
});

/**
 * GET /licenses - List custom licenses
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
licensesRouter.openapi(listCustomLicensesRoute, async (c) => {
  const auth = c.get('auth');

  const licenses = await listCustomLicenses(c.get('db'), auth.owner);

  return c.json({ data: licenses });
});

/**
 * PATCH /licenses/{id} - Update custom license
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
licensesRouter.openapi(updateCustomLicenseRoute, async (c) => {
  const auth = c.get('auth');
  const { id } = c.req.valid('param');
  const request = c.req.valid('json') as UpdateCustomLicenseRequest;

  const license = await updateCustomLicense(c.get('db'), id, auth.owner, request);

  return c.json(license);
});

/**
 * DELETE /licenses/{id} - Delete custom license
 */
licensesRouter.openapi(deleteCustomLicenseRoute, async (c) => {
  const auth = c.get('auth');
  const { id } = c.req.valid('param');

  await deleteCustomLicense(c.get('db'), id, auth.owner);

  return c.body(null, 204);
});
