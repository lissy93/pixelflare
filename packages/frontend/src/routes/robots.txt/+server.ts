/**
 * robots.txt - Dynamic SEO Route
 *
 * Tells search engines which pages to crawl.
 * Disallows /app/* since those are authenticated private pages.
 */

import type { RequestHandler } from './$types';

const ROBOTS_TEMPLATE = `# PixelFlare CDN - robots.txt
User-agent: *
Allow: /
Disallow: /app/

# Sitemap
Sitemap: {ORIGIN}/sitemap.xml
`;

export const GET: RequestHandler = ({ url }) => {
  const robotsTxt = ROBOTS_TEMPLATE.replace('{ORIGIN}', url.origin);

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
