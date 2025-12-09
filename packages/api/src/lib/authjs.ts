/**
 * Auth.js Configuration
 * OAuth authentication using Auth.js with Hono middleware
 */

import type { AuthConfig } from '@auth/core';
import GitHub from '@auth/core/providers/github';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { drizzle } from 'drizzle-orm/d1';
import type { Env } from '@pixflare/shared/types';
import {
  authjsUsers,
  authjsAccounts,
  authjsSessions,
  authjsVerificationTokens,
} from '../../../database/schema';

export function createAuthConfig(env: Env): AuthConfig {
  if (!env.AUTH_SECRET) {
    throw new Error('AUTH_SECRET not configured. Generate with: openssl rand -base64 32');
  }

  if (!env.GITHUB_OAUTH_CLIENT_ID || !env.GITHUB_OAUTH_CLIENT_SECRET) {
    throw new Error('GitHub OAuth credentials not configured');
  }

  const db = drizzle(env.DB);
  const adapter = DrizzleAdapter(db, {
    usersTable: authjsUsers,
    accountsTable: authjsAccounts,
    sessionsTable: authjsSessions,
    verificationTokensTable: authjsVerificationTokens,
  });

  return {
    adapter,
    secret: env.AUTH_SECRET,
    basePath: '/auth',
    trustHost: true,

    providers: [
      GitHub({
        clientId: env.GITHUB_OAUTH_CLIENT_ID,
        clientSecret: env.GITHUB_OAUTH_CLIENT_SECRET,
      }),
    ],

    session: {
      strategy: 'jwt',
      maxAge: 7 * 24 * 60 * 60,
    },

    callbacks: {
      async signIn() {
        return true;
      },

      async jwt({ token, user }) {
        if (user) {
          token.sub = user.id;
          token.email = user.email;
        }
        return token;
      },

      async session({ session, token }) {
        if (token.sub) {
          session.user.id = token.sub;
        }
        return session;
      },

      async redirect({ url, baseUrl }) {
        if (url.startsWith('/')) return `${baseUrl}${url}`;
        if (new URL(url).origin === baseUrl) return url;
        return `${baseUrl}/app`;
      },
    },

    debug: env.ENVIRONMENT !== 'production',
  };
}
