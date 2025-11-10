/**
 * PixelFlare CDN - Authentication Middleware
 *
 * Handles Cloudflare Access JWT verification and API key authentication.
 */

import { createMiddleware } from 'hono/factory';
import type { Env, AccessJwtClaims } from '@pixflare/shared/types';
import { unauthorized } from '@/utils/responses';
import { hashApiKey } from '@/lib/crypto';
import { getDb } from '@/lib/db';
import { eq, and, isNull } from 'drizzle-orm';
import { apiKeys } from '../../../database/schema';
import { createLogger } from '@/lib/logger';

export interface AuthContext {
  owner: string;
  email?: string;
  isApiKey: boolean;
  scopes?: string[];
}

interface JwkWithKid extends JsonWebKey {
  kid: string;
}

/**
 * Verify Cloudflare Access JWT
 */
async function verifyAccessJwt(
  jwt: string,
  certsUrl: string,
  audience: string
): Promise<AccessJwtClaims | null> {
  const logger = createLogger({ operation: 'verifyAccessJwt' });

  try {
    // Fetch Cloudflare Access public keys
    const certsResponse = await fetch(certsUrl);
    if (!certsResponse.ok) {
      logger.error('Failed to fetch Access certs', undefined, { certsUrl, status: certsResponse.status });
      return null;
    }

    const certs = await certsResponse.json<{ keys: JwkWithKid[] }>();

    // Decode JWT header to get key ID
    const [headerB64] = jwt.split('.');
    const header = JSON.parse(atob(headerB64));
    const kid = header.kid;

    // Find matching public key
    const publicKey = certs.keys.find((k) => k.kid === kid);
    if (!publicKey) {
      logger.warn('No matching public key found', { kid });
      return null;
    }

    // Import the public key
    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      publicKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    // Verify JWT signature
    const [headerAndPayloadB64, signatureB64] = jwt.split('.').slice(0, 2).join('.').split('.');
    const signature = Uint8Array.from(atob(signatureB64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const data = new TextEncoder().encode(`${headerB64}.${headerAndPayloadB64}`);

    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signature,
      data
    );

    if (!valid) {
      logger.warn('JWT signature verification failed');
      return null;
    }

    // Decode and validate payload
    const payloadB64 = jwt.split('.')[1];
    const payload = JSON.parse(atob(payloadB64)) as AccessJwtClaims;

    // Verify audience
    if (!payload.aud.includes(audience)) {
      logger.warn('JWT audience mismatch', { expected: audience, actual: payload.aud });
      return null;
    }

    // Verify expiration
    if (payload.exp < Date.now() / 1000) {
      logger.warn('JWT expired', { exp: payload.exp, now: Date.now() / 1000 });
      return null;
    }

    return payload;
  } catch (error) {
    logger.error('Access JWT verification failed', error);
    return null;
  }
}

/**
 * Verify API key
 */
async function verifyApiKey(
  key: string,
  env: Env
): Promise<{ owner: string; scopes: string[] } | null> {
  const logger = createLogger({ operation: 'verifyApiKey' });

  try {
    const db = getDb(env.DB);
    const hashedKey = await hashApiKey(key, env.API_HASH_SECRET);

    // Look up API key in database
    const result = await db
      .select()
      .from(apiKeys)
      .where(
        and(
          eq(apiKeys.key_hash, hashedKey),
          isNull(apiKeys.revoked_at)
        )
      )
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    const apiKey = result[0];
    const scopes = JSON.parse(apiKey.scopes) as string[];

    // Update last_used_at (fire and forget)
    db.update(apiKeys)
      .set({ last_used_at: new Date().toISOString() })
      .where(eq(apiKeys.key_id, apiKey.key_id))
      .run()
      .catch(() => {});

    return {
      owner: apiKey.owner,
      scopes,
    };
  } catch (error) {
    logger.error('API key verification failed', error);
    return null;
  }
}

/**
 * Extract owner slug from Access JWT claims
 */
function extractOwnerFromClaims(claims: AccessJwtClaims): string {
  // Try to get username from custom claims
  const username = claims.custom?.username || claims.email.split('@')[0];

  // Normalize to slug format
  return username
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Authentication middleware
 * Accepts either Cloudflare Access JWT or API key Bearer token
 */
export const authMiddleware = createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(
  async (c, next) => {
    const authHeader = c.req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // Check for Access JWT in alternative header
      const accessJwt = c.req.header('Cf-Access-Jwt-Assertion');

      if (accessJwt) {
        // Verify Access JWT
        const claims = await verifyAccessJwt(
          accessJwt,
          c.env.CF_ACCESS_CERTS_URL,
          c.env.CF_ACCESS_AUD
        );

        if (!claims) {
          return unauthorized(c, 'Invalid Access JWT');
        }

        const owner = extractOwnerFromClaims(claims);

        c.set('auth', {
          owner,
          email: claims.email,
          isApiKey: false,
        });

        return next();
      }

      return unauthorized(c, 'Missing authentication');
    }

    const token = authHeader.substring(7); // Remove 'Bearer '

    // Try API key verification
    const apiKeyResult = await verifyApiKey(token, c.env);

    if (apiKeyResult) {
      c.set('auth', {
        owner: apiKeyResult.owner,
        isApiKey: true,
        scopes: apiKeyResult.scopes,
      });

      return next();
    }

    // Try Access JWT verification
    const claims = await verifyAccessJwt(
      token,
      c.env.CF_ACCESS_CERTS_URL,
      c.env.CF_ACCESS_AUD
    );

    if (claims) {
      const owner = extractOwnerFromClaims(claims);

      c.set('auth', {
        owner,
        email: claims.email,
        isApiKey: false,
      });

      return next();
    }

    return unauthorized(c, 'Invalid authentication credentials');
  }
);

/**
 * Require specific API key scopes
 */
export function requireScopes(...requiredScopes: string[]) {
  return createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(
    async (c, next) => {
      const auth = c.get('auth');

      if (!auth) {
        return unauthorized(c);
      }

      // Non-API-key auth (Access JWT) has all scopes
      if (!auth.isApiKey) {
        return next();
      }

      // Check if API key has required scopes
      const hasAllScopes = requiredScopes.every((scope) =>
        auth.scopes?.includes(scope)
      );

      if (!hasAllScopes) {
        return c.json({
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
          details: { required_scopes: requiredScopes },
        }, 403);
      }

      return next();
    }
  );
}
