import { defineConfig, type HeadConfig } from 'vitepress';
import { writeFileSync, readdirSync, readFileSync, statSync, existsSync } from 'fs';
import { resolve, join } from 'path';
import type { DocManifest, DocPage } from '@pixflare/shared';
import matter from 'gray-matter';
import { generateSidebar } from './sidebar';
import { withPwa } from '@vite-pwa/vitepress';

const docsDir = resolve(__dirname, '..');

export default withPwa(
  defineConfig({
    title: 'Pixelflare',
    description:
      'Self-hosted image CDN powered by Cloudflare - Deploy your own Imgur alternative with modern web technologies',
    lang: 'en-US',

    base: process.env.NODE_ENV === 'production' ? '/docs/' : '/',

    pwa: {
      mode: 'production',
      base: '/docs/',
      scope: '/docs/',
      registerType: 'autoUpdate',
      manifest: {
        name: 'Pixelflare Documentation',
        short_name: 'Pixelflare Docs',
        description:
          'Self-hosted image CDN powered by Cloudflare - Deploy your own Imgur alternative with modern web technologies',
        theme_color: '#3be6f6ff',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: '/docs/logo.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{css,js,html,svg,png,ico,txt,woff2,md}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    },

    head: [
      ['link', { rel: 'icon', href: '/docs/favicon.ico' }],
      [
        'link',
        {
          rel: 'alternate',
          type: 'application/rss+xml',
          title: 'Pixelflare Documentation RSS',
          href: '/docs/feed.xml',
        },
      ],
      ['meta', { name: 'theme-color', content: '#3be6f6ff' }],
      ['meta', { property: 'og:type', content: 'website' }],
      ['meta', { property: 'og:locale', content: 'en_US' }],
      ['meta', { property: 'og:site_name', content: 'Pixelflare Documentation' }],
      ['meta', { property: 'og:image', content: 'https://pixelflare.cc/docs/og-image.png' }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:image', content: 'https://pixelflare.cc/docs/og-image.png' }],
      // Plausible Analytics
      [
        'script',
        {
          defer: '',
          'data-domain': 'pixelflare.cc',
          src: 'https://no-track.as93.net/js/script.js',
        },
      ],
    ],

    // Clean URLs (no .html extension)
    cleanUrls: true,

    ignoreDeadLinks: [/^http:\/\/localhost/, /^\.\/[A-Z]+$/],

    vite: {
      build: {
        chunkSizeWarningLimit: 1000,
      },
    },

    sitemap: {
      // Sitemap URLs skip the base, so it goes on the hostname
      hostname: 'https://pixelflare.cc/docs/',
      transformItems: (items) => {
        return items.map((item) => ({
          ...item,
          lastmod: new Date().toISOString(),
          changefreq: 'weekly',
          priority: item.url === '' ? 1.0 : 0.8,
        }));
      },
    },

    transformHead() {
      // If user accidently lands on source page, redirect it to main page
      return [
        [
          'script',
          {},
          `if(location.hostname==='pixflare-production-docs.pages.dev')location.replace('https://pixelflare.cc/docs'+location.pathname+location.search);`,
        ],
      ];
    },

    // Add canonical URLs, social meta and structured data to each page
    transformPageData(pageData) {
      const baseUrl = 'https://pixelflare.cc/docs';
      const canonicalUrl = `${baseUrl}/${pageData.relativePath}`
        .replace(/\/index\.md$/, '/')
        .replace(/\.md$/, '');

      pageData.frontmatter.head ??= [];
      const head: HeadConfig[] = pageData.frontmatter.head;

      // Add canonical URL
      head.push(['link', { rel: 'canonical', href: canonicalUrl }]);

      // Fill in any social card tags the page hasn't set itself
      const hasMeta = (property: string) =>
        head.some(([tag, attrs]) => tag === 'meta' && attrs.property === property);
      const socialMeta: Record<string, string | undefined> = {
        'og:url': canonicalUrl,
        'og:title': pageData.title && `${pageData.title} - Pixelflare Docs`,
        'og:description': pageData.description,
      };
      for (const [property, content] of Object.entries(socialMeta)) {
        if (content && !hasMeta(property)) head.push(['meta', { property, content }]);
      }

      // Add structured data (JSON-LD)
      const structuredData = {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: pageData.title,
        description: pageData.description || pageData.frontmatter.description,
        url: canonicalUrl,
        datePublished: pageData.frontmatter.date || new Date().toISOString(),
        dateModified: pageData.lastUpdated || new Date().toISOString(),
        author: {
          '@type': 'Person',
          name: 'Alicia Sykes',
          url: 'https://github.com/lissy93',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Pixelflare',
          url: 'https://pixelflare.cc',
          logo: {
            '@type': 'ImageObject',
            url: 'https://pixelflare.cc/docs/logo.svg',
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
      };

      head.push(['script', { type: 'application/ld+json' }, JSON.stringify(structuredData)]);
    },

    themeConfig: {
      logo: '/logo.svg',

      outline: [2, 4],

      // Show external link icons
      externalLinkIcon: true,

      // Previous/Next navigation
      docFooter: {
        prev: 'Previous',
        next: 'Next',
      },

      // Return to top button
      returnToTopLabel: 'Back to top',

      // Dark mode switcher
      darkModeSwitchLabel: 'Appearance',
      lightModeSwitchTitle: 'Switch to light mode',
      darkModeSwitchTitle: 'Switch to dark mode',

      nav: [
        { text: 'Overview', link: '/overview/', activeMatch: '/overview/' },
        { text: 'Deploy', link: '/deploy/', activeMatch: '/deploy/' },
        { text: 'Develop', link: '/develop/', activeMatch: '/develop/' },
        { text: 'Usage', link: '/usage/cdn', activeMatch: '/usage/' },
        {
          text: 'More',
          items: [
            { text: 'Login', link: 'https://pixelflare.cc/app' },
            { text: 'Legal', link: '/legal' },
            { text: 'API Spec', link: 'https://pixelflare.cc/api/v1/docs' },
            { text: 'GitHub', link: 'https://github.com/lissy93/pixelflare' },
            { text: 'Sponsor', link: 'https://github.com/sponsors/lissy93' },
            { text: 'More Apps...', link: 'https://as93.net' },
          ],
        },
      ],

      // Auto-generated sidebar from file structure
      // Uses frontmatter (title, order, collapsed) for customization
      sidebar: generateSidebar(docsDir),

      socialLinks: [{ icon: 'github', link: 'https://github.com/lissy93/pixelflare' }],

      search: {
        provider: 'local',
        options: {
          detailedView: true,
        },
      },

      footer: {
        message:
          '<a href="https://pixelflare.cc/docs/legal" style="color: var(--vp-c-brand-1); text-decoration: underline;">Legal</a> · ' +
          '<a href="https://github.com/lissy93/pixelflare" target="_blank" rel="noopener noreferrer" style="color: var(--vp-c-brand-1); text-decoration: underline;">GitHub</a> · ' +
          '<a href="https://pixelflare.cc/app" target="_blank" rel="noopener noreferrer" style="color: var(--vp-c-brand-1); text-decoration: underline;">Try Managed Instance</a> · ' +
          '<a href="https://github.com/sponsors/lissy93" target="_blank" rel="noopener noreferrer" style="color: var(--vp-c-brand-1); text-decoration: underline;">Sponsor 💖</a>',
        copyright:
          'Released under <a href="https://pixelflare.cc/docs/legal/license" style="color: var(--vp-c-brand-1); text-decoration: underline;">MIT License</a>, © 2025-present <a href="https://github.com/lissy93" target="_blank" rel="noopener noreferrer" style="text-decoration: underline;">Alicia Sykes</a>',
      },

      editLink: {
        pattern: 'https://github.com/lissy93/pixelflare/edit/main/packages/docs/:path',
        text: 'Edit this page on GitHub',
      },

      lastUpdated: {
        text: 'Updated at',
        formatOptions: {
          dateStyle: 'short',
          timeStyle: 'short',
        },
      },
    },

    async buildEnd() {
      const pages: DocPage[] = [];

      function scanDirectory(dir: string, baseUrl = '') {
        const entries = readdirSync(dir);

        for (const entry of entries) {
          const fullPath = join(dir, entry);
          const stat = statSync(fullPath);

          if (stat.isDirectory() && !entry.startsWith('.') && entry !== 'node_modules') {
            scanDirectory(fullPath, `${baseUrl}/${entry}`);
          } else if (entry.endsWith('.md') && entry !== 'index.md') {
            const content = readFileSync(fullPath, 'utf-8');
            const { data } = matter(content);

            const url = `${baseUrl}/${entry.replace(/\.md$/, '')}`;
            const urlParts = url.split('/').filter(Boolean);
            const section = urlParts[0]
              ? urlParts[0].charAt(0).toUpperCase() + urlParts[0].slice(1)
              : 'Other';
            const subsection = urlParts[1]
              ? urlParts[1].charAt(0).toUpperCase() + urlParts[1].slice(1)
              : undefined;

            pages.push({
              title: data.title || 'Untitled',
              description: data.description || '',
              url,
              section,
              subsection,
              priority: data.priority || 50,
              featured: data.featured || false,
              learn: data.learn || false,
            });
          }
        }
      }

      scanDirectory(docsDir);

      pages.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        if (a.section !== b.section) return a.section.localeCompare(b.section);
        return a.title.localeCompare(b.title);
      });

      const outputPath = resolve(__dirname, '../../shared/docs-manifest.json');
      const previous: DocManifest | null = existsSync(outputPath)
        ? JSON.parse(readFileSync(outputPath, 'utf-8'))
        : null;

      // Only rewrite when the pages changed
      if (!previous || JSON.stringify(previous.pages) !== JSON.stringify(pages)) {
        const manifest: DocManifest = { pages, generatedAt: new Date().toISOString() };
        writeFileSync(outputPath, JSON.stringify(manifest, null, 2), 'utf-8');
        console.log(`Documentation manifest generated at: ${outputPath}`);
      }

      // Generate RSS feed
      const baseUrl = 'https://pixelflare.cc/docs';
      const buildDate = new Date().toUTCString();

      const escapeXml = (str: string) => {
        return str
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');
      };

      const rssItems = pages
        .slice(0, 50)
        .map((page) => {
          const pageUrl = `${baseUrl}${page.url}`;
          return `    <item>
      <title>${escapeXml(page.title)}</title>
      <link>${pageUrl}</link>
      <description>${escapeXml(page.description)}</description>
      <guid isPermaLink="true">${pageUrl}</guid>
      <pubDate>${buildDate}</pubDate>
    </item>`;
        })
        .join('\n');

      const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Pixelflare Documentation</title>
    <link>${baseUrl}</link>
    <description>Self-hosted image CDN powered by Cloudflare - Deploy your own Imgur alternative with modern web technologies</description>
    <language>en-us</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml"/>
${rssItems}
  </channel>
</rss>`;

      const rssPath = resolve(__dirname, '../.vitepress/dist/feed.xml');
      writeFileSync(rssPath, rssFeed, 'utf-8');
    },
  })
);
