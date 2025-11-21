import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'PixelFlare',
  description: 'Self-hosted image CDN powered by Cloudflare',

  head: [['link', { rel: 'icon', href: '/favicon.ico' }]],

  // Ignore localhost links (used in dev docs) and relative file links
  ignoreDeadLinks: [
    /^http:\/\/localhost/,
    /^\.\/[A-Z]+$/,  // ./API, ./DEPLOY, etc.
  ],

  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/' },
      { text: 'API', link: '/api/' },
      { text: 'Deploy', link: '/deploy/terraform' },
      { text: 'Reference', link: '/reference/image-variants' },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'What is PixelFlare?', link: '/guide/' },
            { text: 'Getting Started', link: '/guide/getting-started' },
          ],
        },
        {
          text: 'Features',
          items: [
            { text: 'Authentication', link: '/guide/authentication' },
            { text: 'Public Embedding', link: '/guide/public-embedding' },
          ],
        },
        {
          text: 'Development',
          items: [
            { text: 'Local Development', link: '/guide/local-dev' },
            { text: 'Contributing', link: '/guide/contributing' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'API',
          items: [{ text: 'API Reference', link: '/api/' }],
        },
      ],
      '/deploy/': [
        {
          text: 'Deployment',
          items: [
            { text: 'Terraform Setup', link: '/deploy/terraform' },
            { text: 'Manual Steps', link: '/deploy/manual-steps' },
            { text: 'GitHub Actions', link: '/deploy/github-setup' },
            { text: 'Troubleshooting', link: '/deploy/troubleshooting' },
          ],
        },
      ],
      '/reference/': [
        {
          text: 'Architecture',
          items: [
            { text: 'Image Variants', link: '/reference/image-variants' },
            { text: 'Project Specification', link: '/reference/spec' },
          ],
        },
        {
          text: 'Technical Details',
          items: [
            { text: 'Authentication Status', link: '/reference/auth-status' },
            { text: 'Security Headers', link: '/reference/security-headers' },
            { text: 'R2 Configuration', link: '/reference/r2-configuration' },
          ],
        },
      ],
    },

    socialLinks: [{ icon: 'github', link: 'https://github.com/lissy93/pixelflare' }],

    search: {
      provider: 'local',
    },

    footer: {
      message: 'Released under the MIT License.',
    },
  },
});
