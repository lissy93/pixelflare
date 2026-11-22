/**
 * API homepage / root endpoint, just shows welcome message, status and basic info
 */

import { Hono } from 'hono';
import { SITE, LINKS, LEGAL, AUTHOR, MCP_PATH } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { buildApiUrl } from '@pixflare/shared/urls';
import { getVersion, getEnvironment } from '@/lib/env';
import { logger } from '@/lib/logger';
import { tryAuthenticate } from '@/middleware/auth';

export const rootRouter = new Hono<{ Bindings: Env }>();

rootRouter.get('/', async (c) => {
  const version = getVersion(c.env);
  const environment = getEnvironment(c.env);
  // The welcome page should still load if the auth lookup fails
  const authenticated = await tryAuthenticate(c)
    .then((auth) => auth !== null)
    .catch((error) => {
      logger.warn('Auth check failed on the welcome page', { error });
      return false;
    });
  const url = new URL(c.req.url);
  const baseUrl = `${url.protocol}//${url.host}`;
  const alive = true; // you are reading this, so i guess so
  const title = `${SITE.title} API`;
  const message =
    'Welcome to Pixelflare. The edge-powered image CDN - fast, free, and fully under your control 🌈';

  return c.json({
    status: {
      alive,
      version,
      environment,
      authenticated,
    },
    about: {
      title,
      message,
      icon: `${baseUrl}${SITE.icon}`,
      schema: buildApiUrl(c.env.API_HOST, '/v1/openapi.json'),
    },
    links: {
      web_ui: baseUrl,
      docs: LINKS.docs,
      api_spec: buildApiUrl(c.env.API_HOST, '/v1/docs'),
      mcp: buildApiUrl(c.env.API_HOST, `/v1${MCP_PATH}`),
      github: LINKS.github,
    },
    legal: {
      license: LEGAL.license,
      security: `${baseUrl}${LEGAL.security}`,
      privacy: `${baseUrl}${LEGAL.privacy}`,
      terms: `${baseUrl}${LEGAL.terms}`,
    },
    author: {
      name: AUTHOR.name,
      github: AUTHOR.github,
      sponsor: AUTHOR.sponsor,
      website: AUTHOR.website,
    },
  });
});
