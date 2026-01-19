/**
 * Pixelflare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { authjsUsers, authjsAccounts } from '@database';
import { apiReference } from '@scalar/hono-api-reference';
import { eq } from 'drizzle-orm';
import { cdnRouter } from '../cdn';
import { albumsRouter } from './albums';
import { analyticsRouter } from './analytics';
import { auditLogsRouter } from './audit-logs';
import { backupRouter } from './backup';
import { billingRouter } from './billing';
import { customDomainRouter } from './custom-domain';
import { encryptionRouter } from './encryption';
import { favouritesRouter } from './favourites';
import { imagesRouter } from './images';
import { keysRouter } from './keys';
import { profileRouter } from './profile';
import { publicRouter } from './public';
import { settingsRouter } from './settings';
import { statusRouter } from './status';
import { tagsRouter } from './tags';
import { webhooksRouter } from './webhooks';
import { getDb } from '@/lib/db';
import { UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { auditLoggerMiddleware } from '@/middleware/audit-logger';
import { authMiddleware } from '@/middleware/auth';
import { createGlobalRateLimitMiddleware } from '@/middleware/global-rate-limit';
import { getLogger } from '@/middleware/logging';
import { getImageById } from '@/services/images';
import { registerSecurityScheme, registerWebhooks, openApiConfig, scalarConfig } from '@/utils/api-docs-config';

// Cloudflare Access Identity structure
interface CloudflareAccessIdentity {
  email?: string;
  name?: string;
  idp?: {
    type?: string;
  };
  geo?: {
    country?: string;
  };
}

export const apiRouter = createRouter();

// Register Bearer security scheme
registerSecurityScheme(apiRouter);

// Register webhook definitions for OpenAPI documentation
void registerWebhooks(apiRouter);

// Configure OpenAPI metadata
apiRouter.doc('/openapi.json', openApiConfig);

// Serve interactive API documentation at /docs
type ScalarConfig = Parameters<typeof apiReference>[0];
const docsHandler = apiReference(scalarConfig as ScalarConfig);
apiRouter.get('/docs', docsHandler);
apiRouter.get('/docs/', docsHandler);

apiRouter.put('/upload/:id', async (c) => {
  const logger = getLogger(c);
  const imageId = c.req.param('id');

  try {
    const token = c.req.query('token');
    if (!token) {
      throw new UnauthorizedError('Missing upload token');
    }

    const { verifyUploadToken } = await import('@/lib/storage');
    const isValid = await verifyUploadToken(token, imageId, c.env.UPLOAD_TOKEN_SECRET);
    if (!isValid) {
      throw new UnauthorizedError('Invalid or expired upload token');
    }

    const db = getDb(c.env.DB);
    const imageRecord = await getImageById(db, imageId);
    if (!imageRecord) {
      throw new NotFoundError('Image not found quite yet');
    }

    const fileData = await c.req.arrayBuffer();
    if (!fileData || fileData.byteLength === 0) {
      throw new ValidationError('No file data provided', {
        imageId,
        receivedBytes: fileData?.byteLength || 0,
      });
    }

    const {
      validateFileSize,
      processImageData,
      uploadToR2,
      markImageAsUploaded: markUploaded,
    } = await import('@/services/upload');

    await validateFileSize(c.req.header('content-length'), imageId);

    const metadata = {
      imageId: imageRecord.id,
      owner: imageRecord.owner,
      albumSlug: imageRecord.album_slug,
      filename: imageRecord.filename,
      contentType: imageRecord.content_type,
      stripMetadata: imageRecord.strip_metadata,
      isEncrypted: imageRecord.is_encrypted,
      keyVersion: imageRecord.key_version,
    };

    const { data: processedData, encryptionMetadata } = await processImageData(
      fileData,
      metadata,
      c.env
    );

    if (!c.env.R2_BUCKET) {
      throw new ValidationError('Storage not configured', { reason: 'R2_BUCKET binding missing' });
    }

    const { buildR2Key } = await import('@pixflare/shared/urls');
    const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);

    // Delete existing variants before uploading (for image replacement)
    // This ensures old variants are purged when replacing an image
    const { deleteAllVariants } = await import('@/lib/storage');
    const deletedCount = await deleteAllVariants(
      c.env.R2_BUCKET,
      imageRecord.owner,
      imageRecord.album_slug,
      imageRecord.filename
    );
    if (deletedCount > 0) {
      logger.debug('Deleted existing variants', { imageId, count: deletedCount });
    }

    logger.debug('Uploading to R2', {
      imageId,
      r2Key,
      size: processedData.byteLength,
      encrypted: !!encryptionMetadata,
    });

    await uploadToR2(c.env.R2_BUCKET, r2Key, processedData, metadata, encryptionMetadata);
    logger.info('Successfully uploaded to R2', { imageId, r2Key, size: processedData.byteLength });

    await markUploaded(db, imageId, c.env, imageRecord.owner);

    return c.json({ success: true, message: 'File uploaded successfully', imageId }, 200);
  } catch (error) {
    if (
      error instanceof UnauthorizedError ||
      error instanceof NotFoundError ||
      error instanceof ValidationError
    ) {
      throw error;
    }

    logger.error('Unexpected upload error', error, { imageId });
    throw new ValidationError('Upload failed', {
      reason: error instanceof Error ? error.message : 'Unknown error',
      imageId,
    });
  }
});

// Mount public router BEFORE auth middleware (no authentication required)
apiRouter.route('/public/users', publicRouter);

// Mount Stripe webhook BEFORE auth middleware (Stripe webhooks don't have auth headers)
// This needs to be unauthenticated as Stripe sends webhooks without Bearer tokens
apiRouter.post('/billing/webhook', async (c) => {
  const { createLogger } = await import('@/lib/logger');
  const { getDb } = await import('@/lib/db');
  const { users } = await import('@database');
  const { eq } = await import('drizzle-orm');
  const { BILLING } = await import('@pixflare/config');
  type PlanTier = import('@pixflare/config').PlanTier;

  const logger = createLogger({ operation: 'stripe-webhook' });

  if (c.env.STRIPE_ENABLED !== 'true') {
    return c.json({ received: false, error: 'Billing not enabled' }, 400);
  }

  if (!c.env.STRIPE_SECRET_KEY || !c.env.STRIPE_WEBHOOK_SECRET) {
    return c.json({ received: false, error: 'Stripe not configured' }, 500);
  }

  try {
    const Stripe = (await import('stripe')).default;
    const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, {
      apiVersion: '2025-12-15.clover',
    });

    const signature = c.req.header('stripe-signature');
    if (!signature) {
      logger.warn('Missing Stripe signature');
      return c.json({ received: false, error: 'Missing signature' }, 400);
    }

    const body = await c.req.text();
    const event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      c.env.STRIPE_WEBHOOK_SECRET
    );
    logger.info('Processing webhook event', { type: event.type, id: event.id });

    const db = getDb(c.env.DB);

    switch (event.type) {
      case BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_CREATED:
      case BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_UPDATED: {
        const subscription = event.data.object as any;
        const customerId = subscription.customer;
        const subscriptionId = subscription.id;
        const status = subscription.status;

        // Safely handle current_period_end
        let currentPeriodEnd: string | null = null;
        if (subscription.current_period_end) {
          try {
            currentPeriodEnd = new Date(subscription.current_period_end * 1000).toISOString();
          } catch {
            logger.warn('Invalid current_period_end', { value: subscription.current_period_end });
          }
        }

        // CRITICAL: Determine plan from price ID (source of truth)
        const priceId = subscription.items?.data[0]?.price?.id;
        const { getPlanTierFromPriceId } = await import('@pixflare/config');
        const planInfo = priceId ? getPlanTierFromPriceId(priceId) : null;

        // Use price ID lookup as source of truth, metadata as fallback, default to free
        const planTier = planInfo?.tier || subscription.metadata?.plan_tier || 'free';
        const billingCycle =
          planInfo?.cycle ||
          subscription.metadata?.billing_cycle ||
          subscription.items?.data[0]?.plan?.interval;

        // CRITICAL: If we couldn't determine plan tier from price or metadata, log error for manual review
        if (
          planTier === 'free' &&
          status === 'active' &&
          !planInfo &&
          !subscription.metadata?.plan_tier
        ) {
          logger.error('Cannot determine plan tier for active subscription - defaulting to free', {
            subscriptionId,
            priceId,
            metadata: subscription.metadata,
            status,
          });
        }

        // Normalize billing cycle
        const normalizedCycle =
          billingCycle === 'year' ? 'annual' : billingCycle === 'month' ? 'monthly' : billingCycle;

        const cancelAtPeriodEnd = subscription.cancel_at_period_end || false;

        const userResult = await db
          .select()
          .from(users)
          .where(eq(users.stripe_customer_id, customerId))
          .limit(1);
        if (userResult.length > 0) {
          // Always update all subscription fields including plan_tier
          await db
            .update(users)
            .set({
              stripe_subscription_id: subscriptionId,
              subscription_status: status,
              subscription_current_period_end: currentPeriodEnd,
              plan_tier: planTier as PlanTier,
              billing_cycle: normalizedCycle,
              cancel_at_period_end: cancelAtPeriodEnd,
              updated_at: new Date().toISOString(),
            })
            .where(eq(users.stripe_customer_id, customerId));

          logger.info('Updated subscription', {
            customerId,
            subscriptionId,
            status,
            planTier,
            billingCycle: normalizedCycle,
            cancelAtPeriodEnd,
          });
        } else {
          logger.warn('User not found for customer', { customerId });
        }
        break;
      }
      case BILLING.WEBHOOK_EVENTS.SUBSCRIPTION_DELETED: {
        const subscription = event.data.object as any;
        await db
          .update(users)
          .set({
            stripe_subscription_id: null,
            subscription_status: 'canceled',
            plan_tier: 'free',
            billing_cycle: null,
            cancel_at_period_end: false,
            updated_at: new Date().toISOString(),
          })
          .where(eq(users.stripe_customer_id, subscription.customer));
        logger.info('Subscription canceled', { customerId: subscription.customer });
        break;
      }
      case BILLING.WEBHOOK_EVENTS.PAYMENT_FAILED: {
        const invoice = event.data.object as any;
        await db
          .update(users)
          .set({
            subscription_status: 'past_due',
            updated_at: new Date().toISOString(),
          })
          .where(eq(users.stripe_customer_id, invoice.customer));
        logger.warn('Payment failed', { customerId: invoice.customer });
        break;
      }
      case BILLING.WEBHOOK_EVENTS.PAYMENT_SUCCEEDED: {
        const invoice = event.data.object as any;
        await db
          .update(users)
          .set({
            subscription_status: 'active',
            updated_at: new Date().toISOString(),
          })
          .where(eq(users.stripe_customer_id, invoice.customer));
        logger.info('Payment succeeded', { customerId: invoice.customer });
        break;
      }
    }

    return c.json({ received: true });
  } catch (error) {
    // Log error for manual review
    logger.error('Webhook processing failed', error);

    // Return 400 only for signature verification failures
    if (error instanceof Error && error.message.includes('signature')) {
      return c.json({ received: false, error: 'Invalid signature' }, 400);
    }

    // Return 200 for processing errors to acknowledge receipt
    // This prevents Stripe from retrying non-transient errors
    // Errors are logged and should be monitored/alerted
    return c.json({ received: true, error: 'Processing failed - logged for review' });
  }
});

// Apply auth middleware to all API routes (except upload, public routes, and webhook)
// Auth middleware handles all modes: no-auth, mock auth, and real auth
apiRouter.use('*', authMiddleware);

// Apply global rate limiting (after auth, so we can use plan-based limits)
// This protects all endpoints with plan/scope-aware limits
// Self-hosted instances (billing disabled) have unlimited rate limits
apiRouter.use('*', createGlobalRateLimitMiddleware());

// Apply audit logger middleware (after auth, so we have user context)
// This logs all mutations (POST/PUT/PATCH/DELETE) to the audit log
apiRouter.use('*', auditLoggerMiddleware);

// Health check (authenticated)
apiRouter.get('/health', (c) => {
  const auth = c.get('auth');

  return c.json({
    status: 'ok',
    time: new Date().toISOString(),
    owner_scope_valid: !!auth.owner,
  });
});

// User info endpoint - returns current authenticated user info (legacy)
// Note: Use /me instead for full identity information
apiRouter.get('/user', (c) => {
  const auth = c.get('auth');
  const isDev = !c.env.CF_ACCESS_AUD || c.env.CF_ACCESS_AUD === 'dev';

  return c.json({
    owner: auth.owner,
    email: auth.email,
    isApiKey: auth.isApiKey,
    scopes: auth.scopes,
    authMode: isDev ? 'no-auth' : c.env.MOCK_AUTH_ENABLED === 'true' ? 'mock' : 'cloudflare-access',
  });
});

// /me endpoint - enriched user identity from Cloudflare Access
apiRouter.get('/me', async (c) => {
  const auth = c.get('auth');
  const authMode = c.env.AUTH_MODE || 'cloudflare';
  const isMock = c.env.MOCK_AUTH_ENABLED === 'true';

  // For mock mode, return basic info
  if (isMock) {
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: 'mock',
    });
  }

  // For Auth.js mode, fetch user info from database
  if (authMode === 'authjs') {
    try {
      const db = getDb(c.env.DB);

      // Find user by email
      const userResult = await db
        .select({
          id: authjsUsers.id,
          name: authjsUsers.name,
          email: authjsUsers.email,
          image: authjsUsers.image,
        })
        .from(authjsUsers)
        .where(eq(authjsUsers.email, auth.email || ''))
        .limit(1);

      if (userResult.length === 0) {
        return c.json({
          authenticated: true,
          owner: auth.owner,
          email: auth.email,
          authMode: 'authjs',
        });
      }

      const user = userResult[0];

      // Get provider info from accounts table
      const accountResult = await db
        .select({
          provider: authjsAccounts.provider,
        })
        .from(authjsAccounts)
        .where(eq(authjsAccounts.userId, user.id))
        .limit(1);

      const providerMap: Record<string, string> = {
        github: 'GitHub',
        google: 'Google',
        'azure-ad': 'Microsoft',
      };

      const provider =
        accountResult.length > 0
          ? providerMap[accountResult[0].provider] || accountResult[0].provider
          : undefined;

      return c.json({
        authenticated: true,
        owner: auth.owner,
        email: user.email,
        name: user.name,
        image: user.image,
        provider,
        authMode: 'authjs',
      });
    } catch (error) {
      const logger = getLogger(c);
      logger.error('Failed to fetch Auth.js user info', error);

      return c.json({
        authenticated: true,
        owner: auth.owner,
        email: auth.email,
        authMode: 'authjs',
      });
    }
  }

  // For no-auth mode (development)
  if (authMode === 'none' || !c.env.CF_ACCESS_AUD || c.env.CF_ACCESS_AUD === 'dev') {
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: 'no-auth',
    });
  }

  // For Cloudflare Access, fetch full identity
  try {
    const identityUrl = `${c.env.APP_HOST}/cdn-cgi/access/get-identity`;
    const identityResponse = await fetch(identityUrl, {
      headers: {
        Cookie: c.req.header('Cookie') || '',
      },
    });

    if (!identityResponse.ok) {
      // If identity fetch fails, fall back to JWT claims
      return c.json({
        authenticated: true,
        owner: auth.owner,
        email: auth.email,
        authMode: 'cloudflare-access',
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- Response.json() returns any, assertion is needed
    const identity = (await identityResponse.json()) as CloudflareAccessIdentity;

    // Map IDP type to friendly provider name
    const providerMap: Record<string, string> = {
      github: 'GitHub',
      google: 'Google',
      'google-apps': 'Google Workspace',
      azuread: 'Microsoft',
      okta: 'Okta',
      onelogin: 'OneLogin',
      saml: 'SAML',
      oidc: 'OIDC',
    };

    const provider = identity.idp?.type
      ? providerMap[identity.idp.type.toLowerCase()] || identity.idp.type
      : undefined;

    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: identity.email,
      name: identity.name,
      provider,
      geo: identity.geo?.country,
      authMode: 'cloudflare-access',
    });
  } catch (error) {
    const logger = getLogger(c);
    logger.error('Failed to fetch Cloudflare Access identity', error);

    // Fall back to basic auth info
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: 'cloudflare-access',
    });
  }
});

// Mount feature routers
apiRouter.route('/images', imagesRouter);
apiRouter.route('/albums', albumsRouter);
apiRouter.route('/tags', tagsRouter);
apiRouter.route('/keys', keysRouter);
apiRouter.route('/analytics', analyticsRouter);
apiRouter.route('/audit-logs', auditLogsRouter);
apiRouter.route('/backup', backupRouter);
apiRouter.route('/billing', billingRouter);
apiRouter.route('/settings', settingsRouter);
apiRouter.route('/profile', profileRouter);
apiRouter.route('/custom-domain', customDomainRouter);
apiRouter.route('/encryption', encryptionRouter);
apiRouter.route('/status', statusRouter);
apiRouter.route('/webhooks', webhooksRouter);

// Favourites routes (includes /images/:id/favourite and /favourites)
apiRouter.route('/', favouritesRouter);

// CDN routes (for OpenAPI documentation only - actual serving happens at root level)
// Note: These routes are mounted here to include them in the OpenAPI spec
// The actual CDN serving is handled by cdnRouter mounted on the main app at '/'
apiRouter.route('/', cdnRouter);
