/**
 * Pixelflare CDN - Settings API Router
 *
 * User settings management endpoints with OpenAPI documentation
 */

import type {
  UserSettingsResponse,
  AccessibilitySettings,
  UploadDefaults,
  ViewMode,
  UrlFormat,
} from '@pixflare/shared/types';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import { getUserSettingsRoute, updateUserSettingsRoute } from '@/schemas/settings';
import { getUserSettings, upsertUserSettings } from '@/services/settings';

export const settingsRouter = createRouter();

// Apply scope requirements based on HTTP method
settingsRouter.use('*', requireScopesByMethod());

/**
 * GET /settings - Get user settings
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
settingsRouter.openapi(getUserSettingsRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.env.DB; // Use raw D1Database from bindings

  const settings = await getUserSettings(db, auth.owner);

  return c.json(settings);
});

/**
 * PATCH /settings - Update user settings (partial)
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
settingsRouter.openapi(updateUserSettingsRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.env.DB; // Use raw D1Database from bindings
  const body = c.req.valid('json') as Partial<{
    theme: UserSettingsResponse['theme'];
    language: UserSettingsResponse['language'];
    accessibility: AccessibilitySettings;
    upload: UploadDefaults;
    image_view_mode: ViewMode;
    embed_url_format: UrlFormat;
    embed_use_custom_domain: boolean;
    embed_enabled_formats: string[];
  }>;

  const settings = await upsertUserSettings(db, auth.owner, body);

  return c.json(settings);
});
