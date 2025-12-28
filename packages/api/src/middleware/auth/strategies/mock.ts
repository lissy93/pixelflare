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

export function checkMockAuth(c: {
  req: { header: (name: string) => string | undefined };
  env: Env;
}): AuthContext | null {
  if (c.env.MOCK_AUTH_ENABLED !== 'true') return null;

  const header = c.req.header('X-Mock-Auth');
  if (!header) return null;

  const parsed = parseMockAuthHeader(header);
  return parsed ? createAuthContext(parsed.owner, parsed.email) : null;
}
