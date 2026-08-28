/**
 * Auth.js Configuration
 * OAuth authentication using Auth.js with Hono middleware
 */

import type { AuthConfig } from '@auth/core';
import AzureAD from '@auth/core/providers/azure-ad';
import GitHub from '@auth/core/providers/github';
import Google from '@auth/core/providers/google';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { drizzle } from 'drizzle-orm/d1';
import type { Env } from '@pixflare/shared/types';
import {
  authjsUsers,
  authjsAccounts,
  authjsSessions,
  authjsVerificationTokens,
} from '../../../database/schema';

// Constants
const BASIC_OAUTH_SCOPES = 'openid email profile';
const GITHUB_ISSUER = 'https://github.com/login/oauth';
const SESSION_MAX_AGE_DAYS = 7;

/**
 * Get cookie domain for cross-subdomain cookie sharing
 * Uses DOMAIN env var directly to ensure consistency across all services
 *
 * @returns .{DOMAIN} in production, undefined in development
 */
function getCookieDomain(env: Env): string | undefined {
  if (env.ENVIRONMENT !== 'production') return undefined;
  if (!env.DOMAIN) return undefined;

  // Prefix with dot for cross-subdomain sharing (e.g., .pixelflare.cc)
  return `.${env.DOMAIN}`;
}

export function createAuthConfig(env: Env): AuthConfig {
  if (!env.AUTH_SECRET) {
    throw new Error('AUTH_SECRET not configured. Generate with: openssl rand -base64 32');
  }

  const db = drizzle(env.DB);
  const adapter = DrizzleAdapter(db, {
    usersTable: authjsUsers,
    accountsTable: authjsAccounts,
    sessionsTable: authjsSessions,
    verificationTokensTable: authjsVerificationTokens,
  });

  // Basic authorization config for OAuth providers
  const basicAuthConfig = {
    authorization: {
      params: {
        scope: BASIC_OAUTH_SCOPES,
      },
    },
  };

  // Configure OAuth providers based on available credentials
  const providers = [];

  if (env.GITHUB_OAUTH_CLIENT_ID && env.GITHUB_OAUTH_CLIENT_SECRET) {
    providers.push(
      GitHub({
        clientId: env.GITHUB_OAUTH_CLIENT_ID,
        clientSecret: env.GITHUB_OAUTH_CLIENT_SECRET,
        issuer: GITHUB_ISSUER,
      })
    );
  }

  if (env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET) {
    providers.push(
      Google({
        clientId: env.GOOGLE_OAUTH_CLIENT_ID,
        clientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET,
        ...basicAuthConfig,
      })
    );
  }

  if (env.MICROSOFT_OAUTH_CLIENT_ID && env.MICROSOFT_OAUTH_CLIENT_SECRET) {
    providers.push(
      AzureAD({
        clientId: env.MICROSOFT_OAUTH_CLIENT_ID,
        clientSecret: env.MICROSOFT_OAUTH_CLIENT_SECRET,
        ...basicAuthConfig,
      })
    );
  }

  if (providers.length === 0) {
    throw new Error('No OAuth providers configured. Please configure at least one OAuth provider.');
  }

  // Get cookie domain for cross-subdomain sharing (production only)
  const cookieDomain = getCookieDomain(env);

  return {
    adapter,
    secret: env.AUTH_SECRET,
    basePath: '/auth',
    trustHost: true,
    providers,

    // Use custom login page instead of Auth.js default UI
    pages: {
      signIn: '/login',
    },

    session: {
      strategy: 'jwt',
      maxAge: SESSION_MAX_AGE_DAYS * 24 * 60 * 60, // 7 days in seconds
    },

    cookies: {
      sessionToken: {
        name: `${env.ENVIRONMENT === 'production' ? '__Secure-' : ''}authjs.session-token`,
        options: {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: env.ENVIRONMENT === 'production',
          domain: cookieDomain,
        },
      },
      csrfToken: {
        name: `${env.ENVIRONMENT === 'production' ? '__Host-' : ''}authjs.csrf-token`,
        options: {
          httpOnly: false,
          sameSite: 'lax',
          path: '/',
          secure: env.ENVIRONMENT === 'production',
        },
      },
    },

    callbacks: {
      signIn() {
        return true;
      },

      jwt({ token, user }) {
        if (user) {
          token.sub = user.id;
          token.email = user.email;
        }
        return token;
      },

      session({ session, token }) {
        if (token.sub) {
          session.user.id = token.sub;
        }
        return session;
      },

      redirect({ url, baseUrl }) {
        // Handle relative URLs (e.g., "/app", "/settings")
        if (url.startsWith('/')) {
          return `${baseUrl}${url}`;
        }

        // Handle absolute URLs
        try {
          const urlObj = new URL(url);
          const baseUrlObj = new URL(baseUrl);

          // If URL is same origin as base
          if (urlObj.origin === baseUrlObj.origin) {
            // If it's just the base URL without a path (e.g., "https://pixelflare.cc/" or "https://pixelflare.cc")
            // redirect to /app instead
            if (urlObj.pathname === '/' || urlObj.pathname === '') {
              return `${baseUrl}/app`;
            }
            // Otherwise, use the provided URL with its path
            return url;
          }
        } catch {
          // Invalid URL, fall through to default
        }

        // Default: redirect to /app for any external URLs or errors
        return `${baseUrl}/app`;
      },
    },

    debug: env.ENVIRONMENT !== 'production',
  };
}
