/**
 * Pixelflare CDN - Settings API Route Schemas
 *
 * OpenAPI route definitions for user settings endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources';
import { expirationSchema, schemas } from './validation';

// ====================================================================================
// Zod Schemas
// ====================================================================================

// Valid theme values
const VALID_THEMES = [
  'auto',
  'light',
  'dark',
  'dracula',
  'night',
  'winter',
  'synthwave',
  'valentine',
  'aqua',
  'lofi',
  'dim',
  'pastel',
  'business',
  'nord',
  'sunset',
  'fantasy',
  'cupcake',
  'emerald',
] as const;

// Valid language codes
const VALID_LANGUAGES = [
  'en',
  'es',
  'fr',
  'zh',
  'hi',
  'ar',
  'pt',
  'de',
  'id',
  'ru',
  'ko',
  'it',
] as const;

// Valid visibility values
const VALID_VISIBILITY = ['public', 'private', 'unlisted'] as const;

// Valid view modes
const VALID_VIEW_MODES = ['regular', 'expanded'] as const;

// Valid URL formats for embed codes
const VALID_URL_FORMATS = ['full', 'short'] as const;

const AccessibilitySettingsSchema = z.object({
  reduceMotion: z.boolean(),
  highContrast: z.boolean(),
  largeText: z.boolean(),
  dyslexiaFont: z.boolean(),
  underlineLinks: z.boolean(),
  enhancedFocus: z.boolean(),
  reducedTransparency: z.boolean(),
  touchTargets: z.boolean(),
});

const UploadDefaultsSchema = z.object({
  license: z.string().optional(),
  album: z.string().optional(),
  stripMetadata: z.boolean(),
  preserveExtension: z.boolean(),
  visibility: z.enum(VALID_VISIBILITY),
  expiration: expirationSchema,
});

const SavedCustomVariantSchema = z.object({
  id: z.string(),
  name: z.string(),
  params: z.record(z.string(), z.union([z.string(), z.number(), z.record(z.string(), z.number())])),
  created_at: z.string(),
  updated_at: z.string(),
});

const UserSettingsResponseSchema = z.object({
  theme: z.enum(VALID_THEMES),
  language: z.enum(VALID_LANGUAGES),
  accessibility: AccessibilitySettingsSchema,
  upload: UploadDefaultsSchema,
  image_view_mode: z.enum(VALID_VIEW_MODES),
  embed_url_format: z.enum(VALID_URL_FORMATS),
  embed_use_custom_domain: z.boolean(),
  embed_enabled_formats: z.array(z.string()),
  saved_custom_variants: z.array(SavedCustomVariantSchema),
});

const UpdateSettingsRequestSchema = z.object({
  theme: z.enum(VALID_THEMES).optional(),
  language: z.enum(VALID_LANGUAGES).optional(),
  accessibility: AccessibilitySettingsSchema.partial().optional(),
  upload: UploadDefaultsSchema.partial().optional(),
  image_view_mode: z.enum(VALID_VIEW_MODES).optional(),
  embed_url_format: z.enum(VALID_URL_FORMATS).optional(),
  embed_use_custom_domain: z.boolean().optional(),
  embed_enabled_formats: z.array(z.string()).optional(),
  saved_custom_variant: schemas.savedCustomVariant.optional(),
  delete_variant_id: z.string().optional(),
  update_variant: z
    .object({
      id: z.string(),
      name: z.string().min(1).max(50),
    })
    .optional(),
});

// ====================================================================================
// GET /v1/settings - Get user settings
// ====================================================================================

export const getUserSettingsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Settings'],
  summary: 'Get user settings',
  description:
    'Returns user preferences for appearance, accessibility, and upload defaults. Returns default values for new users.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'Settings retrieved successfully',
      content: {
        'application/json': {
          schema: UserSettingsResponseSchema,
        },
      },
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// PATCH /v1/settings - Update user settings (partial)
// ====================================================================================

export const updateUserSettingsRoute = createRoute({
  method: 'patch',
  path: '/',
  tags: ['Settings'],
  summary: 'Update user settings',
  description:
    'Partially update user settings. Only provided fields will be updated. Returns merged settings with defaults.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: UpdateSettingsRequestSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Settings updated successfully',
      content: {
        'application/json': {
          schema: UserSettingsResponseSchema,
        },
      },
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
