/**
 * Pixelflare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { apiReference } from '@scalar/hono-api-reference';
import { registerSecurityScheme, openApiConfig, scalarConfig } from '@/lib/api-docs-config';
import { createRouter } from '@/lib/router';
import { auditLoggerMiddleware } from '@/middleware/audit-logger';
import { authMiddleware } from '@/middleware/auth';
import { createGlobalRateLimitMiddleware } from '@/middleware/global-rate-limit';
import { mcpRoute } from '@/schemas/mcp';
import { cdnRouter } from '../cdn';
import { albumsRouter } from './albums';
import { analyticsRouter } from './analytics';
import { auditLogsRouter } from './audit-logs';
import { authRouter } from './auth';
import { backupRouter } from './backup';
import { billingRouter } from './billing';
import { customDomainRouter } from './custom-domain';
import { encryptionRouter } from './encryption';
import { favouritesRouter } from './favourites';
import { imagesRouter } from './images';
import { keysRouter } from './keys';
import { licensesRouter } from './licenses';
import { profileRouter } from './profile';
import { publicRouter } from './public';
import { settingsRouter } from './settings';
import { statusRouter } from './status';
import { tagsRouter } from './tags';
import { uploadRouter } from './upload';
import { userRouter } from './user';
import { webhooksRouter } from './webhooks';

export const apiRouter = createRouter();

// Register Bearer security scheme
registerSecurityScheme(apiRouter);

// MCP is served outside this router (see routes/mcp.ts), so only register its docs
apiRouter.openAPIRegistry.registerPath(mcpRoute);

// Configure OpenAPI metadata (includes webhooks)
apiRouter.doc('/openapi.json', openApiConfig);

// Serve interactive API documentation at /docs
type ScalarConfig = Parameters<typeof apiReference>[0];
const docsHandler = apiReference(scalarConfig as ScalarConfig);
apiRouter.get('/docs', docsHandler);
apiRouter.get('/docs/', docsHandler);

// Mount public router BEFORE auth middleware (no authentication required)
apiRouter.route('/public/users', publicRouter);

// Mount Stripe webhook BEFORE auth middleware (Stripe webhooks don't have auth headers)
// This needs to be unauthenticated as Stripe sends webhooks without Bearer tokens
const { handleStripeWebhook } = await import('./billing-webhook');
apiRouter.post('/billing/webhook', handleStripeWebhook);

// Mount uploads BEFORE auth middleware, as the signed URL is the credential
apiRouter.route('/upload', uploadRouter);

// Apply auth middleware to all API routes (except the ones above)
// Auth middleware handles all modes: Cloudflare Access, Auth.js, API keys, no-auth, and mock auth
apiRouter.use('*', authMiddleware);

// Apply global rate limiting (after auth, so we can use plan-based limits)
// This protects all endpoints with plan/scope-aware limits
// Self-hosted instances (billing disabled) have unlimited rate limits
apiRouter.use('*', createGlobalRateLimitMiddleware());

// Apply audit logger middleware (after auth, so we have user context)
// This logs all mutations (POST/PUT/PATCH/DELETE) to the audit log
apiRouter.use('*', auditLoggerMiddleware);

// Mount feature routers (all authenticated)
apiRouter.route('/', authRouter); // Health, /user, /me endpoints
apiRouter.route('/images', imagesRouter);
apiRouter.route('/albums', albumsRouter);
apiRouter.route('/tags', tagsRouter);
apiRouter.route('/keys', keysRouter);
apiRouter.route('/licenses', licensesRouter);
apiRouter.route('/analytics', analyticsRouter);
apiRouter.route('/audit-logs', auditLogsRouter);
apiRouter.route('/backup', backupRouter);
apiRouter.route('/billing', billingRouter);
apiRouter.route('/settings', settingsRouter);
apiRouter.route('/profile', profileRouter);
apiRouter.route('/custom-domain', customDomainRouter);
apiRouter.route('/encryption', encryptionRouter);
apiRouter.route('/status', statusRouter);
apiRouter.route('/user', userRouter);
apiRouter.route('/webhooks', webhooksRouter);

// Favourites routes (includes /images/:id/favourite and /favourites)
apiRouter.route('/', favouritesRouter);

// CDN routes (for OpenAPI documentation only - actual serving happens at root level)
// Note: These routes are mounted here to include them in the OpenAPI spec
// The actual CDN serving is handled by cdnRouter mounted on the main app at '/'
apiRouter.route('/', cdnRouter);
