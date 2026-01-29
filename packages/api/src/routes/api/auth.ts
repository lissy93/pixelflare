/**
 * Authentication & User Identity Routes
 *
 * Endpoints for health checks and retrieving current user information
 * All routes in this file are authenticated via auth middleware
 */

import { authjsUsers, authjsAccounts } from '@database';
import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db';
import { createRouter } from '@/lib/router';
import { getLogger } from '@/middleware/logging';

export const authRouter = createRouter();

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

/**
 * GET /health
 * Simple health check endpoint that verifies authentication is working
 */
authRouter.get('/health', (c) => {
  const auth = c.get('auth');

  return c.json({
    status: 'ok',
    time: new Date().toISOString(),
    owner_scope_valid: !!auth.owner,
  });
});

/**
 * GET /user
 * Legacy endpoint - returns current authenticated user info
 * Note: Use /me instead for full identity information
 */
authRouter.get('/user', (c) => {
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

/**
 * GET /me
 * Enriched user identity endpoint
 * Returns detailed user information based on auth mode:
 * - Cloudflare Access: Full identity with provider info
 * - Auth.js: User info from database
 * - Mock/No-auth: Basic info
 */
authRouter.get('/me', async (c) => {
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

    const identity: CloudflareAccessIdentity = await identityResponse.json();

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
