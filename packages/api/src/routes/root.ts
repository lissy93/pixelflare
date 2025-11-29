/**
 * API homepage / root endpoint, just shows welcome message, status and basic info
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import { getVersion, getEnvironment } from '@/lib/env';
import { tryAuthenticate } from '@/middleware/auth';

export const rootRouter = new Hono<{ Bindings: Env }>();

rootRouter.get('/', async (c) => {
  const version = getVersion(c.env);
  const environment = getEnvironment(c.env);
  const authenticated = (await tryAuthenticate(c)) !== null;
  const url = new URL(c.req.url);
  const baseUrl = `${url.protocol}//${url.host}`;
  const repo = { host: 'https://github.com', user: 'lissy93', name: 'pixelflare' };
  const alive = true; // you are reading this, so i guess so
  const title = 'Pixelflare API';
  const message = 'Welcome to Pixelflare. The edge-powered image CDN - fast, free, and fully under your control 🌈';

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
      icon: `${baseUrl}/favicon.png`,
      schema: `${baseUrl}/api/v1/openapi.json`,
    },
    links: {
      web_ui: baseUrl,
      docs: 'https://pixelflare.cc/docs',
      api_spec: `${baseUrl}/api/v1/docs`,
      github: `${repo.host}/${repo.user}/${repo.name}`,
    },
    legal: {
      license: `${repo.host}/${repo.user}/${repo.name}/blob/main/LICENSE`,
      security: `${baseUrl}/security.txt`,
      privacy: `${baseUrl}/docs/legal/privacy`,
      terms: `${baseUrl}/docs/legal/terms`,
    },
    author: {
      name: 'Alicia Sykes',
      github: 'https://github.com/lissy93',
      sponsor: 'https://github.com/sponsors/lissy93',
      website: 'https://aliciasykes.com',
    },
  });
});
