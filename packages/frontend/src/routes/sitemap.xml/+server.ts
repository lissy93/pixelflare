/**
 * sitemap.xml - Dynamic SEO Route
 *
 * Provides search engines with a list of all public pages.
 * Uses PUBLIC_ROUTES from page-metadata config for maintainability.
 * All /app/* routes are excluded (they're behind authentication).
 */

import type { RequestHandler } from './$types';
import { PUBLIC_ROUTES } from '$lib/config/page-metadata';

export const GET: RequestHandler = ({ url }) => {
  const urls = Object.values(PUBLIC_ROUTES).map((route) => ({
    loc: `${url.origin}${route.path}`,
    priority: route.priority,
    changefreq: route.changefreq,
  }));

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <priority>${u.priority}</priority>
    <changefreq>${u.changefreq}</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
