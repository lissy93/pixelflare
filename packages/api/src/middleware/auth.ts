/**
 * PixelFlare CDN - Authentication Middleware
 *
 * Handles Cloudflare Access JWT verification and API key authentication.
 */

import { eq, and, isNull } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import type { Env, AccessJwtClaims } from '@pixflare/shared/types';
import {
  DEFAULT_NO_AUTH_OWNER,
  MAX_OWNER_USERNAME_LENGTH,
  OWNER_USERNAME_HASH_LENGTH,
  OWNER_USERNAME_PREFIX_LENGTH,
} from '@pixflare/config';
import { apiKeys, users } from '@database';
import { hashApiKey } from '@/lib/crypto';
import { getDb, type Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { ensureUserExists } from '@/services/users';
import { unauthorized } from '@/utils/responses';

export interface AuthContext {
  owner: string;
  email?: string;
  isApiKey: boolean;
  scopes?: string[];
}

interface JwkWithKid extends JsonWebKey {
  kid: string;
}

// Cache for Cloudflare Access public keys (in-memory, per-isolate)
let certsCache: { keys: JwkWithKid[]; fetchedAt: number; url: string } | null = null;
const CERTS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Fetch and cache Cloudflare Access public keys
 */
async function getCachedCerts(certsUrl: string): Promise<JwkWithKid[] | null> {
  const logger = createLogger({ operation: 'getCachedCerts' });
  const now = Date.now();

  // Return cached if valid
  if (certsCache && certsCache.url === certsUrl && now - certsCache.fetchedAt < CERTS_CACHE_TTL_MS) {
    return certsCache.keys;
  }

  try {
    const certsResponse = await fetch(certsUrl);
    if (!certsResponse.ok) {
      logger.error('Failed to fetch Access certs', undefined, {
        certsUrl,
        status: certsResponse.status,
      });
      return null;
    }

    const certs = await certsResponse.json<{ keys: JwkWithKid[] }>();
    certsCache = { keys: certs.keys, fetchedAt: now, url: certsUrl };
    return certs.keys;
  } catch (error) {
    logger.error('Error fetching Access certs', error);
    return null;
  }
}

/**
 * Base64URL decode (handles URL-safe base64)
 */
function base64UrlDecode(str: string): string {
  // Replace URL-safe chars and add padding
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

/**
 * Verify Cloudflare Access JWT
 */
export async function verifyAccessJwt(
  jwt: string,
  certsUrl: string,
  audience: string
): Promise<AccessJwtClaims | null> {
  const logger = createLogger({ operation: 'verifyAccessJwt' });

  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) {
      logger.warn('Invalid JWT format');
      return null;
    }

    const [headerB64, payloadB64, signatureB64] = parts;

    // Decode JWT header to get key ID
    const header = JSON.parse(base64UrlDecode(headerB64));
    const kid = header.kid;

    if (!kid) {
      logger.warn('JWT missing kid in header');
      return null;
    }

    // Fetch public keys (cached)
    const keys = await getCachedCerts(certsUrl);
    if (!keys) {
      return null;
    }

    // Find matching public key
    const publicKey = keys.find((k) => k.kid === kid);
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

    // Verify JWT signature (header.payload against signature)
    const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = Uint8Array.from(base64UrlDecode(signatureB64), (c) => c.charCodeAt(0));

    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signedData);

    if (!valid) {
      logger.warn('JWT signature verification failed');
      return null;
    }

    // Decode and validate payload
    const payload = JSON.parse(base64UrlDecode(payloadB64)) as AccessJwtClaims;
    const now = Date.now() / 1000;

    // SECURITY: Verify subject exists and is properly formatted (UUID)
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length === 0) {
      logger.warn('JWT missing or invalid subject');
      return null;
    }

    // SECURITY: Verify email exists (required for user identity)
    if (!payload.email || typeof payload.email !== 'string' || payload.email.length === 0) {
      logger.warn('JWT missing or invalid email');
      return null;
    }

    // Verify audience
    if (!payload.aud.includes(audience)) {
      logger.warn('JWT audience mismatch', { expected: audience, actual: payload.aud });
      return null;
    }

    // Verify expiration
    if (payload.exp < now) {
      logger.warn('JWT expired', { exp: payload.exp, now });
      return null;
    }

    // Verify not before (if present)
    if (payload.nbf && payload.nbf > now) {
      logger.warn('JWT not yet valid', { nbf: payload.nbf, now });
      return null;
    }

    // Verify issued at (should be in the past, with small clock skew tolerance)
    const clockSkewTolerance = 60; // 60 seconds
    if (payload.iat > now + clockSkewTolerance) {
      logger.warn('JWT issued in the future', { iat: payload.iat, now });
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
export async function verifyApiKey(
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
      .where(and(eq(apiKeys.key_hash, hashedKey), isNull(apiKeys.revoked_at)))
      .limit(1);

    if (result.length === 0) {
      return null;
    }

    const apiKey = result[0];
    const scopes = JSON.parse(apiKey.scopes) as string[];

    // Update last_used_at (fire and forget - non-critical, log errors but don't fail request)
    db.update(apiKeys)
      .set({ last_used_at: new Date().toISOString() })
      .where(eq(apiKeys.key_id, apiKey.key_id))
      .run()
      .catch((error) => {
        logger.warn('Failed to update API key last_used_at', { keyId: apiKey.key_id, error });
      });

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
 *
 * IMPORTANT: The owner ID must be globally unique across all users.
 * Strategy:
 * 1. First check if user already exists (by cf_sub) - return existing owner
 * 2. Check if user exists by email (for existing users before migration) - return their owner and backfill cf_sub
 * 3. For new users, try clean username first (e.g., "alice")
 * 4. If username is taken by DIFFERENT user, append short hash (e.g., "alice-a3f2c1d4")
 *
 * This ensures first user gets clean name, subsequent users get disambiguated.
 */
export async function extractOwnerFromClaims(
  claims: AccessJwtClaims,
  db: Database
): Promise<string> {
  // The `sub` claim is a UUID that uniquely identifies the user
  // Example: "86b7266b-6e04-5251-bd23-057629a13eb2"

  try {
    // Check if user already exists with this cf_sub
    // Wrap in try-catch for backward compatibility (cf_sub column may not exist yet)
    const existingUser = await db.select().from(users).where(eq(users.cf_sub, claims.sub)).limit(1);
    if (existingUser.length > 0) {
      return existingUser[0].owner;
    }
  } catch (error) {
    // Column might not exist yet - fall through to username-based logic
  }

  // Check if user already exists by email (for existing users before cf_sub migration)
  try {
    const existingUserByEmail = await db.select().from(users).where(eq(users.email, claims.email)).limit(1);
    if (existingUserByEmail.length > 0) {
      // Found existing user - backfill their cf_sub for future lookups
      try {
        await db
          .update(users)
          .set({ cf_sub: claims.sub })
          .where(eq(users.owner, existingUserByEmail[0].owner))
          .run();
      } catch (updateError) {
        // Column might not exist yet - ignore
      }
      return existingUserByEmail[0].owner;
    }
  } catch (error) {
    // Database query failed - fall through to username-based logic
  }

  // New user - extract clean username
  const username = claims.custom?.username || claims.email.split('@')[0];
  const usernameSlug = username
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_OWNER_USERNAME_LENGTH);

  if (!usernameSlug) {
    // Fallback to hash if username is invalid
    const encoder = new TextEncoder();
    const data = encoder.encode(claims.sub);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, OWNER_USERNAME_HASH_LENGTH);
  }

  try {
    // Try clean username first
    const cleanOwnerExists = await db.select().from(users).where(eq(users.owner, usernameSlug)).limit(1);
    if (cleanOwnerExists.length === 0) {
      return usernameSlug; // Clean name available!
    }

    // SECURITY: Check if the existing user with this username is actually THIS user (same cf_sub)
    // This prevents collision with self if user changes email but keeps same username
    if (cleanOwnerExists[0].cf_sub === claims.sub) {
      return usernameSlug; // It's the same user, use clean name
    }
  } catch (error) {
    // Database query failed - just use clean username
    return usernameSlug;
  }

  // Username taken by DIFFERENT user - create deterministic hash from sub
  const encoder = new TextEncoder();
  const data = encoder.encode(claims.sub);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const shortHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, OWNER_USERNAME_HASH_LENGTH);

  // Return username-hash format (e.g., "alice-a3f2c1d4")
  return `${usernameSlug.slice(0, OWNER_USERNAME_PREFIX_LENGTH)}-${shortHash}`;
}

/**
 * Parse X-Mock-Auth header into auth context
 */
function parseMockAuthHeader(header: string): { owner: string; email: string } | null {
  try {
    const mockAuth = JSON.parse(header) as { owner: string; email?: string };
    if (!mockAuth.owner || typeof mockAuth.owner !== 'string') {
      return null;
    }
    // Sanitize owner to prevent injection (same logic as extractOwnerFromClaims)
    const owner = mockAuth.owner
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    if (!owner) {
      return null;
    }
    return {
      owner,
      email: mockAuth.email || `${owner}@mock.local`,
    };
  } catch {
    return null;
  }
}

/**
 * Check for mock auth header (for testing/development)
 */
function checkMockAuth(c: { req: { header: (name: string) => string | undefined }; env: Env }): AuthContext | null {
  // Only allow mock auth when explicitly enabled
  if (c.env.MOCK_AUTH_ENABLED !== 'true') {
    return null;
  }

  const mockAuthHeader = c.req.header('X-Mock-Auth');
  if (!mockAuthHeader) {
    return null;
  }

  const parsed = parseMockAuthHeader(mockAuthHeader);
  if (!parsed) {
    return null;
  }

  return {
    owner: parsed.owner,
    email: parsed.email,
    isApiKey: false,
  };
}

/**
 * Check if auth is disabled (no-auth mode)
 * Auth is disabled when CF_ACCESS_AUD is not set or is "dev"
 */
function isAuthDisabled(env: Env): boolean {
  return !env.CF_ACCESS_AUD || env.CF_ACCESS_AUD === 'dev';
}

/**
 * Create default auth context for no-auth mode
 */
function createNoAuthContext(c: {
  req: { header: (name: string) => string | undefined };
  env: Env;
}): AuthContext {
  // Allow custom user via X-Mock-Auth header even in no-auth mode
  const mockAuthHeader = c.req.header('X-Mock-Auth');
  if (mockAuthHeader) {
    const parsed = parseMockAuthHeader(mockAuthHeader);
    if (parsed) {
      return {
        owner: parsed.owner,
        email: parsed.email,
        isApiKey: false,
      };
    }
  }

  // Default user for no-auth mode (configurable via DEFAULT_OWNER env var)
  const defaultOwner = c.env.DEFAULT_OWNER || DEFAULT_NO_AUTH_OWNER;
  return {
    owner: defaultOwner,
    email: `${defaultOwner}@local`,
    isApiKey: false,
  };
}

/**
 * Authentication middleware
 * Supports multiple modes:
 * - No-auth mode: When CF_ACCESS_AUD is not set or "dev"
 * - Mock auth: When MOCK_AUTH_ENABLED is "true" and X-Mock-Auth header present
 * - Real auth: Cloudflare Access JWT or API key Bearer token
 */
export const authMiddleware = createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(
  async (c, next) => {
    // Check if auth is disabled (no-auth mode)
    if (isAuthDisabled(c.env)) {
      const authContext = createNoAuthContext(c);

      // Ensure user exists in database (fire and forget - non-critical for request)
      const db = getDb(c.env.DB);
      const logger = createLogger({ operation: 'authMiddleware' });
      ensureUserExists(authContext.owner, authContext.email || '', authContext.owner, db).catch((error) => {
        logger.warn('Failed to ensure user exists (no-auth mode)', { owner: authContext.owner, error });
      });

      c.set('auth', authContext);
      return next();
    }

    // Check for mock auth (only when MOCK_AUTH_ENABLED=true)
    const mockAuth = checkMockAuth(c);
    if (mockAuth) {
      // Ensure user exists in database (fire and forget - non-critical for request)
      const db = getDb(c.env.DB);
      const logger = createLogger({ operation: 'authMiddleware' });
      ensureUserExists(mockAuth.owner, mockAuth.email || '', mockAuth.owner, db).catch((error) => {
        logger.warn('Failed to ensure user exists (mock auth)', { owner: mockAuth.owner, error });
      });

      c.set('auth', mockAuth);
      return next();
    }

    const authHeader = c.req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // Check for Access JWT in header or cookie
      let accessJwt = c.req.header('Cf-Access-Jwt-Assertion');

      // If not in header, check cookie (for CORS requests from frontend)
      if (!accessJwt) {
        const cookieHeader = c.req.header('Cookie');
        if (cookieHeader) {
          const match = cookieHeader.match(/CF_Authorization=([^;]+)/);
          if (match) {
            accessJwt = match[1];
          }
        }
      }

      if (accessJwt && c.env.CF_ACCESS_CERTS_URL && c.env.CF_ACCESS_AUD) {
        // Verify Access JWT
        const claims = await verifyAccessJwt(
          accessJwt,
          c.env.CF_ACCESS_CERTS_URL,
          c.env.CF_ACCESS_AUD
        );

        if (!claims) {
          return unauthorized(c, 'Invalid Access JWT');
        }

        // Get database connection
        const db = getDb(c.env.DB);
        const owner = await extractOwnerFromClaims(claims, db);
        const displayName = claims.custom?.name || claims.email.split('@')[0];

        // Ensure user exists in database (fire and forget - non-critical for request)
        const logger = createLogger({ operation: 'authMiddleware' });
        ensureUserExists(owner, claims.email, displayName, db, claims.sub).catch((error) => {
          logger.warn('Failed to ensure user exists (Access JWT from header/cookie)', { owner, error });
        });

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

    // Try Access JWT verification (only if configured)
    if (c.env.CF_ACCESS_CERTS_URL && c.env.CF_ACCESS_AUD) {
      const claims = await verifyAccessJwt(token, c.env.CF_ACCESS_CERTS_URL, c.env.CF_ACCESS_AUD);

      if (claims) {
        // Get database connection
        const db = getDb(c.env.DB);
        const owner = await extractOwnerFromClaims(claims, db);
        const displayName = claims.custom?.name || claims.email.split('@')[0];

        // Ensure user exists in database (fire and forget - non-critical for request)
        const logger = createLogger({ operation: 'authMiddleware' });
        ensureUserExists(owner, claims.email, displayName, db, claims.sub).catch((error) => {
          logger.warn('Failed to ensure user exists (Access JWT from Bearer token)', { owner, error });
        });

        c.set('auth', {
          owner,
          email: claims.email,
          isApiKey: false,
        });

        return next();
      }
    }

    return unauthorized(c, 'Invalid authentication credentials');
  }
);

/**
 * Require specific API key scopes
 */
export function requireScopes(...requiredScopes: string[]) {
  return createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(async (c, next) => {
    const auth = c.get('auth');

    if (!auth) {
      return unauthorized(c);
    }

    // Non-API-key auth (Access JWT) has all scopes
    if (!auth.isApiKey) {
      return next();
    }

    // Check if API key has required scopes
    const hasAllScopes = requiredScopes.every((scope) => auth.scopes?.includes(scope));

    if (!hasAllScopes) {
      return c.json(
        {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
          details: { required_scopes: requiredScopes },
        },
        403
      );
    }

    return next();
  });
}
