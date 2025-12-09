/**
 * Authentication Middleware
 * Handles Cloudflare Access JWT, Auth.js, and API key authentication
 */

import { apiKeys, users } from '@database';
import { eq, and, isNull } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import {
  DEFAULT_NO_AUTH_OWNER,
  MAX_OWNER_USERNAME_LENGTH,
  OWNER_USERNAME_HASH_LENGTH,
  OWNER_USERNAME_PREFIX_LENGTH,
} from '@pixflare/config';
import type { Env, AccessJwtClaims } from '@pixflare/shared/types';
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

const CERTS_CACHE_TTL_MS = 60 * 60 * 1000;
const JWT_CLOCK_SKEW_SECONDS = 60;

let certsCache: { keys: JwkWithKid[]; fetchedAt: number; url: string } | null = null;

async function getCachedCerts(certsUrl: string): Promise<JwkWithKid[] | null> {
  const logger = createLogger({ operation: 'getCachedCerts' });
  const now = Date.now();

  if (certsCache && certsCache.url === certsUrl && now - certsCache.fetchedAt < CERTS_CACHE_TTL_MS) {
    return certsCache.keys;
  }

  try {
    const response = await fetch(certsUrl);
    if (!response.ok) {
      logger.error('Failed to fetch Access certs', undefined, { certsUrl, status: response.status });
      return null;
    }

    const certs = await response.json<{ keys: JwkWithKid[] }>();
    certsCache = { keys: certs.keys, fetchedAt: now, url: certsUrl };
    return certs.keys;
  } catch (error) {
    logger.error('Error fetching Access certs', error);
    return null;
  }
}

function base64UrlDecode(str: string): string {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

function toHex(buffer: ArrayBuffer, length?: number): string {
  const bytes = Array.from(new Uint8Array(buffer));
  const hex = bytes.map(b => b.toString(16).padStart(2, '0')).join('');
  return length ? hex.slice(0, length) : hex;
}

function sanitizeUsername(username: string): string {
  return username
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function hashUsername(sub: string, length: number): Promise<string> {
  const data = new TextEncoder().encode(sub);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return toHex(hashBuffer, length);
}

function createAuthContext(owner: string, email: string, isApiKey = false, scopes?: string[]): AuthContext {
  return { owner, email, isApiKey, scopes };
}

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
    const header = JSON.parse(base64UrlDecode(headerB64));

    if (!header.kid) {
      logger.warn('JWT missing kid');
      return null;
    }

    const keys = await getCachedCerts(certsUrl);
    if (!keys) return null;

    const publicKey = keys.find(k => k.kid === header.kid);
    if (!publicKey) {
      logger.warn('No matching public key', { kid: header.kid });
      return null;
    }

    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      publicKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = Uint8Array.from(base64UrlDecode(signatureB64), c => c.charCodeAt(0));
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signedData);

    if (!valid) {
      logger.warn('JWT signature invalid');
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(payloadB64)) as AccessJwtClaims;
    const now = Date.now() / 1000;

    if (!payload.sub || typeof payload.sub !== 'string' || !payload.sub.length) {
      logger.warn('JWT missing subject');
      return null;
    }

    if (!payload.email || typeof payload.email !== 'string' || !payload.email.length) {
      logger.warn('JWT missing email');
      return null;
    }

    if (!payload.aud.includes(audience)) {
      logger.warn('JWT audience mismatch', { expected: audience, actual: payload.aud });
      return null;
    }

    if (payload.exp < now) {
      logger.warn('JWT expired');
      return null;
    }

    if (payload.nbf && payload.nbf > now) {
      logger.warn('JWT not yet valid');
      return null;
    }

    if (payload.iat > now + JWT_CLOCK_SKEW_SECONDS) {
      logger.warn('JWT issued in future');
      return null;
    }

    return payload;
  } catch (error) {
    logger.error('JWT verification failed', error);
    return null;
  }
}

/**
 * Check if client IP matches allowed IPs (supports CIDR ranges)
 */
function isIpAllowed(clientIp: string | undefined, allowedIps: string[] | null): boolean {
  if (!allowedIps || allowedIps.length === 0) return true;
  if (!clientIp) return false;

  return allowedIps.some((allowed) => {
    if (allowed.includes('/')) {
      // CIDR range check (simplified - production should use proper CIDR library)
      const [network, bits] = allowed.split('/');
      // For simplicity, exact match for now - can be enhanced with proper CIDR matching
      return clientIp === network || clientIp.startsWith(network.split('.').slice(0, parseInt(bits) / 8).join('.'));
    }
    return clientIp === allowed;
  });
}

export async function verifyApiKey(
  key: string,
  env: Env,
  clientIp?: string
): Promise<{ owner: string; scopes: string[] } | null> {
  const logger = createLogger({ operation: 'verifyApiKey' });

  try {
    const db = getDb(env.DB);
    const hashedKey = await hashApiKey(key, env.API_HASH_SECRET);

    const result = await db
      .select()
      .from(apiKeys)
      .where(and(eq(apiKeys.key_hash, hashedKey), isNull(apiKeys.revoked_at)))
      .limit(1);

    if (!result.length) return null;

    const apiKey = result[0];

    // Check expiration
    if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
      logger.warn('API key expired', { keyId: apiKey.key_id, expiresAt: apiKey.expires_at });
      return null;
    }

    // Check IP whitelist
    const allowedIps = apiKey.allowed_ips ? (JSON.parse(apiKey.allowed_ips) as string[]) : null;
    if (!isIpAllowed(clientIp, allowedIps)) {
      logger.warn('IP not allowed for API key', { keyId: apiKey.key_id, clientIp, allowedIps });
      return null;
    }

    const scopes = JSON.parse(apiKey.scopes) as string[];

    db.update(apiKeys)
      .set({ last_used_at: new Date().toISOString() })
      .where(eq(apiKeys.key_id, apiKey.key_id))
      .run()
      .catch(error => logger.warn('Failed to update last_used_at', { keyId: apiKey.key_id, error }));

    return { owner: apiKey.owner, scopes };
  } catch (error) {
    logger.error('API key verification failed', error);
    return null;
  }
}

async function findExistingUser(db: Database, claims: AccessJwtClaims): Promise<string | null> {
  try {
    const bySub = await db.select().from(users).where(eq(users.cf_sub, claims.sub)).limit(1);
    if (bySub.length) return bySub[0].owner;
  } catch {
    // cf_sub column might not exist yet
  }

  try {
    const byEmail = await db.select().from(users).where(eq(users.email, claims.email)).limit(1);
    if (byEmail.length) {
      try {
        await db.update(users).set({ cf_sub: claims.sub }).where(eq(users.owner, byEmail[0].owner)).run();
      } catch {
        // cf_sub column might not exist yet
      }
      return byEmail[0].owner;
    }
  } catch {
    // Query failed
  }

  return null;
}

async function generateUniqueOwner(db: Database, claims: AccessJwtClaims): Promise<string> {
  const username = claims.custom?.username || claims.email.split('@')[0];
  const usernameSlug = sanitizeUsername(username).slice(0, MAX_OWNER_USERNAME_LENGTH);

  if (!usernameSlug) {
    return hashUsername(claims.sub, OWNER_USERNAME_HASH_LENGTH);
  }

  try {
    const existing = await db.select().from(users).where(eq(users.owner, usernameSlug)).limit(1);

    if (!existing.length) return usernameSlug;

    if (existing[0].cf_sub === claims.sub) return usernameSlug;
  } catch {
    return usernameSlug;
  }

  const hash = await hashUsername(claims.sub, OWNER_USERNAME_HASH_LENGTH);
  return `${usernameSlug.slice(0, OWNER_USERNAME_PREFIX_LENGTH)}-${hash}`;
}

export async function extractOwnerFromClaims(claims: AccessJwtClaims, db: Database): Promise<string> {
  const existing = await findExistingUser(db, claims);
  if (existing) return existing;

  return generateUniqueOwner(db, claims);
}

function parseMockAuthHeader(header: string): { owner: string; email: string } | null {
  try {
    const mockAuth = JSON.parse(header) as { owner: string; email?: string };
    if (!mockAuth.owner || typeof mockAuth.owner !== 'string') return null;

    const owner = sanitizeUsername(mockAuth.owner);
    if (!owner) return null;

    return { owner, email: mockAuth.email || `${owner}@mock.local` };
  } catch {
    return null;
  }
}

function checkMockAuth(c: { req: { header: (name: string) => string | undefined }; env: Env }): AuthContext | null {
  if (c.env.MOCK_AUTH_ENABLED !== 'true') return null;

  const header = c.req.header('X-Mock-Auth');
  if (!header) return null;

  const parsed = parseMockAuthHeader(header);
  return parsed ? createAuthContext(parsed.owner, parsed.email) : null;
}

function getAuthMode(env: Env): 'none' | 'cloudflare' | 'authjs' {
  if (env.AUTH_MODE === 'none') return 'none';
  if (env.AUTH_MODE === 'authjs') return 'authjs';
  if (env.AUTH_MODE === 'cloudflare') return 'cloudflare';

  // Legacy support: check CF_ACCESS_AUD for backward compatibility
  if (!env.CF_ACCESS_AUD || env.CF_ACCESS_AUD === 'dev') return 'none';

  return 'cloudflare';
}

function isAuthDisabled(env: Env): boolean {
  return getAuthMode(env) === 'none';
}

function createNoAuthContext(c: {
  req: { header: (name: string) => string | undefined };
  env: Env;
}): AuthContext {
  const header = c.req.header('X-Mock-Auth');
  if (header) {
    const parsed = parseMockAuthHeader(header);
    if (parsed) return createAuthContext(parsed.owner, parsed.email);
  }

  const owner = c.env.DEFAULT_OWNER || DEFAULT_NO_AUTH_OWNER;
  return createAuthContext(owner, `${owner}@local`);
}

function extractJwtFromRequest(c: { req: { header: (name: string) => string | undefined } }): string | null {
  let jwt = c.req.header('Cf-Access-Jwt-Assertion');

  if (!jwt) {
    const cookie = c.req.header('Cookie');
    const match = cookie?.match(/CF_Authorization=([^;]+)/);
    if (match) jwt = match[1];
  }

  return jwt || null;
}

async function authenticateWithJwt(
  jwt: string,
  env: Env
): Promise<AuthContext | null> {
  if (!env.CF_ACCESS_CERTS_URL || !env.CF_ACCESS_AUD) return null;

  const claims = await verifyAccessJwt(jwt, env.CF_ACCESS_CERTS_URL, env.CF_ACCESS_AUD);
  if (!claims) return null;

  const db = getDb(env.DB);
  const owner = await extractOwnerFromClaims(claims, db);

  return createAuthContext(owner, claims.email);
}

async function authenticateWithAuthJS(
  c: any // c.get('authUser') is set by Auth.js middleware
): Promise<AuthContext | null> {
  const logger = createLogger({ operation: 'authenticateWithAuthJS' });

  try {
    const session = c.get('authUser');

    if (!session || !session.user) {
      logger.debug('No Auth.js session found');
      return null;
    }

    const userEmail = session.user.email;
    const userId = session.user.id;

    if (!userEmail) {
      logger.warn('Auth.js session missing email');
      return null;
    }

    // Find or create user in our users table based on email
    const db = getDb(c.env.DB);
    const existing = await db.select().from(users).where(eq(users.email, userEmail)).limit(1);

    if (existing.length) {
      // Update authjs_user_id to link to Auth.js user
      try {
        await db
          .update(users)
          .set({ authjs_user_id: userId })
          .where(eq(users.owner, existing[0].owner))
          .run();
      } catch {
        // authjs_user_id column might not exist yet
      }

      return createAuthContext(existing[0].owner, userEmail);
    }

    // Create new user from Auth.js session
    const username = userEmail.split('@')[0];
    const usernameSlug = sanitizeUsername(username).slice(0, MAX_OWNER_USERNAME_LENGTH);
    const owner = usernameSlug || (await hashUsername(userId, OWNER_USERNAME_HASH_LENGTH));

    try {
      await ensureUserExists(db, owner, userEmail, username, undefined, userId);
    } catch (error) {
      logger.warn('Failed to ensure user exists for Auth.js', { owner, error });
    }

    return createAuthContext(owner, userEmail);
  } catch (error) {
    logger.error('Auth.js authentication failed', error);
    return null;
  }
}

export async function tryAuthenticate(c: {
  req: { header: (name: string) => string | undefined; raw: Request };
  env: Env;
}): Promise<AuthContext | null> {
  const authMode = getAuthMode(c.env);

  // No-auth mode: always return default user
  if (authMode === 'none') {
    return createNoAuthContext(c);
  }

  // Mock auth (for testing in any mode)
  const mockAuth = checkMockAuth(c);
  if (mockAuth) return mockAuth;

  // Check for API key in Authorization header
  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const clientIp = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for')?.split(',')[0];
    const apiKeyResult = await verifyApiKey(token, c.env, clientIp);
    if (apiKeyResult) {
      return createAuthContext(apiKeyResult.owner, '', true, apiKeyResult.scopes);
    }

    // If API key verification fails in Auth.js mode, don't try JWT (Bearer tokens are for API keys only)
    if (authMode === 'authjs') {
      return null;
    }

    // In Cloudflare mode, Bearer token might be a JWT
    return authenticateWithJwt(token, c.env);
  }

  // Auth.js mode: check session from middleware
  if (authMode === 'authjs') {
    return authenticateWithAuthJS(c);
  }

  // Cloudflare mode: check JWT from header or cookie
  const jwt = extractJwtFromRequest(c);
  return jwt ? authenticateWithJwt(jwt, c.env) : null;
}

export const authMiddleware = createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(
  async (c, next) => {
    const authContext = await tryAuthenticate(c);

    if (!authContext) {
      return unauthorized(c, 'Missing authentication');
    }

    if (!isAuthDisabled(c.env)) {
      const db = getDb(c.env.DB);
      const logger = createLogger({ operation: 'authMiddleware' });
      const displayName = authContext.email?.split('@')[0] || authContext.owner;

      ensureUserExists(db, authContext.owner, authContext.email || '', displayName).catch(error =>
        logger.warn('Failed to ensure user exists', { owner: authContext.owner, error })
      );
    }

    c.set('auth', authContext);
    return next();
  }
);

export function requireScopes(...requiredScopes: string[]) {
  return createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(async (c, next) => {
    const auth = c.get('auth');
    if (!auth) return unauthorized(c);

    if (!auth.isApiKey) return next();

    const hasAllScopes = requiredScopes.every(scope => auth.scopes?.includes(scope));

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
