import { decode, type JWT } from '@auth/core/jwt';
import { users } from '@database';
import { eq } from 'drizzle-orm';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { createLogger, type Logger } from '@/lib/logger';
import { ensureUserExists } from '@/services/users';
import { createAuthContext } from '../common';
import { generateOwnerIdForAuthJS } from '../owner-generation/authjs';
import type { AuthContext } from '../types';

interface AuthJsSession {
  email: string;
  userId?: string;
  name?: string;
}

type AuthJsRequest = {
  req: { header: (name: string) => string | undefined };
  env: Env;
};

/* Read the signed-in user from the session cookie, null if there's no valid session */
async function readSession(c: AuthJsRequest, logger: Logger): Promise<AuthJsSession | null> {
  const cookieHeader = c.req.header('Cookie');
  if (!cookieHeader) {
    logger.debug('No cookies found');
    return null;
  }

  const sessionMatch = cookieHeader.match(/(?:__Secure-)?authjs\.session-token=([^;]+)/);
  if (!sessionMatch) {
    logger.debug('No Auth.js session cookie found');
    return null;
  }

  if (!c.env.AUTH_SECRET) {
    logger.warn('AUTH_SECRET not configured');
    return null;
  }

  const cookieName =
    c.env.ENVIRONMENT === 'production' ? '__Secure-authjs.session-token' : 'authjs.session-token';

  let payload: JWT | null;
  try {
    payload = await decode({ token: sessionMatch[1], secret: c.env.AUTH_SECRET, salt: cookieName });
  } catch (error) {
    logger.warn('Invalid Auth.js session token', { error });
    return null;
  }

  if (!payload) {
    logger.warn('Failed to decode session token');
    return null;
  }

  const email = payload.email as string | undefined;
  if (!email) {
    logger.warn('Auth.js session missing email');
    return null;
  }

  return { email, userId: payload.sub, name: payload.name as string | undefined };
}

/* Database errors are thrown, so a busy database gives a 5xx rather than looking logged out */
export async function authenticateWithAuthJS(c: AuthJsRequest): Promise<AuthContext | null> {
  const logger = createLogger({ operation: 'authenticateWithAuthJS' });

  const session = await readSession(c, logger);
  if (!session) return null;

  const db = getDb(c.env.DB);
  const existing = await db.select().from(users).where(eq(users.email, session.email)).limit(1);

  if (existing.length) {
    const user = existing[0];
    if (session.userId && user.authjs_user_id !== session.userId) {
      try {
        await db
          .update(users)
          .set({ authjs_user_id: session.userId })
          .where(eq(users.owner, user.owner))
          .run();
      } catch (error) {
        logger.warn('Could not update authjs_user_id', { owner: user.owner, error });
      }
    }

    return createAuthContext(user.owner, session.email);
  }

  const owner = await generateOwnerIdForAuthJS(db, session.email, session.name);

  await ensureUserExists(
    db,
    owner,
    session.email,
    session.name || owner,
    undefined,
    session.userId
  );

  return createAuthContext(owner, session.email);
}
