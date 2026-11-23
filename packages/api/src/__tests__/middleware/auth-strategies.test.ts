/**
 * Tests for how the auth strategies treat bad credentials versus a failing database
 */

import { encode } from '@auth/core/jwt';
import { Hono } from 'hono';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { createLogger, type Logger } from '@/lib/logger';
import { authMiddleware } from '@/middleware/auth';
import { verifyApiKey } from '@/middleware/auth/strategies/api-key';
import { authenticateWithAuthJS } from '@/middleware/auth/strategies/authjs';
import { errorHandler } from '@/middleware/error-handler';
import { createMockEnv } from '../utils/test-helpers';

vi.mock('@/lib/db', () => ({ getDb: vi.fn() }));

const SECRET = 'test-auth-secret';
const overloaded = () =>
  new Error('Failed query: select ... from users', {
    cause: new Error('D1_ERROR: D1 DB is overloaded. Too many resources consumed.'),
  });

/* Just enough of drizzle for the lookups and updates the strategies make */
function fakeDb(lookup: () => Promise<unknown[]>) {
  const update = vi.fn(() => ({
    set: () => ({ where: () => ({ run: () => Promise.resolve() }) }),
  }));
  const db = {
    select: () => ({ from: () => ({ where: () => ({ limit: lookup }) }) }),
    update,
  };
  vi.mocked(getDb).mockReturnValue(db as unknown as ReturnType<typeof getDb>);
  return { update };
}

async function sessionRequest(token?: string) {
  const sessionToken =
    token ??
    (await encode({
      token: { email: 'alice@example.com', sub: 'authjs-1', name: 'Alice' },
      secret: SECRET,
      salt: 'authjs.session-token',
    }));
  return {
    req: {
      header: (name: string) =>
        name === 'Cookie' ? `authjs.session-token=${sessionToken}` : undefined,
    },
    env: { ...createMockEnv(), AUTH_MODE: 'authjs', AUTH_SECRET: SECRET } as Env,
  };
}

afterEach(() => vi.restoreAllMocks());

describe('authenticateWithAuthJS', () => {
  beforeEach(() => {
    vi.mocked(getDb).mockReset();
  });

  it('signs in an existing user without rewriting their Auth.js id', async () => {
    const { update } = fakeDb(() =>
      Promise.resolve([{ owner: 'alice', authjs_user_id: 'authjs-1' }])
    );

    const auth = await authenticateWithAuthJS(await sessionRequest());

    expect(auth).toMatchObject({ owner: 'alice', email: 'alice@example.com' });
    expect(update).not.toHaveBeenCalled();
  });

  it('stores the Auth.js id when it has changed', async () => {
    const { update } = fakeDb(() => Promise.resolve([{ owner: 'alice', authjs_user_id: null }]));

    await authenticateWithAuthJS(await sessionRequest());

    expect(update).toHaveBeenCalledTimes(1);
  });

  it('treats a tampered session token as signed out', async () => {
    fakeDb(() => Promise.resolve([]));

    expect(await authenticateWithAuthJS(await sessionRequest('not-a-real-token'))).toBeNull();
  });

  it('throws when the database fails, rather than looking signed out', async () => {
    const error = overloaded();
    fakeDb(() => Promise.reject(error));

    await expect(authenticateWithAuthJS(await sessionRequest())).rejects.toBe(error);
  });

  it('gives a 503 from the API when the database is overloaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeDb(() => Promise.reject(overloaded()));
    const { req, env } = await sessionRequest();
    const app = new Hono<{ Bindings: Env; Variables: { logger: Logger } }>();
    app.use('*', async (c, next) => {
      c.set('logger', createLogger());
      await next();
    });
    app.use('*', authMiddleware);
    app.get('/v1/me', (c) => c.json({ ok: true }));
    app.onError(errorHandler);

    const res = await app.request('/v1/me', { headers: { Cookie: req.header('Cookie')! } }, env);

    expect(res.status).toBe(503);
  });
});

describe('verifyApiKey', () => {
  beforeEach(() => {
    vi.mocked(getDb).mockReset();
  });

  it('returns null for an unknown key', async () => {
    fakeDb(() => Promise.resolve([]));

    expect(await verifyApiKey('pk_unknown', createMockEnv())).toBeNull();
  });

  it('returns null without a hash secret, so other auth methods still get a go', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeDb(() => Promise.resolve([]));
    const env = { ...createMockEnv(), API_HASH_SECRET: '' };

    expect(await verifyApiKey('pk_whatever', env)).toBeNull();
  });

  it('throws when the database fails, rather than rejecting the key', async () => {
    const error = overloaded();
    fakeDb(() => Promise.reject(error));

    await expect(verifyApiKey('pk_whatever', createMockEnv())).rejects.toBe(error);
  });
});
