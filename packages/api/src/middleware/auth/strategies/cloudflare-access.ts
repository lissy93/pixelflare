import { createLogger } from '@/lib/logger';
import { base64UrlDecode } from '../common';
import type { AccessJwtClaims, JwkWithKid } from '../types';

const CERTS_CACHE_TTL_MS = 60 * 60 * 1000;
const JWT_CLOCK_SKEW_SECONDS = 60;

let certsCache: { keys: JwkWithKid[]; fetchedAt: number; url: string } | null = null;

async function getCachedCerts(certsUrl: string): Promise<JwkWithKid[] | null> {
  const logger = createLogger({ operation: 'getCachedCerts' });
  const now = Date.now();

  if (
    certsCache &&
    certsCache.url === certsUrl &&
    now - certsCache.fetchedAt < CERTS_CACHE_TTL_MS
  ) {
    return certsCache.keys;
  }

  try {
    const response = await fetch(certsUrl);
    if (!response.ok) {
      logger.error('Failed to fetch Access certs', undefined, {
        certsUrl,
        status: response.status,
      });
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

    const publicKey = keys.find((k) => k.kid === header.kid);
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
    const signature = Uint8Array.from(base64UrlDecode(signatureB64), (c) => c.charCodeAt(0));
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

export function extractJwtFromRequest(c: {
  req: { header: (name: string) => string | undefined };
}): string | null {
  let jwt = c.req.header('Cf-Access-Jwt-Assertion');

  if (!jwt) {
    const cookie = c.req.header('Cookie');
    const match = cookie?.match(/CF_Authorization=([^;]+)/);
    if (match) jwt = match[1];
  }

  return jwt || null;
}

export async function authenticateWithJwt(
  jwt: string,
  env: { CF_ACCESS_CERTS_URL?: string; CF_ACCESS_AUD?: string; DB: D1Database },
  extractOwnerFromClaims: (
    claims: AccessJwtClaims,
    db: import('@/lib/db').Database
  ) => Promise<string>
): Promise<import('../types').AuthContext | null> {
  if (!env.CF_ACCESS_CERTS_URL || !env.CF_ACCESS_AUD) return null;

  const claims = await verifyAccessJwt(jwt, env.CF_ACCESS_CERTS_URL, env.CF_ACCESS_AUD);
  if (!claims) return null;

  const { getDb } = await import('@/lib/db');
  const { createAuthContext } = await import('../common');
  const db = getDb(env.DB);
  const owner = await extractOwnerFromClaims(claims, db);

  return createAuthContext(owner, claims.email);
}
