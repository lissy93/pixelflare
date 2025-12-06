/**
 * PixelFlare CDN - Custom Domain API Route Schemas
 *
 * OpenAPI route definitions for custom domain endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources';

// ====================================================================================
// Zod Schemas
// ====================================================================================

const CustomDomainStatusEnum = z.enum(['pending', 'active', 'blocked', 'error']);
const VerificationMethodEnum = z.enum(['txt', 'http']);

const CustomDomainResponseSchema = z.object({
  id: z.string(),
  hostname: z.string(),
  status: CustomDomainStatusEnum,
  verification_method: VerificationMethodEnum.optional(),
  cname_target: z.string().optional(),
  txt_name: z.string().optional(),
  txt_value: z.string().optional(),
  last_error: z.string().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

const CreateCustomDomainRequestSchema = z.object({
  hostname: z
    .string()
    .min(3)
    .max(253)
    .describe('The custom subdomain (e.g., cdn.example.com). Root domains are not supported.'),
});

// ====================================================================================
// GET /v1/custom-domain - Get user's custom domain
// ====================================================================================

export const getCustomDomainRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Custom Domains'],
  summary: 'Get custom domain',
  description:
    'Returns the custom domain configuration for the authenticated user. Returns 404 if no custom domain is configured.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'Custom domain retrieved successfully',
      content: {
        'application/json': {
          schema: CustomDomainResponseSchema,
        },
      },
    },
    401: ErrorResponses[401],
    404: {
      description: 'No custom domain configured',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
            code: z.string(),
          }),
        },
      },
    },
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/custom-domain - Add or update custom domain
// ====================================================================================

export const createCustomDomainRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Custom Domains'],
  summary: 'Add or update custom domain',
  description:
    'Configures a custom subdomain for serving images. Only one domain per user is allowed. ' +
    'If a domain already exists, it will be replaced. The domain must be verified via DNS (CNAME or TXT record) before it becomes active.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateCustomDomainRequestSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Custom domain created successfully',
      content: {
        'application/json': {
          schema: CustomDomainResponseSchema,
        },
      },
    },
    200: {
      description: 'Custom domain updated successfully',
      content: {
        'application/json': {
          schema: CustomDomainResponseSchema,
        },
      },
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    409: {
      description: 'Hostname already in use by another user',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
            code: z.string(),
          }),
        },
      },
    },
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: {
      description: 'Custom domains feature is not enabled',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
            code: z.string(),
          }),
        },
      },
    },
  },
});

// ====================================================================================
// DELETE /v1/custom-domain - Remove custom domain
// ====================================================================================

export const deleteCustomDomainRoute = createRoute({
  method: 'delete',
  path: '/',
  tags: ['Custom Domains'],
  summary: 'Remove custom domain',
  description:
    'Removes the custom domain configuration for the authenticated user. ' +
    'The domain will be immediately removed from Cloudflare and the cache will be invalidated.',
  security: [{ Bearer: ['delete'] }],
  responses: {
    204: {
      description: 'Custom domain deleted successfully',
    },
    401: ErrorResponses[401],
    404: {
      description: 'No custom domain configured',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
            code: z.string(),
          }),
        },
      },
    },
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/custom-domain/verify - Manually trigger verification check
// ====================================================================================

export const verifyCustomDomainRoute = createRoute({
  method: 'post',
  path: '/verify',
  tags: ['Custom Domains'],
  summary: 'Check domain verification status',
  description:
    'Manually triggers a verification check for the custom domain. ' +
    'Queries Cloudflare API to check if DNS records are correctly configured.',
  security: [{ Bearer: ['write'] }],
  responses: {
    200: {
      description: 'Verification check completed',
      content: {
        'application/json': {
          schema: z.object({
            status: CustomDomainStatusEnum,
            message: z.string(),
          }),
        },
      },
    },
    401: ErrorResponses[401],
    404: {
      description: 'No custom domain configured',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
            code: z.string(),
          }),
        },
      },
    },
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
