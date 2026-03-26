import type { Env } from '@pixflare/shared/types';
import { parseMockAuthHeader, createAuthContext } from '../common';
import type { AuthContext } from '../types';

export function checkMockAuth(c: {
  req: { header: (name: string) => string | undefined };
  env: Env;
}): AuthContext | null {
  if (c.env.MOCK_AUTH_ENABLED !== 'true') return null;
  if (c.env.ENVIRONMENT === 'production') return null;

  const header = c.req.header('X-Mock-Auth');
  if (!header) return null;

  const parsed = parseMockAuthHeader(header);
  return parsed ? createAuthContext(parsed.owner, parsed.email) : null;
}
