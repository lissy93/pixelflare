import { decode } from '@auth/core/jwt';
import { users } from '@database';
import { eq } from 'drizzle-orm';
import type { Env } from '@pixflare/shared/types';
import { createAuthContext } from '../common';
import { generateOwnerIdForAuthJS } from '../owner-generation/authjs';
import type { AuthContext } from '../types';
import { getDb } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { ensureUserExists } from '@/services/users';

export async function authenticateWithAuthJS(c: {
  req: { header: (name: string) => string | undefined };
  env: Env;
}): Promise<AuthContext | null> {
  const logger = createLogger({ operation: 'authenticateWithAuthJS' });

  try {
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

    const sessionToken = sessionMatch[1];

    if (!c.env.AUTH_SECRET) {
      logger.warn('AUTH_SECRET not configured');
      return null;
    }

    const cookieName =
      c.env.ENVIRONMENT === 'production' ? '__Secure-authjs.session-token' : 'authjs.session-token';

    const payload = await decode({
      token: sessionToken,
      secret: c.env.AUTH_SECRET,
      salt: cookieName,
    });

    if (!payload) {
      logger.warn('Failed to decode session token');
      return null;
    }

    const userEmail = payload.email as string | undefined;
    const userId = payload.sub;
    const userName = payload.name as string | undefined;

    if (!userEmail) {
      logger.warn('Auth.js session missing email');
      return null;
    }

    const db = getDb(c.env.DB);
    const existing = await db.select().from(users).where(eq(users.email, userEmail)).limit(1);

    if (existing.length) {
      try {
        await db
          .update(users)
          .set({ authjs_user_id: userId })
          .where(eq(users.owner, existing[0].owner))
          .run();
      } catch (error) {
        // authjs_user_id column might not exist in older database versions
        logger.debug('Could not update authjs_user_id (column may not exist)', { error });
      }

      return createAuthContext(existing[0].owner, userEmail);
    }

    const owner = await generateOwnerIdForAuthJS(db, userEmail, userName);

    try {
      await ensureUserExists(db, owner, userEmail, userName || owner, undefined, userId);
    } catch (error) {
      logger.warn('Failed to ensure user exists for Auth.js', { owner, error });
    }

    return createAuthContext(owner, userEmail);
  } catch (error) {
    logger.error('Auth.js authentication failed', error);
    return null;
  }
}
