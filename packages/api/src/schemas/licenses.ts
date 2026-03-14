/**
 * Pixelflare CDN - Custom Licenses API Route Schemas
 * OpenAPI route definitions for custom license endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import {
  MAX_LICENSE_NAME_LENGTH,
  MAX_COPYRIGHT_NOTICE_LENGTH,
  MAX_SPDX_IDENTIFIER_LENGTH,
  MAX_AUTHOR_LENGTH,
} from '@pixflare/config';
import { ErrorResponses } from './resources';

const CustomLicenseResourceSchema = z.object({
  id: z.string().openapi({ example: 'lic_abc123' }),
  name: z.string().openapi({ example: 'CC BY 4.0 (Alicia)' }),
  spdx_identifier: z.string().nullable().openapi({ example: 'CC-BY-4.0' }),
  copyright_notice: z.string().nullable().openapi({ example: '© 2026 Alicia Sykes' }),
  author: z.string().nullable().openapi({ example: 'Alicia Sykes' }),
  attribution_required: z.boolean().openapi({ example: true }),
  commercial_use: z.boolean().openapi({ example: true }),
  derivatives_allowed: z.boolean().openapi({ example: true }),
  share_alike: z.boolean().openapi({ example: false }),
  created_at: z.string().openapi({ example: '2026-01-01T00:00:00Z' }),
  updated_at: z.string().openapi({ example: '2026-01-01T00:00:00Z' }),
});

const CreateCustomLicenseRequestSchema = z.object({
  name: z.string().min(1).max(MAX_LICENSE_NAME_LENGTH).openapi({
    example: 'CC BY 4.0 (Alicia)',
    description: 'Display name for the license',
  }),
  spdx_identifier: z.string().min(1).max(MAX_SPDX_IDENTIFIER_LENGTH).optional().openapi({
    example: 'CC-BY-4.0',
    description: 'SPDX license identifier (e.g. CC-BY-4.0, MIT, Apache-2.0)',
  }),
  copyright_notice: z.string().min(1).max(MAX_COPYRIGHT_NOTICE_LENGTH).optional().openapi({
    example: '© 2026 Alicia Sykes',
    description: 'Copyright notice text',
  }),
  author: z.string().min(1).max(MAX_AUTHOR_LENGTH).optional().openapi({
    example: 'Alicia Sykes',
    description: 'Author or creator name (embedded in image metadata)',
  }),
  attribution_required: z.boolean().optional().openapi({
    example: true,
    description: 'Whether attribution is required',
  }),
  commercial_use: z.boolean().optional().openapi({
    example: true,
    description: 'Whether commercial use is allowed',
  }),
  derivatives_allowed: z.boolean().optional().openapi({
    example: true,
    description: 'Whether derivative works are allowed',
  }),
  share_alike: z.boolean().optional().openapi({
    example: false,
    description: 'Whether derivatives must use the same license',
  }),
});

const UpdateCustomLicenseRequestSchema = z.object({
  name: z.string().min(1).max(MAX_LICENSE_NAME_LENGTH).optional().openapi({
    example: 'Updated License Name',
  }),
  spdx_identifier: z.string().max(MAX_SPDX_IDENTIFIER_LENGTH).nullable().optional().openapi({
    example: 'CC-BY-SA-4.0',
  }),
  copyright_notice: z.string().max(MAX_COPYRIGHT_NOTICE_LENGTH).nullable().optional().openapi({
    example: '© 2026 Updated Notice',
  }),
  author: z.string().max(MAX_AUTHOR_LENGTH).nullable().optional().openapi({
    example: 'Updated Author',
  }),
  attribution_required: z.boolean().optional(),
  commercial_use: z.boolean().optional(),
  derivatives_allowed: z.boolean().optional(),
  share_alike: z.boolean().optional(),
});

export const createCustomLicenseRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Licenses'],
  summary: 'Create custom license',
  description: 'Create a new custom license definition. Maximum 20 per user.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': { schema: CreateCustomLicenseRequestSchema },
      },
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: CustomLicenseResourceSchema } },
      description: 'Custom license created',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
  },
});

export const listCustomLicensesRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Licenses'],
  summary: 'List custom licenses',
  description: 'Get all custom licenses for the authenticated user',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({ data: z.array(CustomLicenseResourceSchema) }),
        },
      },
      description: 'List of custom licenses',
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
  },
});

export const updateCustomLicenseRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Licenses'],
  summary: 'Update custom license',
  description: 'Update a custom license definition',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'lic_abc123' }) }),
    body: {
      content: {
        'application/json': { schema: UpdateCustomLicenseRequestSchema },
      },
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: CustomLicenseResourceSchema } },
      description: 'Custom license updated',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});

export const deleteCustomLicenseRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Licenses'],
  summary: 'Delete custom license',
  description: 'Delete a custom license. Images using it will be reset to no license.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: 'lic_abc123' }) }),
  },
  responses: {
    204: { description: 'Custom license deleted' },
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});
