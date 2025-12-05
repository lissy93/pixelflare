/**
 * PixelFlare CDN - Settings API Route Schemas
 *
 * OpenAPI route definitions for user settings endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources';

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
const VALID_LANGUAGES = ['en', 'es', 'fr', 'zh', 'hi', 'ar', 'pt', 'de', 'id', 'ru', 'ko', 'it'] as const;

// Valid visibility values
const VALID_VISIBILITY = ['public', 'private', 'unlisted'] as const;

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
  expiration: z.string().optional(),
});

const UserSettingsResponseSchema = z.object({
  theme: z.enum(VALID_THEMES),
  language: z.enum(VALID_LANGUAGES),
  accessibility: AccessibilitySettingsSchema,
  upload: UploadDefaultsSchema,
});

const UpdateSettingsRequestSchema = z.object({
  theme: z.enum(VALID_THEMES).optional(),
  language: z.enum(VALID_LANGUAGES).optional(),
  accessibility: AccessibilitySettingsSchema.partial().optional(),
  upload: UploadDefaultsSchema.partial().optional(),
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
