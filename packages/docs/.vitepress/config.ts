import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'Pixelflare',
  description: 'Self-hosted image CDN powered by Cloudflare - Deploy your own Imgur alternative with modern web technologies',
  lang: 'en-US',

  base: process.env.NODE_ENV === 'production' ? '/docs/' : '/',

  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    ['meta', { name: 'theme-color', content: '#3b82f6' }],
    ['meta', { name: 'og:type', content: 'website' }],
    ['meta', { name: 'og:locale', content: 'en' }],
    ['meta', { name: 'og:site_name', content: 'Pixelflare Documentation' }],
    ['meta', { name: 'og:image', content: 'https://pixelflare.cc/docs/og-image.png' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: 'https://pixelflare.cc/docs/og-image.png' }],
  ],

  ignoreDeadLinks: [
    /^http:\/\/localhost/,
    /^\.\/[A-Z]+$/,
  ],

  sitemap: {
    hostname: 'https://pixelflare.cc',
  },

  themeConfig: {
    logo: '/logo.svg',

    nav: [
      { text: 'Overview', link: '/overview/', activeMatch: '/overview/' },
      { text: 'Deploy', link: '/deploy/', activeMatch: '/deploy/' },
      { text: 'Develop', link: '/develop/', activeMatch: '/develop/' },
      { text: 'Usage', link: '/usage/cdn', activeMatch: '/usage/' },
      {
        text: 'More',
        items: [
          { text: 'Legal', link: '/legal/license' },
          { text: 'Site Map', link: '/sitemap' },
          { text: 'GitHub', link: 'https://github.com/lissy93/pixelflare' },
        ],
      },
    ],

    sidebar: {
      '/overview/': [
        {
          text: 'Overview',
          items: [
            { text: 'What is Pixelflare?', link: '/overview/' },
            { text: 'Features', link: '/overview/features' },
            { text: 'Comparison', link: '/overview/comparison' },
            { text: 'Motivation', link: '/overview/motivation' },
            { text: 'FAQ', link: '/overview/faq' },
          ],
        },
      ],
      '/deploy/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Overview', link: '/deploy/' },
            { text: 'Quick Start', link: '/deploy/quick-start' },
            { text: 'Terraform Setup', link: '/deploy/terraform' },
            { text: 'Manual Setup', link: '/deploy/manual' },
            { text: 'GitHub Actions', link: '/deploy/github-actions' },
            { text: 'Troubleshooting', link: '/deploy/troubleshooting' },
          ],
        },
        {
          text: 'Configuration',
          items: [
            { text: 'Turnstile', link: '/deploy/config/turnstile' },
            {
              text: 'Authentication',
              link: '/deploy/config/authentication',
              collapsed: false,
              items: [
                { text: 'Cloudflare Zero Trust', link: '/deploy/config/authentication/cloudflare-zero-trust' },
                { text: 'OAuth SSO', link: '/deploy/config/authentication/oauth-sso' },
                { text: 'No Auth', link: '/deploy/config/authentication/no-auth' },
                { text: 'Mock Auth', link: '/deploy/config/authentication/mock-auth' },
              ],
            },
            { text: 'Image Transformations', link: '/deploy/config/transformations' },
            { text: 'Queues', link: '/deploy/config/queues' },
            { text: 'Rate Limiting', link: '/deploy/config/rate-limiting' },
            { text: 'Usage Limits', link: '/deploy/config/usage-limits' },
            { text: 'AI Classification', link: '/deploy/config/ai-classification' },
            { text: 'API Access', link: '/deploy/config/api-access' },
            { text: 'Logging', link: '/deploy/config/logging' },
            { text: 'Analytics', link: '/deploy/config/analytics' },
            { text: 'Audit Log', link: '/deploy/config/audit-log' },
            { text: 'Custom Domains', link: '/deploy/config/custom-domains' },
          ],
        },
      ],
      '/develop/': [
        {
          text: 'Development',
          items: [
            { text: 'Overview', link: '/develop/' },
            { text: 'Local Setup', link: '/develop/local-setup' },
            { text: 'Architecture', link: '/develop/architecture' },
            { text: 'Testing', link: '/develop/testing' },
            { text: 'Contributing', link: '/develop/contributing' },
          ],
        },
        {
          text: 'Best Practices',
          items: [
            { text: 'Error Handling', link: '/develop/error-handling' },
            { text: 'Logging', link: '/develop/logging' },
            { text: 'Validation', link: '/develop/validation' },
            { text: 'Security', link: '/develop/security' },
          ],
        },
        {
          text: 'CI/CD',
          items: [
            { text: 'GitHub Actions', link: '/develop/github-actions' },
            { text: 'Deployment Workflow', link: '/develop/workflow' },
          ],
        },
      ],
      '/usage/': [
        {
          text: 'Using Pixelflare',
          items: [
            { text: 'CDN Embedding', link: '/usage/cdn' },
            { text: 'API Reference', link: '/usage/api' },
            { text: 'Data Management', link: '/usage/data-management' },
          ],
        },
        {
          text: 'Web Interface',
          items: [
            { text: 'Images', link: '/usage/ui/images' },
            { text: 'Uploads', link: '/usage/ui/uploads' },
            { text: 'Image Options', link: '/usage/ui/image-options' },
            { text: 'Search', link: '/usage/ui/search' },
            { text: 'Organization', link: '/usage/ui/organization' },
            { text: 'Analytics', link: '/usage/ui/analytics' },
            { text: 'Settings', link: '/usage/ui/settings' },
          ],
        },
      ],
      '/legal/': [
        {
          text: 'Legal',
          items: [
            { text: 'Terms of Service', link: '/legal/terms' },
            { text: 'Privacy Policy', link: '/legal/privacy' },
            { text: 'Acceptable Use', link: '/legal/acceptable-use' },
            { text: 'Copyright & DMCA', link: '/legal/copyright' },
            { text: 'Cookie Policy', link: '/legal/cookies' },
            { text: 'Security Policy', link: '/legal/security' },
            { text: 'Self-Hosted Terms', link: '/legal/self-hosted' },
            { text: 'License (MIT)', link: '/legal/license' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/lissy93/pixelflare' },
    ],

    search: {
      provider: 'local',
      options: {
        detailedView: true,
      },
    },

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2025-present Alicia Sykes',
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
});
