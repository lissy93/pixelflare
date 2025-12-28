/**
 * Pixelflare CDN - Encryption API Router
 *
 * Image encryption management endpoints with OpenAPI documentation
 */

import { CRYPTO_EVENT_TYPES } from '@pixflare/config';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import {
  getEncryptionStatusRoute,
  enableEncryptionRoute,
  rotateEncryptionKeyRoute,
  exportKeyBundleRoute,
} from '@/schemas/encryption';
import {
  getEncryptionStatus,
  enableEncryption,
  rotateTMK,
  exportKeyBundle,
  getCurrentTMKVersion,
  logCryptoEvent,
} from '@/services/encryption';

export const encryptionRouter = createRouter();

encryptionRouter.use('*', requireScopesByMethod());

/**
 * GET /encryption/status - Get encryption status
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
encryptionRouter.openapi(getEncryptionStatusRoute, async (c) => {
  const auth = c.get('auth');

  if (!c.env.ENCRYPTION_ROOT_KEY) {
    return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Encryption not configured' }, 503);
  }

  const status = await getEncryptionStatus(auth.owner, c.env);

  return c.json(status);
});

/**
 * POST /encryption/enable - Enable encryption
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
encryptionRouter.openapi(enableEncryptionRoute, async (c) => {
  const auth = c.get('auth');

  if (!c.env.ENCRYPTION_ROOT_KEY) {
    return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Encryption not configured' }, 503);
  }

  const result = await enableEncryption(auth.owner, c.env);

  await logCryptoEvent(
    auth.owner,
    CRYPTO_EVENT_TYPES.TMK_CREATE,
    null,
    { version: result.version },
    c.env
  );

  return c.json({
    enabled: true,
    tmk_version: result.version,
  });
});

/**
 * POST /encryption/rotate - Rotate TMK
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
encryptionRouter.openapi(rotateEncryptionKeyRoute, async (c) => {
  const auth = c.get('auth');

  if (!c.env.ENCRYPTION_ROOT_KEY) {
    return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Encryption not configured' }, 503);
  }

  const result = await rotateTMK(auth.owner, c.env);

  await logCryptoEvent(
    auth.owner,
    CRYPTO_EVENT_TYPES.TMK_ROTATE,
    null,
    { version: result.version },
    c.env
  );

  return c.json({
    tmk_version: result.version,
    rotated_at: new Date().toISOString(),
  });
});

/**
 * POST /encryption/bundle/export - Export key bundle
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
encryptionRouter.openapi(exportKeyBundleRoute, async (c) => {
  const auth = c.get('auth');
  const body = c.req.valid('json') as { kver?: number; passphrase: string };

  if (!c.env.ENCRYPTION_ROOT_KEY) {
    return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Encryption not configured' }, 503);
  }

  const kver = body.kver || (await getCurrentTMKVersion(auth.owner, c.env));

  if (!kver) {
    return c.json({ code: 'VALIDATION_ERROR', message: 'Encryption not enabled' }, 400);
  }

  const bundle = await exportKeyBundle(auth.owner, kver, body.passphrase, c.env);

  await logCryptoEvent(auth.owner, CRYPTO_EVENT_TYPES.BUNDLE_EXPORT, null, { kver }, c.env);

  return c.json(bundle);
});
