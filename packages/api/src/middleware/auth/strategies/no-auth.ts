import { DEFAULT_NO_AUTH_OWNER } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { sanitizeUsername, createAuthContext } from '../common';
import type { AuthContext } from '../types';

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

export function createNoAuthContext(c: {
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

export function getAuthMode(env: Env): 'none' | 'cloudflare' | 'authjs' {
  if (env.AUTH_MODE === 'none') return 'none';
  if (env.AUTH_MODE === 'authjs') return 'authjs';
  if (env.AUTH_MODE === 'cloudflare') return 'cloudflare';

  if (!env.CF_ACCESS_AUD || env.CF_ACCESS_AUD === 'dev') return 'none';

  return 'cloudflare';
}

export function isAuthDisabled(env: Env): boolean {
  return getAuthMode(env) === 'none';
}
